import Link from "next/link";
import { PLANS, type PlanId } from "@/lib/plans";
import SubscribeButton from "./SubscribeButton";

const PAID: PlanId[] = ["iniciante", "criador", "escala"];
const brl = (n: number) => n.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** Tabela de planos: usada na landing, em /precos e em /conta. */
export default function Pricing({ current, loggedIn }: { current?: PlanId; loggedIn: boolean }) {
  return (
    <div className="plans">
      {PAID.map((id) => {
        const p = PLANS[id];
        const popular = id === "criador";
        return (
          <div key={id} className={`plan${popular ? " popular" : ""}`}>
            {popular && <span className="badge">Mais escolhido</span>}
            <h3>{p.name}</h3>
            <p className="price"><span>R$</span>{p.price}<small>/mês</small></p>
            <p className="muted small">R$ {brl(p.price / p.quota)} por carrossel</p>
            <ul>{p.perks.map((x) => <li key={x}>{x}</li>)}</ul>
            {current === id ? (
              <span className="btn" aria-disabled="true">Seu plano atual</span>
            ) : loggedIn ? (
              <SubscribeButton plan={id} primary={popular} />
            ) : (
              <Link href={`/entrar?next=/conta`} className={`btn${popular ? " primary" : ""}`}>Começar com 3 grátis</Link>
            )}
          </div>
        );
      })}
    </div>
  );
}
