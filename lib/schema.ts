import { z } from "zod";

// Formato que o Sonnet devolve (structured outputs garante o schema)
export const Quad = z.object({
  tip: z.string(),
  why: z.string().optional(), // o porquê da dica, curto (só quando o usuário pede); opcional para carrosséis antigos
  kind: z.enum(["person", "object", "product", "text"]), // text: layout Notas, sem foto
  query: z.string(),
  stock: z.boolean(),
  ai_prompt: z.string(),
});
export const Carousel = z.object({
  cover: z.object({ hook: z.string(), alt_hooks: z.array(z.string()).optional(), ai_prompt: z.string() }), // alt_hooks: opções para trocar no editor
  slides: z.array(z.object({ title: z.string(), quads: z.array(Quad) })),
  caption: z.string(),
  hashtags: z.array(z.string()),
});

export type Spec = z.infer<typeof Carousel>;
// No app cada foto ganha a URL da imagem; "cover" e "s{slide}q{quad}" são as chaves
export type Images = Record<string, string>;
export type Product = { title: string; image: string; link?: string }; // link: só nos carrosséis criados a partir de 09/12
// spec é nulo enquanto status = "gerando" (a IA escreve em segundo plano); "fotos" = texto pronto, o servidor ainda gera as fotos
export type Row = { id: string; product: Product; spec: Spec; images: Images; style: string; layout: string; status: "gerando" | "fotos" | "pronto" | "erro"; error: string | null };

export const keys = (spec: Spec) => [
  "cover",
  ...spec.slides.flatMap((s, si) => s.quads.map((_, qi) => `s${si}q${qi}`)),
];

export function promptFor(spec: Spec, key: string): { prompt: string; kind: "person" | "object" | "cover" | "product" | "text" } {
  if (key === "cover") return { prompt: spec.cover.ai_prompt, kind: "cover" };
  const [, si, qi] = key.match(/^s(\d+)q(\d+)$/)!.map(Number);
  const q = spec.slides[si].quads[qi];
  return { prompt: q.ai_prompt, kind: q.kind };
}

/** Quadros que deveriam ter foto gerada e ainda não têm (produto ganha cena a partir da foto oficial; Notas não gera). */
export const missing = ({ spec, images }: { spec: Spec; images: Images }) => keys(spec).filter((k) => {
  const p = promptFor(spec, k);
  return !images[k] && p.prompt && p.kind !== "text";
});
