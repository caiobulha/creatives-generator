"use client";
import { toBlob } from "html-to-image";
import { use, useCallback, useEffect, useRef, useState } from "react";
import { keys, type Images, type Row, type Spec } from "@/lib/schema";

const QW = 540, QH = 720, W = 1080, H = 1440;

export default function Editor({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [row, setRow] = useState<Row | null>(null);
  const [busy, setBusy] = useState<Record<string, boolean>>({});
  const [sel, setSel] = useState<string | null>(null);
  const [msg, setMsg] = useState("");
  const slides = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    fetch(`/api/carousels/${id}`).then((r) => r.json()).then(setRow);
  }, [id]);

  const image = useCallback(async (key: string, body: { prompt?: string } | File) => {
    setBusy((b) => ({ ...b, [key]: true }));
    const init: RequestInit = { method: "POST" };
    if (body instanceof File) {
      const form = new FormData();
      form.set("key", key);
      form.set("file", body);
      init.body = form;
    } else init.body = JSON.stringify({ key, ...body });
    const r = await fetch(`/api/carousels/${id}/image`, init);
    const data = await r.json();
    if (r.ok) setRow((row) => row && { ...row, images: { ...row.images, [key]: data.url } });
    else setMsg(data.error);
    setBusy((b) => ({ ...b, [key]: false }));
  }, [id]);

  // primeira visita: gera as imagens que faltam, 2 por vez (o fal.ai devolve 429 com muitas em paralelo)
  const started = useRef(false);
  useEffect(() => {
    if (!row || started.current) return;
    started.current = true;
    const todo = keys(row.spec).filter((k) => !row.images[k] && kindOf(row.spec, k) !== "product");
    const worker = async () => { for (let k; (k = todo.shift()); ) await image(k, {}); };
    worker(); worker();
  }, [row, image]);

  if (!row) return <main className="muted">Carregando…</main>;
  const { spec, product, images } = row;

  function edit(mut: (s: Spec) => void) {
    const next = structuredClone(spec);
    mut(next);
    setRow((r) => r && { ...r, spec: next });
    fetch(`/api/carousels/${id}`, { method: "PATCH", body: JSON.stringify(next) });
  }

  const caption = `${spec.caption}\n\n${spec.hashtags.join(" ")}`;
  const pending = Object.values(busy).some(Boolean);

  async function download() {
    setMsg("Preparando as imagens…");
    const files: File[] = [];
    for (const [i, node] of slides.current.entries()) {
      if (!node) continue;
      const blob = await toBlob(node, {
        width: W, height: H, pixelRatio: 1, type: "image/jpeg", quality: 0.92,
        style: { transform: "none" }, // a miniatura é escalada; o arquivo sai em tamanho real
      });
      files.push(new File([blob!], `slide_${i + 1}.jpg`, { type: "image/jpeg" }));
    }
    // celular: a folha de compartilhar tem "Salvar imagens", que manda direto para as Fotos, na ordem
    if (navigator.canShare?.({ files })) {
      try { await navigator.share({ files }); setMsg(""); } catch { setMsg(""); }
      return;
    }
    for (const f of files) {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(f);
      a.download = f.name;
      a.click();
      URL.revokeObjectURL(a.href);
    }
    setMsg("");
  }

  const tile = (key: string, x: number, y: number, full: boolean) => {
    const kind = kindOf(spec, key);
    const src = kind === "product" ? product.image : images[key];
    return (
      <div key={key} className={`tile${full ? " full" : ""}${kind === "product" ? " product" : ""}${key === "cover" ? " bw" : ""}${sel === key ? " selected" : ""}`}
        style={{ left: x, top: y }} onClick={() => setSel(key)} role="button" aria-label="Trocar imagem">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {src && <img src={src} alt="" crossOrigin="anonymous" />}
        {busy[key] && <div className="loading">gerando…</div>}
      </div>
    );
  };

  const text = (value: string, onSave: (v: string) => void, top: number, left: number, size: number, width: number) => (
    <div className="txt" contentEditable suppressContentEditableWarning spellCheck={false}
      style={{ top, left, fontSize: size, width, ["--stroke" as string]: `${2 * Math.max(3, Math.floor(size / 12))}px` }}
      onBlur={(e) => { const v = e.currentTarget.innerText.trim(); if (v !== value) onSave(v); }}>
      {value}
    </div>
  );

  return (
    <main>
      <h1>{product.title}</h1>
      <p className="muted">Toque num texto para editar. Toque numa foto para trocar.</p>
      <div className="bar">
        <button className="btn primary" onClick={download} disabled={pending}>Baixar para as Fotos</button>
        <button className="btn" onClick={() => navigator.clipboard.writeText(caption).then(() => setMsg("Legenda copiada"))}>Copiar legenda</button>
        <span className="muted" role="status">{pending ? "Gerando imagens…" : msg}</span>
      </div>

      <div className="strip">
        {/* capa + 5 slides do Sonnet (o último tem um quadrante só: foto inteira) */}
        {[null, ...spec.slides].map((s, i) => (
          <div className="frame" key={i}>
            <span className="num">{i + 1}</span>
            <div className="slide" ref={(el) => { slides.current[i] = el; }}>
              {s === null ? (
                <>
                  {tile("cover", 0, 0, true)}
                  {text(spec.cover.hook, (v) => edit((x) => { x.cover.hook = v; }), H * 0.62, W / 2, 76, W - 120)}
                </>
              ) : s.quads.length === 1 ? (
                <>
                  {tile(`s${i - 1}q0`, 0, 0, true)}
                  {text(s.title, (v) => edit((x) => { x.slides[i - 1].title = v; }), H * 0.62, W / 2, 76, W - 120)}
                </>
              ) : (
                <>
                  {s.quads.map((q, qi) => {
                    const x = (qi % 2) * QW, y = Math.floor(qi / 2) * QH;
                    return (
                      <div key={qi}>
                        {tile(`s${i - 1}q${qi}`, x, y, false)}
                        {/* dicas de cima acima do título; as de baixo no rodapé */}
                        {text(q.tip, (v) => edit((t) => { t.slides[i - 1].quads[qi].tip = v; }), y + (qi < 2 ? QH - 170 : QH - 110), x + QW / 2, 46, QW - 50)}
                      </div>
                    );
                  })}
                  {text(s.title, (v) => edit((x) => { x.slides[i - 1].title = v; }), H / 2 + 10, W / 2, 68, W - 80)}
                </>
              )}
            </div>
          </div>
        ))}
      </div>

      {sel && <ImagePanel key={sel} spec={spec} k={sel} busy={!!busy[sel]} onGenerate={(p) => image(sel, { prompt: p })} onUpload={(f) => image(sel, f)} onClose={() => setSel(null)} />}

      <div className="panel">
        <label htmlFor="cap" className="muted">Legenda</label>
        <textarea id="cap" className="field" rows={2} defaultValue={spec.caption} onBlur={(e) => edit((s) => { s.caption = e.target.value; })} />
        <label htmlFor="tags" className="muted">Hashtags</label>
        <input id="tags" className="field" defaultValue={spec.hashtags.join(" ")}
          onBlur={(e) => edit((s) => { s.hashtags = e.target.value.split(/\s+/).filter(Boolean); })} />
      </div>
    </main>
  );
}

function kindOf(spec: Spec, key: string) {
  if (key === "cover") return "cover";
  const [, si, qi] = key.match(/^s(\d+)q(\d+)$/)!.map(Number);
  return spec.slides[si].quads[qi].kind;
}

function ImagePanel({ spec, k, busy, onGenerate, onUpload, onClose }: {
  spec: Spec; k: string; busy: boolean; onGenerate: (p: string) => void; onUpload: (f: File) => void; onClose: () => void;
}) {
  const kind = kindOf(spec, k);
  const [prompt, setPrompt] = useState(k === "cover" ? spec.cover.ai_prompt : spec.slides[+k.split("q")[0].slice(1)].quads[+k.split("q")[1]].ai_prompt);
  if (kind === "product") return (
    <div className="panel"><span>Este quadrante usa a foto real do produto.</span><button className="btn" onClick={onClose}>Fechar</button></div>
  );
  return (
    <div className="panel">
      <label htmlFor="prompt" className="muted">Descreva a foto (em inglês funciona melhor)</label>
      <textarea id="prompt" className="field" rows={3} value={prompt} onChange={(e) => setPrompt(e.target.value)} />
      <div className="bar" style={{ margin: 0 }}>
        <button className="btn primary" disabled={busy} onClick={() => onGenerate(prompt)}>{busy ? "Gerando…" : "Gerar outra"}</button>
        <label className="btn">
          Enviar minha foto
          <input type="file" accept="image/*" hidden onChange={(e) => e.target.files?.[0] && onUpload(e.target.files[0])} />
        </label>
        <button className="btn" onClick={onClose}>Fechar</button>
      </div>
    </div>
  );
}
