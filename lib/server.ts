import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { neon } from "@neondatabase/serverless";
import { put } from "@vercel/blob";
import { z } from "zod";
import { Carousel, type Product, type Spec } from "./schema";
import { STYLES, type StyleId } from "./styles";
import type { LayoutId } from "./layouts";
import { systemPrompt } from "./prompt";

export const sql = neon(process.env.DATABASE_URL!);

// base_url fixo para não herdar um ANTHROPIC_BASE_URL do ambiente
const claude = new Anthropic({ baseURL: "https://api.anthropic.com" });

/** Link de compartilhamento do TikTok Shop -> nome e foto do produto, lidos do og_info do redirect (sem scraping). */
// o servidor só segue redirects e baixa fotos de domínios do TikTok (evita usar o app para acessar outros servidores)
const tiktok = (u: URL) => u.protocol === "https:" && /(^|\.)tiktok\.com$/.test(u.hostname);
const tiktokImage = (u: URL) => u.protocol === "https:" && /(^|\.)(ibyteimg|byteimg|tiktokcdn|tiktokcdn-us|tiktokcdn-eu)\.com$/.test(u.hostname);

export async function readProduct(link: string): Promise<Product> {
  let url: URL;
  try { url = new URL(link.trim()); } catch { throw new Error("Cole um link do TikTok Shop"); }
  if (!tiktok(url)) throw new Error("Cole um link do TikTok Shop");
  let next = url.toString();
  for (let i = 0; i < 5; i++) {
    const og = new URL(next).searchParams.get("og_info");
    if (og) {
      const { title, image } = JSON.parse(og);
      if (title && image && tiktokImage(new URL(image))) return { title: String(title).slice(0, 200), image };
    }
    const r = await fetch(next, { redirect: "manual" });
    const loc = r.headers.get("location");
    if (!loc) break;
    next = new URL(loc, next).toString();
    if (!tiktok(new URL(next))) break;
  }
  throw new Error("Não consegui ler o produto desse link");
}

// o Sonnet também sugere o estilo visual pelo nicho; ele vai para a coluna style, não para o texto
const Written = Carousel.extend({ style: z.enum(Object.keys(STYLES) as [StyleId, ...StyleId[]]) });

export async function writeCarousel(product: Product, layout: LayoutId): Promise<{ spec: Spec; style: StyleId }> {
  const r = await claude.beta.messages.parse({
    model: "claude-sonnet-5-5",
    max_tokens: 16000,
    system: systemPrompt(layout),
    messages: [{ role: "user", content: `Produto:\n${product.title}` }],
    output_format: zodOutputFormat(Written),
    // se o Sonnet recusar, o servidor tenta outro modelo na mesma chamada
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
  });
  if (r.stop_reason === "refusal" || !r.parsed_output) throw new Error("A IA não conseguiu escrever esse carrossel");
  // o prompt pede 3 a 5, mas o Instagram recusa mais de 5: garante aqui
  const { style, ...spec } = r.parsed_output;
  spec.hashtags = spec.hashtags.slice(0, 5);
  return { spec, style };
}

const STYLE = {
  person: ", amateur smartphone photo, ordinary everyday person with average looks, plain home lighting, slightly imperfect framing, unposed, natural skin texture, not cinematic, no bokeh, no text, no watermark",
  object: ", amateur smartphone photo of an ordinary home, plain home lighting, no people, not cinematic, no text, no watermark",
  // capa: retrato aspiracional; o P&B é aplicado na montagem do slide
  cover: ", black and white editorial portrait photo, attractive person, looking at the camera, film grain, soft window light, not a celebrity, no text, no watermark",
} as const;

/** FLUX.2 no fal.ai. O filtro de segurança devolve imagem preta: nesse caso tenta 1x com roupa explícita. */
export async function generate(prompt: string, kind: keyof typeof STYLE): Promise<Buffer> {
  for (const extra of ["", ", fully clothed, wearing pajamas or casual clothes"]) {
    const r = await fetch("https://fal.run/fal-ai/flux-2", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Key ${process.env.FAL_KEY ?? ""}` },
      body: JSON.stringify({
        prompt: prompt + extra + STYLE[kind],
        image_size: { width: 768, height: 1024 },
        num_images: 1,
        output_format: "jpeg",
        sync_mode: true, // imagem volta como data URI
      }),
    });
    if (!r.ok) throw new Error(`fal.ai ${r.status}`);
    const data = await r.json();
    if (!data.has_nsfw_concepts?.some(Boolean)) return Buffer.from(data.images[0].url.split(",")[1], "base64");
  }
  throw new Error("Imagem bloqueada pelo filtro; tente outra descrição");
}

/** Guarda a imagem e devolve uma URL pública. */
export async function store(name: string, body: Buffer | Blob, type = "image/jpeg"): Promise<string> {
  if (process.env.BLOB_READ_WRITE_TOKEN) {
    return (await put(name, body, { access: "public", contentType: type, addRandomSuffix: true })).url;
  }
  // shortcut: sem Vercel Blob (dev local) a imagem vai como data URI no próprio banco; ok para testar, não para produção
  const buf = body instanceof Blob ? Buffer.from(await body.arrayBuffer()) : body;
  return `data:${type};base64,${buf.toString("base64")}`;
}
