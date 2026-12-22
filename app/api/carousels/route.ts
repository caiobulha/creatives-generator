import { after } from "next/server";
import { getUser } from "@/lib/auth";
import { isLayout } from "@/lib/layouts";
import { isStyle } from "@/lib/styles";
import { usage } from "@/lib/quota";
import { promptFor } from "@/lib/schema";
import { fillPhotos, makePhoto, readProduct, sql, store, usedHooks, writeCarousel } from "@/lib/server";

export const maxDuration = 300; // 5 min: mesmo prazo de FAILED e STATUS (lib/quota.ts)

// cola o link -> lê o produto -> o carrossel entra na lista como "gerando" e o Sonnet escreve em segundo plano.
// A capa sai primeiro (para a lista já ter miniatura) e depois as outras fotos, também aqui no servidor:
// quando era o editor que pedia uma a uma, apagar a tela do celular parava tudo.
export async function POST(req: Request) {
  const user = await getUser();
  if (!user) return Response.json({ error: "Entre na sua conta" }, { status: 401 });
  try {
    // shortcut: dois pedidos simultâneos podem passar 1 carrossel da cota; travar com contador atômico se virar abuso
    if ((await usage(user)).left <= 0) return Response.json({ error: "Seus carrosséis do plano acabaram", upgrade: true }, { status: 402 });
    const { link, layout: l, style: st, angle: a, why, follow } = await req.json();
    const angle = typeof a === "string" ? a.trim().slice(0, 300) : ""; // texto livre do próprio usuário, só afeta o carrossel dele
    const layout = isLayout(l) ? l : "mosaico";
    const style = isStyle(st) ? st : "viral"; // escolhido pelo usuário (a IA só recomenda)
    const product = await readProduct(String(link ?? ""));
    product.link = String(link).trim(); // já validado como link do TikTok Shop; o afiliado precisa dele para marcar o produto
    const photo = await fetch(product.image).catch(() => null);
    if (!photo?.ok) throw new Error("Não consegui baixar a foto do produto. Tente de novo");
    // copia a foto: o link do TikTok expira e não libera CORS para exportar o slide
    const bytes = Buffer.from(await photo.arrayBuffer());
    const type = photo.headers.get("content-type")?.split(";")[0] ?? "image/png";
    product.image = await store("produto.jpg", bytes, type);
    const [row] = await sql`insert into carousels (user_id, product, style, layout, status) values (${user.id}, ${product}, ${style}, ${layout}, 'gerando') returning id`;
    // roda depois da resposta (até o maxDuration): a pessoa segue usando o site enquanto a IA escreve
    after(async () => {
      try {
        // a mesma foto vai para o Sonnet "ver" o produto (~R$ 0,01 a mais por carrossel)
        const spec = await writeCarousel(product, layout, { angle, why: why === true, follow: follow === true, used: await usedHooks(user.id), photo: { data: bytes.toString("base64"), type } });
        await sql`update carousels set spec = ${spec} where id = ${row.id}`;
        const cover = promptFor(spec, "cover");
        if (cover.prompt) {
          try {
            const url = await makePhoto(cover, product);
            await sql`update carousels set images = jsonb_set(images, '{cover}', to_jsonb(${url}::text)) where id = ${row.id}`;
          } catch (e) {
            console.error("[capa] falhou, o editor tenta de novo:", (e as Error).message);
          }
        }
        await sql`update carousels set status = 'fotos' where id = ${row.id}`;
        // o texto já está salvo: um erro aqui não pode virar "não deu certo"
        await fillPhotos(row.id, spec, product).catch((e) => console.error("[fotos] parou:", row.id, (e as Error).message));
        await sql`update carousels set status = 'pronto' where id = ${row.id}`;
      } catch (e) {
        console.error("[carrossel] falhou:", (e as Error).message);
        await sql`update carousels set status = 'erro', error = ${(e as Error).message} where id = ${row.id}`;
      }
    });
    return Response.json({ id: row.id });
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 400 });
  }
}
