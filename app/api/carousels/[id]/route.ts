import { getUser } from "@/lib/auth";
import { ownCarousel } from "@/lib/quota";
import { Carousel } from "@/lib/schema";
import { sql } from "@/lib/server";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getUser();
  if (!user) return Response.json({ error: "Entre na sua conta" }, { status: 401 });
  const row = await ownCarousel(user, (await params).id);
  return row ? Response.json(row) : Response.json({ error: "não encontrado" }, { status: 404 });
}

// salva o texto editado no editor
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getUser();
  if (!user) return Response.json({ error: "Entre na sua conta" }, { status: 401 });
  const row = await ownCarousel(user, (await params).id);
  if (!row) return Response.json({ error: "não encontrado" }, { status: 404 });
  const spec = Carousel.safeParse(await req.json());
  if (!spec.success) return Response.json({ error: "formato inválido" }, { status: 400 });
  await sql`update carousels set spec = ${spec.data} where id = ${row.id}`;
  return Response.json({ ok: true });
}
