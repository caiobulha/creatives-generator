import "server-only";
import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { sql } from "./server";

// TikTok for Developers (Login Kit + Content Posting API). Docs: developers.tiktok.com/doc/content-posting-api-reference-photo-post
export const APP_URL = "https://carrinho.usestatura.com"; // domínio verificado no TikTok (fotos e redirect precisam dele)
export const REDIRECT = `${APP_URL}/api/tiktok/callback`;
const API = "https://open.tiktokapis.com/v2";
const KEY = process.env.TIKTOK_CLIENT_KEY ?? "", SECRET = process.env.TIKTOK_CLIENT_SECRET ?? "";

export const authUrl = (state: string) => `https://www.tiktok.com/v2/auth/authorize/?${new URLSearchParams({
  client_key: KEY, scope: "user.info.basic,video.upload", response_type: "code", redirect_uri: REDIRECT, state,
})}`;

// tokens guardados criptografados: um vazamento do banco não entrega acesso às contas do TikTok
const aes = () => createHash("sha256").update(`tiktok-tokens:${SECRET}`).digest();
export const seal = (s: string) => {
  const iv = randomBytes(12), c = createCipheriv("aes-256-gcm", aes(), iv);
  const body = Buffer.concat([c.update(s, "utf8"), c.final()]);
  return [iv, c.getAuthTag(), body].map((b) => b.toString("base64")).join(".");
};
export const open = (s: string) => {
  const [iv, tag, body] = s.split(".").map((p) => Buffer.from(p, "base64"));
  const d = createDecipheriv("aes-256-gcm", aes(), iv);
  d.setAuthTag(tag);
  return Buffer.concat([d.update(body), d.final()]).toString("utf8");
};

type Tokens = { access_token: string; refresh_token: string; expires_in: number; refresh_expires_in: number; open_id: string };

async function token(params: Record<string, string>): Promise<Tokens> {
  const r = await fetch(`${API}/oauth/token/`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_key: KEY, client_secret: SECRET, ...params }),
  });
  const data = await r.json();
  if (!r.ok || !data.access_token) throw new Error(`TikTok token: ${data.error ?? r.status} ${data.error_description ?? ""}`);
  return data;
}

async function save(userId: string, t: Tokens, name?: string) {
  await sql`insert into tiktok (user_id, open_id, name, access_token, refresh_token, expires_at, refresh_expires_at)
    values (${userId}, ${t.open_id}, ${name ?? ""}, ${seal(t.access_token)}, ${seal(t.refresh_token)},
      now() + make_interval(secs => ${t.expires_in}), now() + make_interval(secs => ${t.refresh_expires_in}))
    on conflict (user_id) do update set open_id = excluded.open_id, name = coalesce(nullif(${name ?? ""}, ''), tiktok.name),
      access_token = excluded.access_token, refresh_token = excluded.refresh_token,
      expires_at = excluded.expires_at, refresh_expires_at = excluded.refresh_expires_at`;
}

/** Callback do login: troca o código por tokens e guarda com o nome da conta. */
export async function connect(userId: string, code: string) {
  const t = await token({ code, grant_type: "authorization_code", redirect_uri: REDIRECT });
  const r = await fetch(`${API}/user/info/?fields=open_id,display_name`, { headers: { Authorization: `Bearer ${t.access_token}` } });
  const name = r.ok ? (await r.json()).data?.user?.display_name : undefined;
  await save(userId, t, name);
}

export async function account(userId: string): Promise<{ name: string } | null> {
  const [row] = await sql`select name from tiktok where user_id = ${userId} and refresh_expires_at > now()`;
  return row ? { name: row.name as string } : null;
}

/** Token válido (renova se faltar menos de 5 min); null se a conexão expirou ou o app trocou de chave. */
async function access(userId: string): Promise<string | null> {
  const [row] = await sql`select access_token, refresh_token, expires_at > now() + interval '5 minutes' as fresh
    from tiktok where user_id = ${userId} and refresh_expires_at > now()`;
  if (!row) return null;
  try {
    if (row.fresh) return open(row.access_token);
    const t = await token({ grant_type: "refresh_token", refresh_token: open(row.refresh_token) });
    await save(userId, t);
    return t.access_token;
  } catch {
    return null;
  }
}

export async function disconnect(userId: string) {
  const [row] = await sql`delete from tiktok where user_id = ${userId} returning access_token`;
  if (row) {
    try { // revoga no TikTok também; se falhar, a conexão já saiu do nosso banco
      await fetch(`${API}/oauth/revoke/`, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ client_key: KEY, client_secret: SECRET, token: open(row.access_token) }) });
    } catch {}
  }
}

/** Manda as fotos para a caixa de entrada do TikTok como rascunho (o usuário publica pelo app). */
export async function sendPhotos(userId: string, urls: string[], title: string, description: string): Promise<{ publishId: string } | "reconnect"> {
  const tk = await access(userId);
  if (!tk) return "reconnect";
  const r = await fetch(`${API}/post/publish/content/init/`, {
    method: "POST",
    headers: { Authorization: `Bearer ${tk}`, "Content-Type": "application/json; charset=UTF-8" },
    body: JSON.stringify({
      post_info: { title: title.slice(0, 90), description: description.slice(0, 4000) },
      source_info: { source: "PULL_FROM_URL", photo_cover_index: 0, photo_images: urls },
      post_mode: "MEDIA_UPLOAD",
      media_type: "PHOTO",
    }),
  });
  const data = await r.json().catch(() => ({}));
  if (r.status === 401 || data.error?.code === "access_token_invalid") return "reconnect";
  if (!r.ok || data.error?.code !== "ok") {
    console.error("[tiktok] envio falhou:", r.status, JSON.stringify(data.error));
    throw new Error(data.error?.message || "O TikTok recusou o envio");
  }
  return { publishId: data.data.publish_id };
}

/** O TikTok baixa e processa as fotos depois do init; só aqui dá para saber se o rascunho chegou. */
export async function publishStatus(userId: string, publishId: string): Promise<{ status: string; reason?: string } | "reconnect"> {
  const tk = await access(userId);
  if (!tk) return "reconnect";
  const r = await fetch(`${API}/post/publish/status/fetch/`, {
    method: "POST",
    headers: { Authorization: `Bearer ${tk}`, "Content-Type": "application/json; charset=UTF-8" },
    body: JSON.stringify({ publish_id: publishId }),
  });
  const data = await r.json().catch(() => ({}));
  if (r.status === 401 || data.error?.code === "access_token_invalid") return "reconnect";
  if (!r.ok || data.error?.code !== "ok") throw new Error(data.error?.message || "Não consegui consultar o TikTok");
  console.log("[tiktok] status", publishId, data.data.status, data.data.fail_reason ?? "");
  return { status: data.data.status, reason: data.data.fail_reason };
}
