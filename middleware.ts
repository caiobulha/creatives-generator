import { NextResponse, type NextRequest } from "next/server";

// renova o cookie de login a cada página aberta: o prazo de 30 dias conta da última visita, não do login
export function middleware(req: NextRequest) {
  const res = NextResponse.next();
  const sid = req.cookies.get("sid")?.value;
  if (sid) res.cookies.set("sid", sid, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 30 * 86400 });
  return res;
}

export const config = { matcher: ["/((?!_next/|api/|m/|examples/|favicon).*)"] };
