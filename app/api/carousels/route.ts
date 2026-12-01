import { readProduct, sql, store, writeCarousel } from "@/lib/server";

export const maxDuration = 120;

// cola o link -> lê o produto -> Sonnet escreve -> salva. As imagens são geradas depois, uma a uma, pela página do editor.
export async function POST(req: Request) {
  try {
    const { link } = await req.json();
    const product = await readProduct(String(link ?? ""));
    const photo = await fetch(product.image);
    if (!photo.ok) throw new Error("Não consegui baixar a foto do produto");
    // copia a foto: o link do TikTok expira e não libera CORS para exportar o slide
    product.image = await store("produto.jpg", await photo.blob(), photo.headers.get("content-type") ?? "image/png");
    const spec = await writeCarousel(product);
    const [row] = await sql`insert into carousels (product, spec) values (${product}, ${spec}) returning id`;
    return Response.json({ id: row.id });
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 400 });
  }
}
