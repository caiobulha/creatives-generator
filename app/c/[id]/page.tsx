"use client";
import { toJpeg } from "html-to-image";
import Link from "next/link";
import Loading from "@/components/Loading";
import { toast } from "@/components/Toaster";
import { use, useCallback, useEffect, useRef, useState } from "react";
import { missing, promptFor, type Images, type Row, type Spec } from "@/lib/schema";
import { STYLES, type StyleId } from "@/lib/styles";

const MAX_SLIDES = 20; // mesmo limite do servidor
const QW = 540, QH = 720, W = 1080, H = 1440;
const ROT = ["-2.5deg", "2deg", "1.5deg", "-2deg"]; // inclinação das dicas no estilo Feminino, para parecer colado à mão

export default function Editor({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [row, setRow] = useState<Row | null>(null);
  const [busy, setBusy] = useState<Record<string, boolean>>({});
  const [sel, setSel] = useState<string | null>(null);
  const [msg, setMsg] = useState("");
  const [hooksBusy, setHooksBusy] = useState(false);
  const slides = useRef<(HTMLDivElement | null)[]>([]);
  // salvamentos em fila: dois cliques rápidos não podem chegar ao servidor fora de ordem
  const saving = useRef(Promise.resolve());
  const save = (body: unknown) => { saving.current = saving.current.then(() => fetch(`/api/carousels/${id}`, { method: "PATCH", body: JSON.stringify(body) })).then(() => {}, () => {}); };

  useEffect(() => {
    let t: ReturnType<typeof setTimeout>, on = true;
    const again = () => { if (on) t = setTimeout(load, 3000); };
    // com prazo: o iPhone congela a página com a tela apagada e o pedido pode nunca responder
    const load = () => fetch(`/api/carousels/${id}`, { signal: AbortSignal.timeout(15_000) }).then((r) => {
      if (r.status === 401) location.href = `/entrar?next=/c/${id}`;
      else if (r.status >= 500) again();
      else if (!r.ok) setMsg("Carrossel não encontrado");
      else return r.json().then((row: Row) => {
        if (row.status === "gerando") { setMsg("A IA ainda está escrevendo este carrossel…"); again(); }
        else if (row.status === "erro") setMsg(`Não deu certo: ${row.error ?? "erro"}. Volte e tente de novo; não gastou seu carrossel.`);
        else {
          setMsg("");
          // só as fotos e o status: o texto pode ter edição ainda não salva
          setRow((old) => old ? { ...old, images: row.images, status: row.status } : row);
          if (row.status === "fotos") again();
        }
      });
    }).catch(again);
    load();
    return () => { on = false; clearTimeout(t); };
  }, [id]);

  const image = useCallback(async (key: string, body?: File | "original", quiet = false) => {
    setBusy((b) => ({ ...b, [key]: true }));
    const init: RequestInit = { method: "POST" };
    if (body instanceof File) {
      const form = new FormData();
      form.set("key", key);
      form.set("file", body);
      init.body = form;
    } else init.body = JSON.stringify(body === "original" ? { key, original: true } : { key, fill: quiet });
    // falha passageira (rede, timeout, gerador ocupado): tenta 3x, esperando 4 s e depois 8 s
    let r: Response | null = null, data: { url?: string | null; error?: string } = {};
    for (let attempt = 0; attempt < 3; attempt++) {
      if (attempt) await new Promise((ok) => setTimeout(ok, attempt * 4000));
      // a função morre em 60 s; sem prazo aqui, uma resposta perdida travava a fila para sempre
      r = await fetch(`/api/carousels/${id}/image`, { ...init, signal: AbortSignal.timeout(70_000) }).catch(() => null);
      data = r ? await r.json().catch(() => ({ error: "A imagem demorou demais. Toque nela para tentar de novo." })) : { error: "Sem conexão. Toque na imagem para tentar de novo." };
      if (r?.ok || body instanceof File || (r && r.status < 500)) break; // upload e erro definitivo não repetem
    }
    if (r?.ok) setRow((row) => {
      if (!row) return row;
      const images = { ...row.images };
      if (data.url) images[key] = data.url;
      else delete images[key]; // voltou para a foto original do produto
      return { ...row, images };
    });
    else if (!quiet) toast(data.error ?? "Não consegui gerar a imagem. Toque nela para tentar de novo.", "error");
    setBusy((b) => ({ ...b, [key]: false }));
    return !!r?.ok;
  }, [id]);

  // quem gera é o servidor (status "fotos"); aqui só o que ele não conseguiu, 2 por vez (o fal.ai devolve 429 com muitas em paralelo)
  const started = useRef(false);
  useEffect(() => {
    if (!row || row.status === "fotos" || started.current) return;
    started.current = true;
    const todo = missing(row);
    let failed = 0;
    const worker = async () => { for (let k; (k = todo.shift()); ) if (!(await image(k, undefined, true))) failed++; };
    Promise.all([worker(), worker()]).then(() => {
      if (failed) toast(`${failed === 1 ? "1 imagem não foi gerada" : `${failed} imagens não foram geradas`}. Toque no quadro vazio para tentar de novo; ao baixar ou enviar eu tento de novo sozinho.`, "error");
    });
  }, [row, image]);

  // antes de baixar ou enviar: gera o que faltou; se ainda faltar, não sai slide sem foto
  async function ensureImages() {
    if (!row) return false;
    let failed = 0;
    for (const k of missing(row)) if (!(await image(k, undefined, true))) failed++;
    if (failed) toast(`${failed === 1 ? "1 imagem ainda não foi gerada" : `${failed} imagens ainda não foram geradas`}. Toque no quadro vazio para tentar de novo antes de baixar ou enviar.`, "error");
    return !failed;
  }

  if (!row) return <main><Link href="/app" className="small">← Meus carrosséis</Link><p className="muted" role="status">{msg || "Carregando…"}</p></main>;
  const { spec, product, images } = row;

  function edit(mut: (s: Spec) => void) {
    const next = structuredClone(spec);
    mut(next);
    setRow((r) => r && { ...r, spec: next });
    save(next);
  }

  const todo = row.status === "fotos" ? missing(row) : [];
  const working = (k: string) => !!busy[k] || todo.includes(k);
  const pending = row.status === "fotos" || Object.values(busy).some(Boolean);

  // duplica (dup) ou exclui o slide si; as fotos andam junto (chaves s{slide}q{quad} mudam de número)
  function slideOp(si: number, dup: boolean) {
    if (!dup && !confirm("Excluir este slide?")) return;
    const next = structuredClone(spec);
    if (dup) next.slides.splice(si + 1, 0, structuredClone(spec.slides[si]));
    else next.slides.splice(si, 1);
    const imgs: Images = {};
    for (const [k, v] of Object.entries(images)) {
      const m = k.match(/^s(\d+)q(\d+)$/);
      if (!m) { imgs[k] = v; continue; }
      const s = +m[1];
      if (dup) {
        imgs[`s${s > si ? s + 1 : s}q${m[2]}`] = v;
        if (s === si) imgs[`s${si + 1}q${m[2]}`] = v;
      } else if (s !== si) imgs[`s${s > si ? s - 1 : s}q${m[2]}`] = v;
    }
    setSel(null); // a foto selecionada pode ter mudado de número ou sumido
    setRow((r) => r && { ...r, spec: next, images: imgs });
    save({ spec: next, images: imgs });
  }

  function setStyle(style: StyleId) {
    setRow((r) => r && { ...r, style });
    save({ style });
  }

  // confere no JPEG pronto se cada foto saiu: onde ela deveria estar, mais da metade cinza do fundo vazio (#9aa0a6) = faltou
  async function photosDrawn(url: string, node: HTMLElement, imgs: HTMLImageElement[]) {
    const shown = imgs.filter((img) => img.naturalWidth); // foto que nem carregou na tela não tem como sair
    if (!shown.length) return true;
    const c = document.createElement("canvas");
    c.width = W; c.height = H;
    const ctx = c.getContext("2d", { willReadFrequently: true })!;
    ctx.drawImage(await createImageBitmap(await (await fetch(url)).blob()), 0, 0);
    const box = node.getBoundingClientRect(), sx = W / box.width, sy = H / box.height; // a miniatura na tela é escalada
    return shown.every((img) => {
      const r = img.getBoundingClientRect();
      let gray = 0, n = 0;
      for (let a = 1; a < 10; a++) for (let b = 1; b < 10; b++) {
        const x = Math.floor((r.left - box.left + (r.width * a) / 10) * sx), y = Math.floor((r.top - box.top + (r.height * b) / 10) * sy);
        if (x < 0 || y < 0 || x >= W || y >= H) continue;
        const [R, G, B] = ctx.getImageData(x, y, 1, 1).data;
        n++;
        if (Math.abs(R - 154) + Math.abs(G - 160) + Math.abs(B - 166) < 18) gray++;
      }
      return !n || gray / n < 0.5;
    });
  }

  async function render() {
    const files: File[] = [];
    for (const [i, node] of slides.current.entries()) {
      if (!node) continue;
      // JPEG de verdade: o TikTok recusa PNG (toBlob ignora o type e sempre gera PNG)
      const opts = {
        width: W, height: H, pixelRatio: 1, quality: 0.92, backgroundColor: "#ffffff",
        style: { transform: "none" }, // a miniatura é escalada; o arquivo sai em tamanho real
      };
      const imgs = [...node.querySelectorAll("img")];
      await Promise.all(imgs.map((img) => img.decode().catch(() => {}))); // fotos carregadas antes de fotografar o slide
      // Safari (iPhone) às vezes desenha sem as fotos: repete até as fotos aparecerem de fato nos pixels
      let url = "";
      for (let t = 0; t < 6 && !(url && (await photosDrawn(url, node, imgs))); t++) url = await toJpeg(node, opts).catch(() => url); // falha da captura = mais uma tentativa
      if (!url || !(await photosDrawn(url, node, imgs))) throw new Error(`o slide ${i + 1} saiu sem foto. Tente de novo`);
      files.push(new File([await (await fetch(url)).blob()], `slide_${i + 1}.jpg`, { type: "image/jpeg" }));
    }
    return files;
  }

  // rascunho na caixa de entrada do TikTok: lá a pessoa põe o produto, a música e publica
  async function sendTikTok() {
    const connectUrl = `/api/tiktok/connect?next=/c/${id}`;
    const st = await fetch("/api/tiktok").then((r) => r.json()).catch(() => ({}));
    if (!st.account) { location.href = connectUrl; return; }
    if (!(await ensureImages())) return;
    setMsg("Enviando para o TikTok…");
    try {
      const urls: string[] = [];
      for (const f of await render()) {
        const form = new FormData();
        form.set("file", f);
        const r = await fetch(`/api/carousels/${id}/tiktok`, { method: "POST", body: form });
        const d = await r.json();
        if (!r.ok) throw new Error(d.error);
        urls.push(d.url);
      }
      const r = await fetch(`/api/carousels/${id}/tiktok`, { method: "POST", body: JSON.stringify({ urls }) });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error);
      if (d.result === "reconnect") { location.href = connectUrl; return; }
      // o TikTok ainda baixa e processa as fotos: espera o veredito antes de dizer que deu certo
      const publishId = d.result.publishId;
      for (let i = 0; i < 30; i++) {
        await new Promise((ok) => setTimeout(ok, 3000));
        const s = await fetch(`/api/carousels/${id}/tiktok`, { method: "POST", body: JSON.stringify({ publishId }) }).then((r) => r.json());
        const res = s.result;
        if (!res || res === "reconnect") throw new Error(s.error || "conecte o TikTok de novo");
        if (res.status === "FAILED") throw new Error(`o TikTok não aceitou as fotos (${res.reason || "sem motivo"})`);
        if (res.status === "SEND_TO_USER_INBOX" || res.status === "PUBLISH_COMPLETE") {
          setMsg("");
          toast(`Chegou no TikTok de ${st.account.name || "você"}! Para abrir o rascunho: no app do TikTok, toque em Mensagens → Notificações do sistema → "Seu conteúdo está pronto para edição".`);
          return;
        }
      }
      setMsg("");
      toast("O TikTok ainda está processando. Em alguns minutos, confira no app do TikTok: Mensagens → Notificações do sistema.");
    } catch (e) {
      setMsg("");
      toast(`Não consegui enviar para o TikTok: ${(e as Error).message || "tente de novo"}`, "error");
    }
  }

  async function download() {
    if (!(await ensureImages())) return;
    setMsg("Preparando as imagens…");
    let files: File[];
    try { files = await render(); } catch (e) {
      setMsg("");
      toast(`Não consegui montar as imagens: ${(e as Error).message}`, "error");
      return;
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

  const tile = (key: string, x: number, y: number, w = QW, h = QH) => {
    const kind = kindOf(spec, key);
    const src = images[key] ?? (kind === "product" ? product.image : undefined);
    const full = w === W && h === H;
    return (
      <div key={key} className={`tile${full ? " full" : ""}${w === W && !full ? " wide" : ""}${kind === "product" && !images[key] ? " product" : ""}${key === "cover" ? " bw" : ""}${sel === key ? " selected" : ""}`}
        style={{ left: x, top: y, width: w, height: h, ["--trot" as string]: full ? "0deg" : ROT[+(key.split("q")[1] ?? 0)] }} onClick={() => setSel(key)} role="button" aria-label="Trocar imagem">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {src && <img src={src} alt="" crossOrigin="anonymous" />}
        {working(key) && <div className="loading">gerando…</div>}
      </div>
    );
  };

  // cls: tip | title | hook (cada estilo desenha de um jeito); rot só é usado no estilo Feminino
  const text = (value: string, onSave: (v: string) => void, top: number, left: number, size: number, width: number, cls: string, rot = "0deg") => (
    <div className={`txt ${cls}`} contentEditable suppressContentEditableWarning spellCheck={false}
      style={{ top, left, maxWidth: width, ["--fs" as string]: `${size}px`, ["--chars" as string]: value.length, ["--rot" as string]: rot, ["--stroke" as string]: `${2 * Math.max(3, Math.floor(size / 12))}px` }}
      onBlur={(e) => { const v = e.currentTarget.innerText.trim(); if (v !== value) onSave(v); }}>
      {value}
    </div>
  );

  // texto em fluxo (layout Notas), sem posição absoluta
  const flow = (value: string, onSave: (v: string) => void, cls: string) => (
    <div className={`ntxt ${cls}`} contentEditable suppressContentEditableWarning spellCheck={false}
      onBlur={(e) => { const v = e.currentTarget.innerText.trim(); if (v !== value) onSave(v); }}>{value}</div>
  );
  const setTitle = (si: number) => (v: string) => edit((x) => { x.slides[si].title = v; });
  const setTip = (si: number, qi: number) => (v: string) => edit((x) => { x.slides[si].quads[qi].tip = v; });
  const setWhy = (si: number, qi: number) => (v: string) => edit((x) => { x.slides[si].quads[qi].why = v; });
  // dica (+ o porquê, se houver) num bloco que cresce para cima a partir de `bottom`: dica longa nunca invade o título
  const tipWhy = (q: Spec["slides"][number]["quads"][number], si: number, qi: number, y: number, x: number, size: number, width: number, bottom: number) => {
    const part = (value: string, onSave: (v: string) => void, cls: string, fs: number) => (
      <div className={`txt ${cls}`} contentEditable suppressContentEditableWarning spellCheck={false}
        style={{ maxWidth: width, ["--fs" as string]: `${fs}px`, ["--rot" as string]: ROT[qi], ["--stroke" as string]: `${2 * Math.max(3, Math.floor(fs / 12))}px` }}
        onBlur={(e) => { const v = e.currentTarget.innerText.trim(); if (v !== value) onSave(v); }}>{value}</div>
    );
    return (
      <div className="tipbox" style={{ top: bottom, left: x }}>
        {part(q.tip, setTip(si, qi), "tip", size)}
        {q.why && part(q.why, setWhy(si, qi), "why", Math.round(size * 0.7))}
      </div>
    );
  };
  const last = spec.slides.length; // índice (na tira) do slide de fechamento
  const layout = row.layout;
  const viral = row.style === "viral";

  // um slide por layout; i = posição na tira (0 = capa), si = índice em spec.slides
  function body(s: Spec["slides"][number] | null, i: number) {
    const si = i - 1;
    if (layout === "notas") return (
      <div className="notes">
        <div className="nbar"><span>‹ Notas</span><span>Concluído</span></div>
        <div className="ndate">{new Date().toLocaleDateString("pt-BR", { day: "numeric", month: "long", year: "numeric" })}</div>
        {s === null ? (
          <>{flow(spec.cover.hook, (v) => edit((x) => { x.cover.hook = v; }), "ntitle big")}<div className="nhint">salva pra não esquecer →</div></>
        ) : i === last ? (
          <>{flow(s.title, setTitle(si), "ntitle big")}<div className="nhint">mais notas assim no perfil ✓</div></>
        ) : (
          <>
            {flow(s.title, setTitle(si), "ntitle")}
            <ul className="nlist">
              {s.quads.map((q, qi) => (
                <li key={qi}>
                  <span className="ncheck" aria-hidden="true" />
                  <div>
                    {flow(q.tip, setTip(si, qi), "nitem")}
                    {q.why && flow(q.why, setWhy(si, qi), "nwhy")}
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {q.kind === "product" && <img className="nphoto" src={product.image} alt="" crossOrigin="anonymous" />}
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    );
    if (s === null) return <>{tile("cover", 0, 0, W, H)}{text(spec.cover.hook, (v) => edit((x) => { x.cover.hook = v; }), H * 0.62, W / 2, 76, W - 120, "hook")}</>;
    if (i === last || s.quads.length === 1 && layout !== "lista") return <>{tile(`s${si}q0`, 0, 0, W, H)}{text(s.title, setTitle(si), H * 0.62, W / 2, 76, W - 120, i === last ? "hook end" : "hook")}</>;
    if (layout === "lista") return (
      <>
        {tile(`s${si}q0`, 0, 0, W, H)}
        {/* número escuro só sobre a foto oficial do produto (fundo branco); na cena gerada fica normal */}
        <div className={`bignum${s.quads[0]?.kind === "product" && !images[`s${si}q0`] ? " dark" : ""}`} aria-hidden="true">{i}</div>
        {text(s.title, setTitle(si), H * 0.68, W / 2, 72, W - 140, "hook item")}
        {s.quads[0] && text(s.quads[0].tip, setTip(si, 0), H * 0.82, W / 2, 46, W - 160, "tip")}
      </>
    );
    if (layout === "versus") return (
      <>
        {s.quads.slice(0, 2).map((q, qi) => (
          <div key={qi}>
            {tile(`s${si}q${qi}`, 0, qi * QH, W, QH)}
            <span className={`vs ${qi ? "yes" : "no"}`} style={{ top: qi * QH + 40 }}>{qi ? "✓ PREFIRA" : "✕ EVITE"}</span>
            {tipWhy(q, si, qi, qi * QH + QH - 110, W / 2, 50, W - 120, qi * QH + QH - 40)}
          </div>
        ))}
        {text(s.title, setTitle(si), H / 2, W / 2, 68, W - 80, "title")}
      </>
    );
    return (
      <>
        {s.quads.map((q, qi) => {
          const x = (qi % 2) * QW, y = Math.floor(qi / 2) * QH;
          return (
            <div key={qi}>
              {tile(`s${si}q${qi}`, x, y)}
              {/* dicas de cima acima do título; as de baixo no rodapé */}
              {/* Viral: como nos prints, a dica de cima fica a ~65px da emenda e a de baixo a ~80px do rodapé */}
              {tipWhy(q, si, qi, y + (qi < 2 ? QH - 170 : QH - 110), x + QW / 2, 46, QW - 50, y + (viral ? (qi < 2 ? QH - 65 : QH - 80) : (qi < 2 ? QH - 115 : QH - 40)))}
            </div>
          );
        })}
        {text(s.title, setTitle(si), viral ? H / 2 : H / 2 + 10, W / 2, 68, W - 80, "title")}
      </>
    );
  }

  return (
    <main>
      {msg === "Preparando as imagens…" && <Loading messages={["Montando os slides…", "Preparando as imagens…", "Quase lá…"]} />}
      {msg === "Enviando para o TikTok…" && <Loading messages={["Montando os slides…", "Enviando para o TikTok…", "Esperando o TikTok processar as fotos…"]} />}
      <Link href="/app" className="small">← Meus carrosséis</Link>
      <h1>{product.title}</h1>
      {product.link && <p><a href={product.link} target="_blank" rel="noopener noreferrer">Abrir produto no TikTok Shop ↗</a></p>}
      <p className="muted">Toque num texto para editar. Toque numa foto para trocar. Use ＋ para duplicar um slide e 🗑 para excluir.</p>
      <div className="bar">
        <button className="btn primary" onClick={download} disabled={pending}>Baixar para as Fotos</button>
        <button className="btn" onClick={sendTikTok} disabled={pending}>Enviar para o TikTok</button>
        <span className="muted" role="status">{todo.length ? `Gerando fotos: falta${todo.length > 1 ? "m" : ""} ${todo.length}. Pode sair, elas continuam sozinhas.` : pending ? "Gerando imagens…" : ""}</span>
      </div>

      {layout !== "notas" && <div className="styles" role="radiogroup" aria-label="Estilo do carrossel">
        {(Object.entries(STYLES) as [StyleId, string][]).map(([sid, name]) => (
          <button key={sid} role="radio" aria-checked={row.style === sid} className={`chip${row.style === sid ? " on" : ""}`} onClick={() => setStyle(sid)}>{name}</button>
        ))}
      </div>}

      {hooksBusy && <Loading messages={["Pensando em ganchos…", "Testando qual dá mais curiosidade…", "Quase lá…"]} />}
      <div className="hooks">
          <span className="small muted">{spec.cover.alt_hooks?.length ? "Outros ganchos para a capa:" : "Gancho da capa:"}</span>
          {(spec.cover.alt_hooks ?? []).map((h, i) => (
            <button key={h} className="chip" onClick={() => edit((x) => {
              // troca: o gancho atual entra na lista no lugar do escolhido
              x.cover.alt_hooks![i] = x.cover.hook;
              x.cover.hook = h;
            })}>{h}</button>
          ))}
          <button className="chip gen" disabled={hooksBusy} onClick={async () => {
            setHooksBusy(true);
            const r = await fetch(`/api/carousels/${id}/hooks`, { method: "POST" });
            const data = await r.json();
            if (r.ok) setRow((x) => x && { ...x, spec: data.spec }); else toast(data.error ?? "Não consegui gerar ganchos agora.", "error");
            setHooksBusy(false);
          }}>✨ Gerar outros ganchos</button>
      </div>

      <div className="strip">
        {/* capa + slides do Sonnet; o último é sempre o fechamento */}
        {[null, ...spec.slides].map((s, i) => (
          <div className="frame" key={i}>
            <span className="num">{i + 1}</span>
            {/* capa e fechamento ficam fixos; enquanto gera foto não mexe na ordem (a foto cairia no slide errado) */}
            {i > 0 && i < last && <div className="slide-ops">
              <button disabled={pending || spec.slides.length >= MAX_SLIDES} onClick={() => slideOp(i - 1, true)} aria-label={`Duplicar slide ${i + 1}`} title="Duplicar slide">＋</button>
              <button disabled={pending} onClick={() => slideOp(i - 1, false)} aria-label={`Excluir slide ${i + 1}`} title="Excluir slide">🗑</button>
            </div>}
            <div className={`slide ${layout === "notas" ? "t-notas" : `t-${row.style}`} l-${layout}`} ref={(el) => { slides.current[i] = el; }}>
              {body(s, i)}
            </div>
          </div>
        ))}
      </div>

      {sel && <ImagePanel key={sel} spec={spec} k={sel} busy={working(sel)} onGenerate={() => image(sel)} onUpload={(f) => image(sel, f)} onOriginal={() => image(sel, "original")} onClose={() => setSel(null)} />}

      <div className="panel">
        <CaptionBox spec={spec} onCopied={() => toast("Legenda e hashtags copiadas")}
          onSave={(caption, hashtags) => edit((s) => { s.caption = caption; s.hashtags = hashtags; })} />
      </div>
    </main>
  );
}

// limites do Instagram (2.200 caracteres, 5 hashtags); o TikTok aceita mais, então o menor vale para os dois
const MAX_CHARS = 2200, MAX_TAGS = 5;

function CaptionBox({ spec, onSave, onCopied }: {
  spec: Spec; onSave: (caption: string, hashtags: string[]) => void; onCopied: () => void;
}) {
  const [cap, setCap] = useState(spec.caption);
  const [tags, setTags] = useState(spec.hashtags.join(" "));
  const list = tags.split(/\s+/).filter(Boolean);
  const text = `${cap.trim()}\n\n${list.join(" ")}`;
  const over = text.length > MAX_CHARS || list.length > MAX_TAGS;
  const save = () => onSave(cap.trim(), list);
  return (
    <>
      <label htmlFor="cap" className="muted">Legenda e hashtags</label>
      <div style={{ display: "flex", gap: 8, alignItems: "flex-start" }}>
        <div style={{ flex: 1, display: "grid", gap: 8 }}>
          <textarea id="cap" className="field" rows={3} value={cap} onChange={(e) => setCap(e.target.value)} onBlur={save} />
          <input id="tags" aria-label="Hashtags" className="field" value={tags} onChange={(e) => setTags(e.target.value)} onBlur={save} />
        </div>
        <button className="btn primary" disabled={over} style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
          onClick={() => navigator.clipboard.writeText(text).then(onCopied)}>
          <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="9" y="9" width="13" height="13" rx="2" /><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
          </svg>
          Copiar
        </button>
      </div>
      <span className={over ? "error" : "muted"} aria-live="polite" style={{ fontSize: 14 }}>
        {text.length}/{MAX_CHARS} caracteres · {list.length}/{MAX_TAGS} hashtags{over ? " (acima do limite do Instagram)" : ""}
      </span>
    </>
  );
}

function kindOf(spec: Spec, key: string) {
  if (key === "cover") return "cover";
  const [, si, qi] = key.match(/^s(\d+)q(\d+)$/)!.map(Number);
  return spec.slides[si].quads[qi].kind;
}

function ImagePanel({ spec, k, busy, onGenerate, onUpload, onOriginal, onClose }: {
  spec: Spec; k: string; busy: boolean; onGenerate: () => void; onUpload: (f: File) => void; onOriginal: () => void; onClose: () => void;
}) {
  const product = kindOf(spec, k) === "product";
  return (
    <div className="panel">
      <span className="muted">{product
        ? "Foto do produto numa cena criada a partir da foto oficial. Confira se o produto ficou igual ao real."
        : "Gere outra versão desta foto ou envie a sua."}</span>
      <div className="bar" style={{ margin: 0 }}>
        <button className="btn primary" disabled={busy} onClick={onGenerate}>{busy ? "Gerando…" : product ? "Gerar outra cena" : "Gerar outra"}</button>
        {product && <button className="btn" disabled={busy} onClick={onOriginal}>Usar foto original</button>}
        <label className="btn">
          Enviar minha foto
          <input type="file" accept="image/*" hidden onChange={(e) => e.target.files?.[0] && onUpload(e.target.files[0])} />
        </label>
        <button className="btn" onClick={onClose}>Fechar</button>
      </div>
    </div>
  );
}
