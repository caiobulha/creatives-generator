import { getUser } from "@/lib/auth";
import { isLayout } from "@/lib/layouts";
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
    const { link, layout: l } = await req.json();
    const layout = isLayout(l) ? l : "mosaico";
    const product = await readProduct(String(link ?? ""));
    const photo = await fetch(product.image);
    if (!photo.ok) throw new Error("Não consegui baixar a foto do produto");
    // copia a foto: o link do TikTok expira e não libera CORS para exportar o slide
    product.image = await store("produto.jpg", await photo.blob(), photo.headers.get("content-type") ?? "image/png");
    const { spec, style } = await writeCarousel(product, layout);
    const [row] = await sql`insert into carousels (user_id, product, spec, style, layout) values (${user.id}, ${product}, ${spec}, ${style}, ${layout}) returning id`;
    return Response.json({ id: row.id });
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 400 });
  }
}
