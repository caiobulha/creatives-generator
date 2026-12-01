import { Carousel } from "@/lib/schema";
import { sql } from "@/lib/server";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [row] = await sql`select id, product, spec, images from carousels where id = ${id}`;
  return row ? Response.json(row) : Response.json({ error: "não encontrado" }, { status: 404 });
}

// salva o texto editado no editor
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const spec = Carousel.safeParse(await req.json());
  if (!spec.success) return Response.json({ error: "formato inválido" }, { status: 400 });
  await sql`update carousels set spec = ${spec.data} where id = ${id}`;
  return Response.json({ ok: true });
}
