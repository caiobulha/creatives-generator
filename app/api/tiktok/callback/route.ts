import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getUser } from "@/lib/auth";
import { connect } from "@/lib/tiktok";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const jar = await cookies();
  const saved = jar.get("tt_next")?.value ?? "";
  const next = /^\/(c\/[0-9a-f-]{36}|conta)$/.test(saved) ? saved : "/conta";
  const ok = url.searchParams.get("state") && url.searchParams.get("state") === jar.get("tt_state")?.value; // contra CSRF
  const user = await getUser();
  const code = url.searchParams.get("code");
  let result = "erro";
  if (user && ok && code) {
    try { await connect(user.id, code); result = "conectado"; }
    catch (e) { console.error("[tiktok] conexão falhou:", (e as Error).message); }
  } else if (url.searchParams.get("error")) result = "cancelado"; // a pessoa tocou em "Cancelar" no TikTok
  const res = NextResponse.redirect(`${url.origin}${next}?tiktok=${result}`);
  res.cookies.set("tt_state", "", { path: "/api/tiktok", maxAge: 0 });
  res.cookies.set("tt_next", "", { path: "/api/tiktok", maxAge: 0 });
  return res;
}
