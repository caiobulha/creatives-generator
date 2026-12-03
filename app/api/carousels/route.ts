import { getUser } from "@/lib/auth";
import { isLayout } from "@/lib/layouts";
import { isStyle } from "@/lib/styles";
import { usage } from "@/lib/quota";
import { readProduct, sql, store, writeCarousel } from "@/lib/server";

export const maxDuration = 120;

// cola o link -> lê o produto -> Sonnet escreve -> salva. As imagens são geradas depois, uma a uma, pela página do editor.
export async function POST(req: Request) {
  const user = await getUser();
  if (!user) return Response.json({ error: "Entre na sua conta" }, { status: 401 });
  try {
    // shortcut: dois pedidos simultâneos podem passar 1 carrossel da cota; travar com contador atômico se virar abuso
    if ((await usage(user)).left <= 0) return Response.json({ error: "Seus carrosséis do plano acabaram", upgrade: true }, { status: 402 });
    const { link, layout: l, style: st, angle: a, why } = await req.json();
    const angle = typeof a === "string" ? a.trim().slice(0, 300) : ""; // texto livre do próprio usuário, só afeta o carrossel dele
    const layout = isLayout(l) ? l : "mosaico";
    const style = isStyle(st) ? st : "tiktok"; // escolhido pelo usuário (a IA só recomenda)
    const product = await readProduct(String(link ?? ""));
    const photo = await fetch(product.image).catch(() => null);
    if (!photo?.ok) throw new Error("Não consegui baixar a foto do produto. Tente de novo");
    // copia a foto: o link do TikTok expira e não libera CORS para exportar o slide
    const bytes = Buffer.from(await photo.arrayBuffer());
    const type = photo.headers.get("content-type")?.split(";")[0] ?? "image/png";
    product.image = await store("produto.jpg", bytes, type);
    // a mesma foto vai para o Sonnet "ver" o produto (~R$ 0,01 a mais por carrossel)
    const spec = await writeCarousel(product, layout, { angle, why: why === true, photo: { data: bytes.toString("base64"), type } });
    const [row] = await sql`insert into carousels (user_id, product, spec, style, layout) values (${user.id}, ${product}, ${spec}, ${style}, ${layout}) returning id`;
    return Response.json({ id: row.id });
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 400 });
  }
}
