"use client";
import { useEffect, useState } from "react";

type Toast = { id: number; text: string; kind: "ok" | "error"; link?: { href: string; label: string } };

/** Aviso chamativo no topo da tela, de qualquer lugar do app: toast("Enviado!") ou toast("Falhou", "error"). */
export function toast(text: string, kind: Toast["kind"] = "ok", link?: Toast["link"]) {
  window.dispatchEvent(new CustomEvent("toast", { detail: { text, kind, link } }));
}

// avisos que chegam por redirect do servidor (?tiktok=...), ex.: volta do login do TikTok
const FROM_URL: Record<string, [string, Toast["kind"]]> = {
  conectado: ["TikTok conectado! Agora é só tocar em Enviar para o TikTok.", "ok"],
  cancelado: ["Conexão com o TikTok cancelada.", "error"],
  erro: ["Não consegui conectar o TikTok. Tente de novo.", "error"],
  desconectado: ["TikTok desconectado.", "ok"],
};

export default function Toaster() {
  const [list, setList] = useState<Toast[]>([]);
  const close = (id: number) => setList((l) => l.filter((t) => t.id !== id));

  useEffect(() => {
    const add = (t: Omit<Toast, "id">) => {
      const id = Date.now() + Math.random();
      setList((l) => [...l.slice(-2), { ...t, id }]);
      setTimeout(() => close(id), t.kind === "error" ? 20000 : 12000); // tempo de ler com calma; erro fica mais; o × fecha antes
    };
    const on = (e: Event) => add((e as CustomEvent).detail);
    window.addEventListener("toast", on);
    const url = new URL(location.href), t = FROM_URL[url.searchParams.get("tiktok") ?? ""];
    if (t) {
      add({ text: t[0], kind: t[1] });
      url.searchParams.delete("tiktok");
      history.replaceState(null, "", url); // não repete o aviso ao recarregar
    }
    return () => window.removeEventListener("toast", on);
  }, []);

  return (
    <div className="toasts">
      {list.map((t) => (
        <div key={t.id} className={`toast ${t.kind}`} role={t.kind === "error" ? "alert" : "status"}>
          <span className="toast-icon" aria-hidden="true">{t.kind === "error" ? "!" : "✓"}</span>
          <span className="toast-text">{t.text}{t.link && <> <a href={t.link.href}>{t.link.label}</a></>}</span>
          <button className="toast-close" onClick={() => close(t.id)} aria-label="Fechar aviso">×</button>
        </div>
      ))}
    </div>
  );
}
