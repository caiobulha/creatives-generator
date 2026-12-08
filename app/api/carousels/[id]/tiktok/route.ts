import { getUser } from "@/lib/auth";
import { ownCarousel } from "@/lib/quota";
import type { Spec } from "@/lib/schema";
import { store } from "@/lib/server";
import { APP_URL, publishStatus, sendPhotos } from "@/lib/tiktok";

export const maxDuration = 60;

/**
 * Enviar para o TikTok, em duas etapas (o limite de corpo da Vercel é 4,5 MB, os slides juntos passam disso):
 * multipart {file}: guarda um slide e devolve a URL no nosso domínio (o TikTok só puxa de domínio verificado);
 * JSON {urls}: manda os slides para os rascunhos do TikTok, com o gancho como título e a legenda + hashtags.
 */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getUser();
  if (!user) return Response.json({ error: "Entre na sua conta" }, { status: 401 });
  const row = await ownCarousel(user, (await params).id);
  if (!row) return Response.json({ error: "não encontrado" }, { status: 404 });
  const id = row.id as string;
  try {
    if (req.headers.get("content-type")?.startsWith("multipart/")) {
      const file = (await req.formData()).get("file");
      if (!(file instanceof File) || file.type !== "image/jpeg" || file.size > 4e6) throw new Error("Slide inválido");
      const blob = await store(`tiktok/${id}/slide.jpg`, file);
      if (!blob.startsWith("https://")) throw new Error("Armazenamento de imagens indisponível");
      return Response.json({ url: `${APP_URL}/m${new URL(blob).pathname}` }); // /m/* é reescrito para o Blob (next.config.ts)
    }
    const { urls, publishId } = await req.json();
    if (publishId) {
      if (typeof publishId !== "string") throw new Error("Envio inválido");
      return Response.json({ result: await publishStatus(user.id, publishId) });
    }
    const prefix = `${APP_URL}/m/tiktok/${id}/`;
    if (!Array.isArray(urls) || !urls.length || urls.length > 35 || !urls.every((u) => typeof u === "string" && u.startsWith(prefix)))
      throw new Error("Slides inválidos");
    const spec = row.spec as Spec;
    const result = await sendPhotos(user.id, urls, spec.cover.hook, `${spec.caption}\n\n${spec.hashtags.join(" ")}`);
    return Response.json({ result });
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 400 });
  }
}
