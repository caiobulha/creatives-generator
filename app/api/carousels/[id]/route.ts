import { getUser } from "@/lib/auth";
import { ownCarousel } from "@/lib/quota";
import { Carousel } from "@/lib/schema";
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
  const spec = Carousel.safeParse(body);
  if (!spec.success) return Response.json({ error: "formato inválido" }, { status: 400 });
  await sql`update carousels set spec = ${spec.data} where id = ${row.id}`;
  return Response.json({ ok: true });
}
