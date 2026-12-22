import "server-only";
import type { User } from "./auth";
import { PLANS } from "./plans";
import { sql } from "./server";

// falhou, ou ficou "gerando" além do tempo máximo da função (morreu sem gravar o erro): não conta
export const FAILED = "(status = 'erro' or (status = 'gerando' and created_at < now() - interval '5 minutes'))";
/** Status para mostrar. "fotos" além do tempo máximo da função = ela morreu no meio: libera o editor, que gera o que faltou. */
export const STATUS = `case when ${FAILED} then 'erro' when status = 'fotos' and created_at < now() - interval '5 minutes' then 'pronto' else status end`;
const COUNTS = `not ${FAILED}`;

/** Carrosséis usados no período: no teste grátis conta tudo; nos planos, o mês corrente. */
export async function usage(user: Pick<User, "id" | "plan">) {
  const plan = PLANS[user.plan];
  // shortcut: período = mês do calendário; quando houver cobrança recorrente, usar a data de renovação da assinatura
  const [r] = plan.monthly
    ? await sql`select count(*)::int as n from carousels where user_id = ${user.id} and created_at >= date_trunc('month', now()) and ${sql.unsafe(COUNTS)}`
    : await sql`select count(*)::int as n from carousels where user_id = ${user.id} and ${sql.unsafe(COUNTS)}`;
  return { used: r.n as number, quota: plan.quota, left: Math.max(0, plan.quota - r.n) };
}

/** Carrossel do usuário (ou qualquer um, se admin). */
export async function ownCarousel(user: User, id: string) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const [row] = await sql`select id, user_id, product, spec, images, style, layout, ${sql.unsafe(STATUS)} as status, error from carousels where id = ${id}`;
  return row && (row.user_id === user.id || user.admin) ? row : null;
}
