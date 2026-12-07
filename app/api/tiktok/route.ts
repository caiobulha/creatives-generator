import { getUser } from "@/lib/auth";
import { account, disconnect } from "@/lib/tiktok";

export async function GET() {
  const user = await getUser();
  if (!user) return Response.json({ error: "Entre na sua conta" }, { status: 401 });
  return Response.json({ account: await account(user.id) });
}

// formulário "Desconectar" da página Minha conta
export async function POST(req: Request) {
  const user = await getUser();
  if (user) await disconnect(user.id);
  return Response.redirect(new URL("/conta?tiktok=desconectado", req.url), 303);
}
