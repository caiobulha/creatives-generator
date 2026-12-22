import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { neon } from "@neondatabase/serverless";
import { put } from "@vercel/blob";
import { z } from "zod";
import { Carousel, missing, promptFor, type Product, type Spec } from "./schema";
import { STYLES, type StyleId } from "./styles";
import { LAYOUTS, type LayoutId } from "./layouts";
import { FORMULAS, HOOK_RULES, systemPrompt } from "./prompt";

export const sql = neon(process.env.DATABASE_URL!);

// base_url fixo para não herdar um ANTHROPIC_BASE_URL do ambiente
const claude = new Anthropic({ baseURL: "https://api.anthropic.com" });

/** Link de compartilhamento do TikTok Shop -> nome e foto do produto, lidos do og_info do redirect (sem scraping). */
// o servidor só segue redirects e baixa fotos de domínios do TikTok (evita usar o app para acessar outros servidores)
const tiktok = (u: URL) => u.protocol === "https:" && /(^|\.)tiktok\.com$/.test(u.hostname);
const tiktokImage = (u: URL) => u.protocol === "https:" && /(^|\.)(ibyteimg|byteimg|tiktokcdn|tiktokcdn-us|tiktokcdn-eu|ttcdn-us)\.com$/.test(u.hostname);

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

const VISION_TYPES = ["image/jpeg", "image/png", "image/gif", "image/webp"] as const;

/** Ganchos dos últimos carrosséis da pessoa, para o próximo não parecer o mesmo post. */
export async function usedHooks(userId: string): Promise<string[]> {
  const rows = await sql`select spec->'cover'->>'hook' as h from carousels where user_id = ${userId} and spec is not null order by created_at desc limit 15`;
  return [...new Set(rows.map((r) => String(r.h).slice(0, 120)))];
}

export async function writeCarousel(
  product: Product, layout: LayoutId,
  opts: { angle?: string; why?: boolean; follow?: boolean; used?: string[]; photo?: { data: string; type: string } } = {},
): Promise<Spec> {
  const text = [
    `Produto:\n${product.title}`,
    opts.photo && "A imagem acima é a foto oficial do produto: use para entender o que ele é (formato, embalagem, quantidade), sem descrever a foto nas dicas.",
    opts.angle && `Jeito e opinião do criador (use como personalidade, não copie literalmente):\n${opts.angle}`,
    opts.why ? "Explicar o porquê: sim" : "Explicar o porquê: não",
    // sorteado aqui porque o modelo, sozinho, escolhe mulher sempre
    `Sorteio de gênero (só para nicho sem gênero claro; se o nicho já define o público, ignore): ${Math.random() < 0.5 ? "homem" : "mulher"}`,
    `Fórmula sorteada para o "hook" (só troque se ela não servir de jeito nenhum para este produto): ${FORMULAS[Math.floor(Math.random() * FORMULAS.length)]}`,
    opts.used?.length && `Ganchos que o criador já usou (o novo tem que parecer outro post):\n${opts.used.join("\n")}`,
  ].filter(Boolean).join("\n\n");
  // foto só se for um formato que a API aceita; senão segue só com o texto
  const photo = opts.photo && (VISION_TYPES as readonly string[]).includes(opts.photo.type) ? opts.photo : null;
  const r = await claude.beta.messages.parse({
    model: "claude-sonnet-5-5",
    max_tokens: 16000,
    system: systemPrompt(layout, opts.follow),
    messages: [{ role: "user", content: [
      ...(photo ? [{ type: "image" as const, source: { type: "base64" as const, media_type: photo.type as (typeof VISION_TYPES)[number], data: photo.data } }] : []),
      { type: "text" as const, text },
    ] }],
    output_format: zodOutputFormat(Carousel),
    // se o Sonnet recusar, o servidor tenta outro modelo na mesma chamada
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
  });
  if (r.stop_reason === "refusal" || !r.parsed_output) throw new Error("A IA não conseguiu escrever esse carrossel");
  const spec = r.parsed_output;
  spec.hashtags = spec.hashtags.slice(0, 5); // o prompt pede 3 a 5, mas o Instagram recusa mais de 5
  return spec;
}

/** Só os ganchos da capa, para o botão "Gerar outros ganchos" (sem refazer o carrossel). */
export async function newHooks(product: Product, spec: Spec, layout: LayoutId, used: string[]): Promise<string[]> {
  const r = await claude.messages.parse({
    model: "claude-sonnet-5-5",
    max_tokens: 8000,
    system: `Você escreve o gancho da capa de carrosséis de TikTok para afiliados do TikTok Shop Brasil (layout "${LAYOUTS[layout].name}").\n\n${HOOK_RULES}\n\nResponda com "hook" e "alt_hooks" (3 ganchos no total), todos diferentes dos que o criador já tem.`,
    messages: [{ role: "user", content: [
      `Produto: ${product.title}`,
      `Slides do carrossel: ${spec.slides.map((s) => `${s.title} (${s.quads.map((q) => q.tip).filter(Boolean).join(", ")})`).join(" | ")}`,
      `Ganchos que ele já tem (não repita): ${[spec.cover.hook, ...(spec.cover.alt_hooks ?? []), ...used].join(" | ")}`,
    ].join("\n\n") }],
    output_config: { format: zodOutputFormat(z.object({ hook: z.string(), alt_hooks: z.array(z.string()) })), effort: "medium" },
  });
  if (r.stop_reason === "refusal" || !r.parsed_output) throw new Error("A IA não conseguiu escrever ganchos agora");
  return [r.parsed_output.hook, ...r.parsed_output.alt_hooks].slice(0, 3);
}

const Recommendation = z.object({
  layout: z.enum(Object.keys(LAYOUTS) as [LayoutId, ...LayoutId[]]),
  style: z.enum(Object.keys(STYLES) as [StyleId, ...StyleId[]]),
  why: z.string(),
});
export const DEFAULT_PICK = { layout: "mosaico", style: "viral", why: "" } as const;

/** Haiku sugere formato e estilo pelo produto (centavos de centavo). Só sugere: quem escolhe é o usuário. */
export async function recommend(product: Product): Promise<z.infer<typeof Recommendation>> {
  try {
    const r = await claude.messages.parse({
      model: "claude-haiku-5-5",
      max_tokens: 2000,
      system: `Você recomenda o formato e o estilo visual de um carrossel de TikTok para afiliados do TikTok Shop Brasil, pelo produto.
Formatos: ${Object.entries(LAYOUTS).map(([id, l]) => `"${id}" (${l.name}: ${l.desc})`).join("; ")}.
"mosaico" é o padrão (o formato dos carrosséis que viralizaram): outro formato só quando o produto pedir claramente.
Estilo: sempre "viral" (o padrão; o usuário troca se quiser).
"why": uma frase curta em PT-BR (até 80 caracteres) dizendo por que o formato combina com o produto.`,
      messages: [{ role: "user", content: `Produto: ${product.title}` }],
      output_config: { format: zodOutputFormat(Recommendation), effort: "low" },
    });
    return r.stop_reason !== "refusal" && r.parsed_output ? { ...r.parsed_output, style: "viral" } : DEFAULT_PICK;
  } catch {
    return DEFAULT_PICK; // recomendação é opcional: se falhar, segue com o padrão
  }
}

const STYLE = {
  // close de um assunto só, com contraste: o quadrante é 1/4 da tela do celular, e a cena aberta "aconchegante" sumia (carrosséis fracos)
  person: ", candid photo shot on iPhone, close-up, the subject fills the frame, striking natural light with contrast and soft shadows, attractive but real-looking person, realistic skin texture, simple uncluttered background, sharp focus, no text, no watermark",
  object: ", close-up photo shot on iPhone, a single subject filling the frame, striking natural light with contrast, simple uncluttered background, sharp focus, realistic, no people, no text, no watermark",
  // produto na mão de alguém que olha para ele: o olhar de quem está na foto puxa o olho para o produto
  product: ", close-up lifestyle photo shot on iPhone, striking natural light with contrast, attractive but real-looking person, simple uncluttered background, sharp focus, no text, no watermark",
  // capa: rosto atraente com olhar direto é o que mais prende o olho; o P&B é aplicado na montagem do slide
  cover: ", black and white editorial portrait photo, close-up from the chest up, very attractive person wearing a simple top, intense direct eye contact with the camera, dramatic side light with deep shadows, high contrast, film grain, not a celebrity, no text, no watermark",
} as const;

/** FLUX.2 no fal.ai. O filtro de segurança devolve imagem preta ou 422: nesse caso tenta 1x com roupa explícita. */
/** ref: foto do produto; com ela usa o FLUX.2 edit, que põe o produto real numa cena nova */
export async function generate(prompt: string, kind: keyof typeof STYLE, ref?: string): Promise<Buffer> {
  // fechamento "Segue pra…": rosto em close ficava debaixo do texto, então ali não pede close
  const style = /waist-up/i.test(prompt) ? STYLE[kind].replace("close-up, the subject fills the frame, ", "") : STYLE[kind];
  for (const extra of ["", ", fully clothed, wearing pajamas or casual clothes"]) {
    const r = await fetch(`https://fal.run/fal-ai/flux-2${ref ? "/edit" : ""}`, {
      method: "POST",
      signal: AbortSignal.timeout(50_000), // a função da Vercel morre em 60 s: melhor devolver erro e o editor tentar de novo
      headers: { "Content-Type": "application/json", Authorization: `Key ${process.env.FAL_KEY ?? ""}` },
      body: JSON.stringify({
        ...(ref && { image_urls: [ref] }),
        prompt: (ref ? "Keep this exact product identical to the reference image (same packaging, colors and printed text). " : "") + prompt + extra + style,
        image_size: { width: 768, height: 1024 },
        num_images: 1,
        output_format: "jpeg",
        sync_mode: true, // imagem volta como data URI
      }),
    });
    if (r.status === 422) continue; // filtro de conteúdo do fal.ai (ex.: pessoa no chuveiro): tenta com roupa; não é "ocupado"
    if (!r.ok) throw new Error(`fal.ai ${r.status}`);
    const data = await r.json();
    if (!data.has_nsfw_concepts?.some(Boolean)) return Buffer.from(data.images[0].url.split(",")[1], "base64");
  }
  throw new Error("O filtro do gerador bloqueou essa foto. Toque no quadro e use \"Enviar minha foto\"");
}

/** Falha passageira do gerador (fora do ar, fila cheia, demora): vale tentar de novo. */
export const isTransient = (msg: string) => /fal\.ai|abort|timeout|fetch failed/i.test(msg);

/** Gera e guarda a foto de um quadro. Produto: cena nova a partir da foto oficial, para não destoar das outras. */
export const makePhoto = async (p: ReturnType<typeof promptFor>, product: Product) => p.kind === "product"
  ? store("produto-cena.jpg", await generate(p.prompt, "product", product.image))
  : store("ia.jpg", await generate(p.prompt, p.kind as keyof typeof STYLE));

/** Gera no servidor as fotos que faltam (menos as já feitas), 3 por vez: o fal.ai devolve 429 com muitas em paralelo. O que falhar o editor tenta de novo ao abrir. */
export async function fillPhotos(id: string, spec: Spec, product: Product) {
  const [row] = await sql`select images from carousels where id = ${id}`;
  const todo = missing({ spec, images: row.images });
  const worker = async () => {
    for (let k; (k = todo.shift()); ) for (let attempt = 1; attempt <= 4; attempt++) {
      try {
        const url = await makePhoto(promptFor(spec, k), product);
        // não passa por cima de uma foto que a pessoa enviou enquanto isso
        await sql`update carousels set images = jsonb_set(images, ${[k]}, to_jsonb(${url}::text)) where id = ${id} and not jsonb_exists(images, ${k})`;
        break;
      } catch (e) {
        const msg = (e as Error).message;
        console.error("[fotos] falhou:", id, k, `tentativa ${attempt}`, msg);
        if (!isTransient(msg)) break;
        await new Promise((ok) => setTimeout(ok, attempt * 4000));
      }
    }
  };
  await Promise.all([worker(), worker(), worker()]);
}

/** Guarda a imagem e devolve uma URL pública. */
export async function store(name: string, body: Buffer | Blob, type = "image/jpeg"): Promise<string> {
  // Vercel Blob: token antigo (BLOB_READ_WRITE_TOKEN) ou o modo novo da Vercel (BLOB_STORE_ID + credencial OIDC automática)
  if (process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID) {
    try {
      return (await put(name, body, { access: "public", contentType: type, addRandomSuffix: true })).url;
    } catch (e) {
      console.error("[blob] falhou, salvando no banco:", (e as Error).message); // não perde a imagem por causa do Blob
    }
  }
  // shortcut: sem Blob a imagem vai como data URI no próprio banco; pesa e lota o Neon, só serve para dev
  const buf = body instanceof Blob ? Buffer.from(await body.arrayBuffer()) : body;
  return `data:${type};base64,${buf.toString("base64")}`;
}
