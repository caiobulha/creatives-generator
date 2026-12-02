"use client";
import { useState } from "react";
import type { PlanId } from "@/lib/plans";

// shortcut: sem gateway de pagamento ainda; registra o pedido e a liberação é manual (Pix). Trocar por checkout quando houver.
export default function SubscribeButton({ plan, primary }: { plan: PlanId; primary?: boolean }) {
  const [state, setState] = useState<"idle" | "busy" | "done" | "error">("idle");
  if (state === "done") return <p className="ok small" role="status">Pedido recebido! Vamos te mandar o pagamento por e-mail.</p>;
  return (
    <button className={`btn${primary ? " primary" : ""}`} disabled={state === "busy"}
      onClick={async () => {
        setState("busy");
        const r = await fetch("/api/plan", { method: "POST", body: JSON.stringify({ plan }) });
        setState(r.ok ? "done" : "error");
      }}>
      {state === "error" ? "Tente de novo" : "Assinar"}
    </button>
  );
}
