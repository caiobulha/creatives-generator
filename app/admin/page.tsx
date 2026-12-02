import { notFound } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getUser, requireUser } from "@/lib/auth";
import { PLANS, isPlan } from "@/lib/plans";
import { sql } from "@/lib/server";

export const metadata = { title: "Admin · Carrinho Laranja" };

async function setPlan(form: FormData) {
  "use server";
  const me = await getUser();
  if (!me?.admin) throw new Error("sem permissão"); // a action é um endpoint público: confere de novo
  const plan = form.get("plan");
  if (!isPlan(plan)) throw new Error("plano inválido");
  await sql`update users set plan = ${plan}, plan_since = now(), wants_plan = null where id = ${String(form.get("id"))}`;
  revalidatePath("/admin");
}

export default async function Admin() {
  const me = await requireUser("/admin");
  if (!me.admin) notFound();
  const users = await sql`
    select u.id, u.email, u.plan, u.wants_plan, u.created_at,
      count(c.id)::int as total,
      count(c.id) filter (where c.created_at >= date_trunc('month', now()))::int as month
    from users u left join carousels c on c.user_id = u.id
    group by u.id order by (u.wants_plan is not null) desc, u.created_at desc limit 500`;
  const paying = users.filter((u) => u.plan !== "free");
  const mrr = paying.reduce((s, u) => s + (isPlan(u.plan) ? PLANS[u.plan].price : 0), 0);

  return (
    <main>
      <h1>Admin</h1>
      <div className="stats">
        <div className="card"><span className="muted small">Usuários</span><strong>{users.length}</strong></div>
        <div className="card"><span className="muted small">Pagantes</span><strong>{paying.length}</strong></div>
        <div className="card"><span className="muted small">Receita mensal</span><strong>R$ {mrr}</strong></div>
        <div className="card"><span className="muted small">Pedidos de plano</span><strong>{users.filter((u) => u.wants_plan).length}</strong></div>
      </div>
      <div className="table-wrap">
        <table>
          <thead><tr><th>E-mail</th><th>Plano</th><th>Pediu</th><th>Mês</th><th>Total</th><th>Desde</th><th>Mudar plano</th></tr></thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} className={u.wants_plan ? "hl" : ""}>
                <td>{u.email}</td>
                <td>{isPlan(u.plan) ? PLANS[u.plan].name : u.plan}</td>
                <td>{u.wants_plan && isPlan(u.wants_plan) ? PLANS[u.wants_plan].name : ""}</td>
                <td>{u.month}</td>
                <td>{u.total}</td>
                <td>{new Date(u.created_at).toLocaleDateString("pt-BR")}</td>
                <td>
                  <form action={setPlan} className="inline">
                    <input type="hidden" name="id" value={u.id} />
                    <select name="plan" defaultValue={u.wants_plan ?? u.plan} aria-label={`Plano de ${u.email}`}>
                      {Object.entries(PLANS).map(([id, p]) => <option key={id} value={id}>{p.name}</option>)}
                    </select>
                    <button className="btn sm">Salvar</button>
                  </form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </main>
  );
}
