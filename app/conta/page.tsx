import Pricing from "@/components/Pricing";
import { requireUser } from "@/lib/auth";
import { PLANS, isPlan } from "@/lib/plans";
import { usage } from "@/lib/quota";
import { account } from "@/lib/tiktok";

export const metadata = { title: "Minha conta · Carrinho Laranja" };

export default async function Conta() {
  const user = await requireUser("/conta");
  const u = await usage(user);
  const plan = PLANS[user.plan];
  const tiktok = await account(user.id);
  return (
    <main>
      <h1>Minha conta</h1>
      <div className="card stack">
        <span className="muted small">E-mail</span>
        <strong>{user.email}</strong>
        <span className="muted small">Plano</span>
        <strong>{plan.name}{plan.price ? ` · R$ ${plan.price}/mês` : ""}</strong>
        <span>{u.used} de {u.quota} carrosséis usados {plan.monthly ? "neste mês" : "no teste grátis"}</span>
        {user.wants_plan && isPlan(user.wants_plan) && (
          <p className="ok small">Pedido do plano {PLANS[user.wants_plan].name} recebido. Vamos te mandar o pagamento por e-mail.</p>
        )}
        <form action="/api/auth/logout" method="post"><button className="btn">Sair</button></form>
      </div>
      <h2>TikTok</h2>
      <div className="card stack">
        {tiktok ? (
          <>
            <span>Conectado como <strong>{tiktok.name || "sua conta"}</strong>. Os carrosséis vão para os rascunhos dela.</span>
            <form action="/api/tiktok" method="post"><button className="btn">Desconectar</button></form>
          </>
        ) : (
          <>
            <span className="muted">Conecte para mandar os carrosséis direto para os rascunhos do TikTok.</span>
            <a className="btn primary" href="/api/tiktok/connect?next=/conta">Conectar TikTok</a>
          </>
        )}
      </div>
      <h2 id="planos">Planos</h2>
      <Pricing current={user.plan} loggedIn />
      <p className="muted small">Cancele quando quiser. Se não gostar, devolvemos o valor em até 7 dias.</p>
    </main>
  );
}
