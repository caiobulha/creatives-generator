import { getUser } from "@/lib/auth";
import { ownCarousel } from "@/lib/quota";
import { Carousel, keys } from "@/lib/schema";
import { isStyle } from "@/lib/styles";
import { sql } from "@/lib/server";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getUser();
  if (!user) return Response.json({ error: "Entre na sua conta" }, { status: 401 });
  const row = await ownCarousel(user, (await params).id);
  return row ? Response.json(row) : Response.json({ error: "não encontrado" }, { status: 404 });
}

// salva o texto editado no editor, ou só o estilo ({style})
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getUser();
  if (!user) return Response.json({ error: "Entre na sua conta" }, { status: 401 });
  const row = await ownCarousel(user, (await params).id);
  if (!row) return Response.json({ error: "não encontrado" }, { status: 404 });
  const body = await req.json();
  if (body && "style" in body) {
    if (!isStyle(body.style)) return Response.json({ error: "estilo inválido" }, { status: 400 });
    await sql`update carousels set style = ${body.style} where id = ${row.id}`;
    return Response.json({ ok: true });
  }
  // duplicar/excluir slide: texto e fotos juntos, porque as chaves das fotos mudam de número
  if (body && "images" in body) {
    const spec = Carousel.safeParse(body.spec);
    if (!spec.success || spec.data.slides.length > 20) return Response.json({ error: "formato inválido" }, { status: 400 });
    const valid = new Set(keys(spec.data)), known = new Set(Object.values(row.images ?? {}));
    // só reaproveita fotos que já são deste carrossel
    const ok = typeof body.images === "object" && body.images && Object.entries(body.images).every(([k, v]) => valid.has(k) && known.has(v));
    if (!ok) return Response.json({ error: "imagens inválidas" }, { status: 400 });
    await sql`update carousels set spec = ${spec.data}, images = ${body.images} where id = ${row.id}`;
    return Response.json({ ok: true });
  }
  const spec = Carousel.safeParse(body);
  if (!spec.success) return Response.json({ error: "formato inválido" }, { status: 400 });
  await sql`update carousels set spec = ${spec.data} where id = ${row.id}`;
  return Response.json({ ok: true });
}
