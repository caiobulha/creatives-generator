import { normEmail, verifyCode } from "@/lib/auth";

export async function POST(req: Request) {
  try {
    const { email, code } = await req.json();
    await verifyCode(normEmail(email), String(code ?? "").trim());
    return Response.json({ ok: true });
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 400 });
  }
}
