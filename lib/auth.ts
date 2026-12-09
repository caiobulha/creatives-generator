import "server-only";
import { createHash, randomBytes, randomInt, timingSafeEqual } from "node:crypto";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { isPlan, type PlanId } from "./plans";
import { sql } from "./server";

const COOKIE = "sid";
const hash = (s: string) => createHash("sha256").update(s).digest("hex");
export const normEmail = (e: unknown) => String(e ?? "").trim().toLowerCase();
const validEmail = (e: string) => /^[^\s@]{1,64}@[^\s@]+\.[^\s@]{2,}$/.test(e) && e.length <= 254;

export type User = { id: string; email: string; plan: PlanId; plan_since: string; wants_plan: string | null; admin: boolean };

/** Manda um código de 6 dígitos (vale 10 min). Sem RESEND_API_KEY, em dev o código vai para o log. */
export async function sendCode(email: string) {
  if (!validEmail(email)) throw new Error("E-mail inválido");
  const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
  // no máximo 1 código por minuto por e-mail (o código anterior expira 10 min depois de criado)
  const rows = await sql`
    insert into login_codes (email, code_hash, expires_at) values (${email}, ${hash(email + code)}, now() + interval '10 minutes')
    on conflict (email) do update set code_hash = excluded.code_hash, expires_at = excluded.expires_at, attempts = 0
      where login_codes.expires_at < now() + interval '9 minutes'
    returning email`;
  if (!rows.length) throw new Error("Espere 1 minuto para pedir outro código");

  if (!process.env.RESEND_API_KEY) {
    // shortcut: sem e-mail configurado o código só aparece nos logs da Vercel (uso pessoal); para abrir a outras pessoas, configurar o Resend
    console.log(`[login] código para ${email}: ${code}`);
    return;
  }
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: process.env.EMAIL_FROM ?? "Carrinho Laranja <onboarding@resend.dev>",
      to: email,
      subject: `Seu código: ${code}`,
      text: `Seu código para entrar no Carrinho Laranja é ${code}.\n\nEle vale por 10 minutos. Se não foi você, ignore este e-mail.`,
    }),
  });
  if (!r.ok) {
    await sql`delete from login_codes where email = ${email}`; // libera tentar de novo na hora
    throw new Error("Não consegui enviar o e-mail agora");
  }
}

/** Confere o código (máx. 5 tentativas) e abre uma sessão de 30 dias. */
export async function verifyCode(email: string, code: string) {
  const [row] = await sql`select code_hash, attempts from login_codes where email = ${email} and expires_at > now()`;
  if (!row || row.attempts >= 5) throw new Error("Código expirado. Peça um novo");
  const ok = /^\d{6}$/.test(code) && timingSafeEqual(Buffer.from(row.code_hash), Buffer.from(hash(email + code)));
  if (!ok) {
    await sql`update login_codes set attempts = attempts + 1 where email = ${email}`;
    throw new Error("Código incorreto");
  }
  await sql`delete from login_codes where email = ${email}`;
  const [user] = await sql`insert into users (email) values (${email}) on conflict (email) do update set email = excluded.email returning id`;
  const token = randomBytes(32).toString("base64url");
  await sql`insert into sessions (token_hash, user_id, expires_at) values (${hash(token)}, ${user.id}, now() + interval '30 days')`;
  (await cookies()).set(COOKIE, token, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 30 * 86400 });
}

export async function getUser(): Promise<User | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) {
    // shortcut: diagnóstico do "deslogou sozinho"; loga todo visitante anônimo, tirar quando abrir ao público
    console.warn("[auth] sem cookie de login:", (await headers()).get("user-agent"));
    return null;
  }
  const [u] = await sql`
    select u.id, u.email, u.plan, u.plan_since, u.wants_plan, s.expires_at < now() + interval '29 days' as renew
    from sessions s join users u on u.id = s.user_id
    where s.token_hash = ${hash(token)} and s.expires_at > now()`;
  if (!u) {
    console.warn("[auth] cookie veio, mas a sessão não existe ou venceu");
    return null;
  }
  // sessão deslizante: quem usa não é deslogado; no máximo uma escrita por dia
  if (u.renew) await sql`update sessions set expires_at = now() + interval '30 days' where token_hash = ${hash(token)}`;
  const { renew: _, ...rest } = u;
  const admins = (process.env.ADMIN_EMAILS ?? "").split(",").map(normEmail).filter(Boolean);
  return { ...(rest as Omit<User, "admin">), plan: isPlan(u.plan) ? u.plan : "free", admin: admins.includes(u.email) };
}

/** Para páginas: manda para o login se não houver sessão. */
export async function requireUser(next: string): Promise<User> {
  const u = await getUser();
  if (!u) redirect(`/entrar?next=${encodeURIComponent(next)}`);
  return u;
}

export async function logout() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await sql`delete from sessions where token_hash = ${hash(token)}`;
  jar.delete(COOKIE);
}
