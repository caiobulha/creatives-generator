"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";

function Login() {
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get("next")?.startsWith("/") ? params.get("next")! : "/app"; // só caminhos internos
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [step, setStep] = useState<"email" | "code">("email");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function post(path: string, body: object) {
    setBusy(true);
    setError("");
    const r = await fetch(path, { method: "POST", body: JSON.stringify(body) });
    const data = await r.json();
    setBusy(false);
    if (!r.ok) setError(data.error);
    return r.ok;
  }

  return (
    <main className="narrow">
      <h1>{step === "email" ? "Entre ou crie sua conta" : "Confira seu e-mail"}</h1>
      <p className="muted">
        {step === "email" ? "Sem senha: mandamos um código para o seu e-mail. Conta nova ganha 3 carrosséis grátis." : (
          <>Digite o código de 6 dígitos que enviamos para <strong>{email}</strong> ·{" "}
            <button type="button" className="link quiet" onClick={() => { setStep("email"); setCode(""); setError(""); }}>trocar e-mail</button></>
        )}
      </p>
      {step === "email" ? (
        <form className="stack" onSubmit={async (e) => { e.preventDefault(); if (await post("/api/auth/code", { email })) setStep("code"); }}>
          <label htmlFor="email">E-mail</label>
          <input id="email" className="field" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          <button className="btn primary" disabled={busy}>{busy ? "Enviando…" : "Receber código"}</button>
        </form>
      ) : (
        <form className="stack" onSubmit={async (e) => { e.preventDefault(); if (await post("/api/auth/verify", { email, code })) { router.push(next); router.refresh(); } }}>
          <label htmlFor="code">Código</label>
          <input id="code" className="field code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} pattern="\d{6}"
            value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} required autoFocus />
          <button className="btn primary" disabled={busy || code.length !== 6}>{busy ? "Entrando…" : "Entrar"}</button>
        </form>
      )}
      {error && <p className="error" role="alert">{error}</p>}
    </main>
  );
}

export default function Page() {
  return <Suspense><Login /></Suspense>;
}
