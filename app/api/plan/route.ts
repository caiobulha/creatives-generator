import { getUser } from "@/lib/auth";
import { isPlan } from "@/lib/plans";
import { sql } from "@/lib/server";

// "Quero assinar": registra o pedido; a liberação é manual (Pix) até existir checkout
export async function POST(req: Request) {
  const user = await getUser();
  if (!user) return Response.json({ error: "Entre na sua conta" }, { status: 401 });
  const { plan } = await req.json();
  if (!isPlan(plan) || plan === "free") return Response.json({ error: "Plano inválido" }, { status: 400 });
  await sql`update users set wants_plan = ${plan} where id = ${user.id}`;
  return Response.json({ ok: true });
}
