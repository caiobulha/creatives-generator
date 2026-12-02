"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { LAYOUTS, type LayoutId } from "@/lib/layouts";
import { PLANS } from "@/lib/plans";

const cheapest = Math.min(...Object.values(PLANS).filter((p) => p.price).map((p) => p.price / p.quota));

export default function NewCarousel({ left }: { left: number }) {
  const router = useRouter();
  const [link, setLink] = useState("");
  const [layout, setLayout] = useState<LayoutId>("mosaico");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ text: string; upgrade?: boolean } | null>(null);

  if (left <= 0) return (
    <div className="card upsell">
      <strong>Seus carrosséis acabaram.</strong>
      <p className="muted">Escolha um plano para continuar criando. A partir de R$ {cheapest.toLocaleString("pt-BR", { maximumFractionDigits: 2 })} por carrossel.</p>
      <Link href="/precos" className="btn primary">Ver planos</Link>
    </div>
  );

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const r = await fetch("/api/carousels", { method: "POST", body: JSON.stringify({ link, layout }) });
    const data = await r.json();
    if (r.ok) return router.push(`/c/${data.id}`);
    setError({ text: data.error, upgrade: data.upgrade });
    setBusy(false);
  }

  return (
    <form onSubmit={submit} className="card new">
      <label htmlFor="link"><strong>Cole o link do produto do TikTok Shop</strong></label>
      <p className="muted small">No app: abra o produto → Compartilhar → Copiar link.</p>
      <fieldset className="layouts" disabled={busy}>
        <legend className="small"><strong>Formato</strong> · <Link href="/exemplos">ver exemplos</Link></legend>
        {(Object.entries(LAYOUTS) as [LayoutId, (typeof LAYOUTS)[LayoutId]][]).map(([id, l]) => (
          <label key={id} className={`layout${layout === id ? " on" : ""}`}>
            <input type="radio" name="layout" value={id} checked={layout === id} onChange={() => setLayout(id)} />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/examples/${id}/slide_2.jpg`} alt="" width={90} height={120} loading="lazy" />
            <span><strong>{l.name}</strong><span className="muted small">{l.desc}</span></span>
          </label>
        ))}
      </fieldset>
      <div className="row">
        <input id="link" className="field" value={link} onChange={(e) => setLink(e.target.value)}
          placeholder="https://vt.tiktok.com/..." inputMode="url" autoComplete="off" required disabled={busy} />
        <button className="btn primary" disabled={busy}>{busy ? "Escrevendo…" : "Gerar carrossel"}</button>
      </div>
      {busy && <p className="muted small" role="status">A IA está lendo o produto e escrevendo as dicas. Leva uns 30 segundos.</p>}
      {error && <p className="error small" role="alert">{error.text}{error.upgrade && <> · <Link href="/precos">ver planos</Link></>}</p>}
    </form>
  );
}
