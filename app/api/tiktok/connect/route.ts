import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { getUser } from "@/lib/auth";
import { APP_URL, authUrl } from "@/lib/tiktok";

// "Conectar TikTok": manda para a tela de autorização do TikTok; ?next=/c/<id> volta para o carrossel
export async function GET(req: Request) {
  const url = new URL(req.url);
  const next = /^\/(c\/[0-9a-f-]{36}|conta)$/.test(url.searchParams.get("next") ?? "") ? url.searchParams.get("next")! : "/conta";
  // o TikTok só volta para o domínio verificado, e o login (cookie) é por domínio: começa lá
  if (url.origin !== APP_URL && process.env.VERCEL_ENV === "production") return Response.redirect(`${APP_URL}${url.pathname}${url.search}`);
  if (!(await getUser())) return Response.redirect(`${url.origin}/entrar?next=${encodeURIComponent(next)}`);
  const state = randomBytes(16).toString("hex");
  const res = NextResponse.redirect(authUrl(state));
  const opts = { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax" as const, maxAge: 600, path: "/api/tiktok" };
  res.cookies.set("tt_state", state, opts);
  res.cookies.set("tt_next", next, opts);
  return res;
}
