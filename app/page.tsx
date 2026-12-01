"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function Home() {
  const router = useRouter();
  const [link, setLink] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const r = await fetch("/api/carousels", { method: "POST", body: JSON.stringify({ link }) });
    const data = await r.json();
    if (r.ok) router.push(`/c/${data.id}`);
    else {
      setError(data.error);
      setBusy(false);
    }
  }

  return (
    <main style={{ maxWidth: 560 }}>
      <h1>Cole o link do produto</h1>
      <p className="muted">No TikTok Shop, toque em Compartilhar → Copiar link e cole aqui.</p>
      <form onSubmit={submit} style={{ display: "grid", gap: 10 }}>
        <label htmlFor="link" className="muted">Link do produto</label>
        <input id="link" className="field" value={link} onChange={(e) => setLink(e.target.value)}
          placeholder="https://vt.tiktok.com/..." inputMode="url" required />
        <button className="btn primary" disabled={busy}>{busy ? "Escrevendo o carrossel…" : "Gerar carrossel"}</button>
        {error && <p className="error" role="alert">{error}</p>}
      </form>
    </main>
  );
}
