import Link from "next/link";
import NewCarousel from "@/components/NewCarousel";
import { requireUser } from "@/lib/auth";
import { PLANS } from "@/lib/plans";
import Refresher from "@/components/Refresher";
import { STATUS, usage } from "@/lib/quota";
import { sql } from "@/lib/server";

export const metadata = { title: "Meus carrosséis · Carrinho Laranja" };

export default async function AppHome() {
  const user = await requireUser("/app");
  const u = await usage(user);
  const list = await sql`
    select id, created_at, layout, product->>'title' as title, spec->'cover'->>'hook' as hook, images->>'cover' as cover, product->>'image' as photo,
      ${sql.unsafe(STATUS)} as status, error
    from carousels where user_id = ${user.id} order by created_at desc limit 60`;
  const plan = PLANS[user.plan];

  return (
    <main>
      <div className="usage">
        <span><strong>{u.left}</strong> de {u.quota} carrosséis {plan.monthly ? "neste mês" : "grátis"} · plano {plan.name}</span>
        <div className="meter" role="progressbar" aria-valuenow={u.used} aria-valuemin={0} aria-valuemax={u.quota} aria-label="Carrosséis usados">
          <span style={{ width: `${Math.min(100, (u.used / u.quota) * 100)}%` }} />
        </div>
        {user.plan === "free" && <Link href="/precos" className="small">Ver planos</Link>}
      </div>

      <NewCarousel left={u.left} />
      <Refresher active={list.some((c) => c.status === "gerando" || c.status === "fotos")} />

      <h2>Meus carrosséis</h2>
      {list.length === 0 ? (
        <p className="muted">Nenhum ainda. Cole o link de um produto que você já divulga para ver como fica.</p>
      ) : (
        <div className="grid">
          {list.map((c) => c.status === "gerando" || c.status === "erro" ? (
            <div key={c.id} className={`thumb ${c.status}`} aria-live="polite">
              <span className="ph note">{c.status === "gerando" ? <><span className="spin" aria-hidden="true" />Escrevendo o carrossel…</> : "Não deu certo"}</span>
              <span className="muted small">{c.status === "gerando" ? "Leva uns 2 minutos com as fotos. Pode sair do site." : `${c.error ?? "Erro"}. Não gastou seu carrossel; tente de novo.`}</span>
              <span className="muted small">{c.title}</span>
            </div>
          ) : (
            <Link key={c.id} href={`/c/${c.id}`} className="thumb">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {c.cover ? <img src={c.cover} alt="" /> : c.layout === "notas" ? <span className="ph note">{c.hook}</span> : <img src={c.photo} alt="" />}
              <span className="hook">{c.hook}</span>
              {c.status === "fotos" && <span className="muted small">Gerando as fotos…</span>}
              <span className="muted small">{c.title}</span>
            </Link>
          ))}
        </div>
      )}
    </main>
  );
}
