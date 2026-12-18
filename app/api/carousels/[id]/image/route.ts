import { getUser } from "@/lib/auth";
import { ownCarousel } from "@/lib/quota";
import { promptFor, type Spec } from "@/lib/schema";
import { generate, sql, store } from "@/lib/server";

export const maxDuration = 60;
const MAX_REGENS = 10; // por carrossel; a primeira imagem de cada quadrante não conta

/**
 * Troca a imagem de um quadrante (key = "cover" ou "s{slide}q{quad}").
 * JSON {key} gera com IA a partir da descrição do Sonnet (o usuário não escreve prompt); multipart {key, file} usa a foto enviada.
 */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getUser();
  if (!user) return Response.json({ error: "Entre na sua conta" }, { status: 401 });
  const row = await ownCarousel(user, (await params).id);
  if (!row) return Response.json({ error: "não encontrado" }, { status: 404 });
  const id = row.id as string;
  let counted = false; // a troca já foi descontada do limite
  try {
    let key: string, url: string;
    if (req.headers.get("content-type")?.startsWith("multipart/")) {
      const form = await req.formData();
      key = String(form.get("key"));
      const file = form.get("file");
      if (!(file instanceof File) || !file.type.startsWith("image/") || file.size > 8e6) throw new Error("Envie uma imagem de até 8 MB");
      promptFor(row.spec as Spec, key); // valida a chave
      url = await store("upload", file, file.type);
    } else {
      const body = await req.json();
      key = String(body.key);
      const p = promptFor(row.spec as Spec, key);
      if (body.original === true && p.kind === "product") {
        // volta para a foto oficial do produto
        await sql`update carousels set images = images - ${key} where id = ${id}`;
        return Response.json({ key, url: null });
      }
      // carrossel antigo: produto sem descrição de cena usa uma cena neutra
      if (p.kind === "product" && !p.prompt) p.prompt = "the product on a wooden table at home in soft natural light";
      if (p.kind === "text" || !p.prompt) throw new Error("Este quadrante não tem foto gerada");
      // reserva antes de gastar: trocar uma imagem que já existe conta no limite (atômico contra cliques em paralelo)
      const ok = await sql`update carousels set regens = regens + (case when jsonb_exists(images, ${key}) then 1 else 0 end)
        where id = ${id} and (not jsonb_exists(images, ${key}) or regens < ${MAX_REGENS}) returning jsonb_exists(images, ${key}) as counted`;
      if (!ok.length) throw new Error(`Limite de ${MAX_REGENS} trocas de imagem por carrossel`);
      counted = ok[0].counted;
      // produto: cena nova gerada a partir da foto oficial (referência), para não destoar das outras fotos
      url = p.kind === "product"
        ? await store("produto-cena.jpg", await generate(p.prompt, "product", (row.product as { image: string }).image))
        : await store("ia.jpg", await generate(p.prompt, p.kind));
    }
    // jsonb_set atômico: várias imagens chegam em paralelo
    await sql`update carousels set images = jsonb_set(images, ${[key]}, to_jsonb(${url}::text)) where id = ${id}`;
    return Response.json({ key, url });
  } catch (e) {
    const msg = (e as Error).message;
    console.error("[imagem] falhou:", id, msg);
    if (counted) await sql`update carousels set regens = regens - 1 where id = ${id}`; // falhou: não gasta a troca
    // fal.ai fora do ar, fila cheia (429) ou demora: o editor tenta de novo sozinho
    const transient = /fal\.ai|abort|timeout|fetch failed/i.test(msg);
    return Response.json({ error: transient ? "O gerador de imagens está ocupado" : msg }, { status: transient ? 503 : 400 });
  }
}
