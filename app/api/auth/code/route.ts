import { normEmail, sendCode } from "@/lib/auth";

export async function POST(req: Request) {
  try {
    await sendCode(normEmail((await req.json()).email));
    return Response.json({ ok: true });
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 400 });
  }
}
