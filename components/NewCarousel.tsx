"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { LAYOUTS, type LayoutId } from "@/lib/layouts";
import { PLANS } from "@/lib/plans";
import { STYLES, STYLE_PREVIEW, type StyleId } from "@/lib/styles";
import Loading from "./Loading";
import { toast } from "./Toaster";

const cheapest = Math.min(...Object.values(PLANS).filter((p) => p.price).map((p) => p.price / p.quota));

type Pick = { product: { title: string; image: string }; layout: LayoutId; style: StyleId; why: string };

// recomendado primeiro; o resto na ordem de sempre
const sorted = <T extends string>(ids: T[], first: T) => [first, ...ids.filter((x) => x !== first)];

/** Passo 1: cola o link (a IA lê o produto e recomenda). Passo 2: o usuário escolhe formato e estilo e gera. */
export default function NewCarousel({ left }: { left: number }) {
  const router = useRouter();
  const [link, setLink] = useState("");
  const [rec, setRec] = useState<Pick | null>(null);
  const [layout, setLayout] = useState<LayoutId>("mosaico");
  const [style, setStyle] = useState<StyleId>("viral");
  const [angle, setAngle] = useState("");
  const [why, setWhy] = useState(false);
  const [follow, setFollow] = useState(false);
  // fica lembrado no aparelho: quem ainda não tem carrinho escolheria a mesma coisa toda vez
  useEffect(() => { try { setFollow(localStorage.getItem("fim") === "seguir"); } catch {} }, []);
  const pickEnd = (f: boolean) => { setFollow(f); try { localStorage.setItem("fim", f ? "seguir" : "carrinho"); } catch {} };
  const [busy, setBusy] = useState<"" | "reading" | "writing">("");

  if (left <= 0) return (
    <div className="card upsell">
      <strong>Seus carrosséis acabaram.</strong>
      <p className="muted">Escolha um plano para continuar criando. A partir de R$ {cheapest.toLocaleString("pt-BR", { maximumFractionDigits: 2 })} por carrossel.</p>
      <Link href="/precos" className="btn primary">Ver planos</Link>
    </div>
  );

  async function post(path: string, body: object) {
    const r = await fetch(path, { method: "POST", body: JSON.stringify(body) });
    const data = await r.json();
    if (!r.ok) toast(data.error ?? "Algo deu errado. Tente de novo.", "error", data.upgrade ? { href: "/precos", label: "Ver planos" } : undefined);
    return r.ok ? data : null;
  }

  async function read(e: React.FormEvent) {
    e.preventDefault();
    setBusy("reading");
    const data: Pick | null = await post("/api/recommend", { link });
    if (data) { setRec(data); setLayout(data.layout); setStyle(data.style); }
    setBusy("");
  }

  async function generate() {
    setBusy("writing");
    const data = await post("/api/carousels", { link, layout, style, angle, why, follow });
    setBusy("");
    if (!data) return;
    // a IA escreve em segundo plano: o carrossel aparece na lista como "escrevendo" e o formulário fica livre
    setRec(null); setLink(""); setAngle(""); setWhy(false);
    toast("Carrossel na fila! Ele aparece em \"Meus carrosséis\" e fica pronto em uns 2 minutos, mesmo com o app fechado. Já pode colar outro link.");
    router.refresh();
  }

  const tag = (on: boolean) => on && <span className="rec">Recomendado</span>;

  return (
    <div className="card new">
      {busy === "reading" && <Loading messages={["Lendo o produto…", "Escolhendo o melhor formato…"]} />}
      <form onSubmit={read} className="stack">
        <label htmlFor="link"><strong>Cole o link do produto do TikTok Shop</strong></label>
        <p className="muted small">No app: abra o produto → Compartilhar → Copiar link.</p>
        <div className="row">
          <input id="link" className="field" value={link} onChange={(e) => { setLink(e.target.value); setRec(null); }}
            placeholder="https://vt.tiktok.com/..." inputMode="url" autoComplete="off" required disabled={!!busy} />
          {!rec && <button className="btn primary" disabled={!!busy}>{busy === "reading" ? "Lendo o produto…" : "Continuar"}</button>}
        </div>
      </form>

      {rec && (
        <>
          <div className="product">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={rec.product.image} alt="" referrerPolicy="no-referrer" />
            <span><strong>{rec.product.title}</strong>{rec.why && <span className="muted small">Recomendação: {rec.why}</span>}</span>
          </div>

          <fieldset className="layouts" disabled={!!busy}>
            <legend className="small"><strong>Formato</strong> · <Link href="/exemplos">ver exemplos</Link></legend>
            {sorted(Object.keys(LAYOUTS) as LayoutId[], rec.layout).map((id) => (
              <label key={id} className={`layout${layout === id ? " on" : ""}`}>
                <input type="radio" name="layout" value={id} checked={layout === id} onChange={() => setLayout(id)} />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/examples/${id}/slide_2.jpg`} alt="" width={90} height={120} loading="lazy" />
                <span><strong>{LAYOUTS[id].name} {tag(id === rec.layout)}</strong><span className="muted small">{LAYOUTS[id].desc}</span></span>
              </label>
            ))}
          </fieldset>

          {layout !== "notas" && ( // Notas tem visual próprio
            <fieldset className="stylepick" disabled={!!busy}>
              <legend className="small"><strong>Estilo</strong> · dá para trocar depois no editor</legend>
              {sorted(Object.keys(STYLES) as StyleId[], rec.style).map((id) => (
                <label key={id} className={`sp${style === id ? " on" : ""}`}>
                  <input type="radio" name="style" value={id} checked={style === id} onChange={() => setStyle(id)} />
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={STYLE_PREVIEW[id]} alt="" width={120} height={160} loading="lazy" />
                  <span>{STYLES[id]}</span>
                  {tag(id === rec.style)}
                </label>
              ))}
            </fieldset>
          )}

          <fieldset className="voice" disabled={!!busy}>
            <legend className="small"><strong>Último slide</strong></legend>
            <label className="check"><input type="radio" name="end" checked={!follow} onChange={() => pickEnd(false)} /> Mandar pro carrinho laranja</label>
            <label className="check"><input type="radio" name="end" checked={follow} onChange={() => pickEnd(true)} /> Pedir pra seguir (pra quem ainda não tem 1.000 seguidores)</label>
          </fieldset>

          <fieldset className="voice" disabled={!!busy}>
            <legend className="small"><strong>Seu jeito</strong> · opcional</legend>
            <label htmlFor="angle" className="muted small">Sua opinião, sua história ou como você fala. A IA usa isso para dar personalidade às dicas.</label>
            <textarea id="angle" className="field" rows={2} maxLength={300} value={angle} onChange={(e) => setAngle(e.target.value)}
              placeholder="Ex.: prefiro algodão porque poliéster é plástico; sou pai de 2 e testo tudo em casa" />
            {layout !== "lista" && ( // a Lista já explica cada item
              <label className="check"><input type="checkbox" checked={why} onChange={(e) => setWhy(e.target.checked)} /> Explicar o porquê de cada dica (uma linha curta embaixo)</label>
            )}
          </fieldset>

          <button className="btn primary lg" onClick={generate} disabled={!!busy}>{busy === "writing" ? "Enviando…" : "Gerar carrossel"}</button>
        </>
      )}
    </div>
  );
}
