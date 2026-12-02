"use client";
import Link from "next/link";
import { useState } from "react";
import { PLANS } from "@/lib/plans";

const brl = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });

/** Simulação de comissão com os números do próprio afiliado: o argumento de venda é a conta dele, não uma promessa nossa. */
export default function Calculator({ cta }: { cta: string }) {
  const [price, setPrice] = useState(40);
  const [rate, setRate] = useState(12);
  const [sales, setSales] = useState(1);
  const [posts, setPosts] = useState(30);

  const monthly = price * (rate / 100) * sales * posts;
  // plano mais barato que cobre a quantidade de carrosséis
  const plan = Object.values(PLANS).filter((p) => p.monthly && p.quota >= posts).sort((a, b) => a.price - b.price)[0] ?? PLANS.escala;
  const net = monthly - plan.price;

  const field = (id: string, label: string, value: number, set: (n: number) => void, min: number, max: number, step: number, show: string) => (
    <label htmlFor={id} className="calc-field">
      <span>{label} <strong>{show}</strong></span>
      <input id={id} type="range" min={min} max={max} step={step} value={value} onChange={(e) => set(+e.target.value)} />
    </label>
  );

  return (
    <div className="calc">
      <div className="calc-inputs">
        {field("c-price", "Preço do produto", price, setPrice, 10, 300, 5, brl(price))}
        {field("c-rate", "Sua comissão", rate, setRate, 5, 30, 1, `${rate}%`)}
        {field("c-posts", "Carrosséis por mês", posts, setPosts, 4, 80, 1, String(posts))}
        {field("c-sales", "Vendas por carrossel", sales, setSales, 0.2, 5, 0.1, sales.toLocaleString("pt-BR", { maximumFractionDigits: 1 }))}
      </div>
      <div className="calc-result" aria-live="polite">
        <span className="small">Comissão estimada por mês</span>
        <strong className="big">{brl(monthly)}</strong>
        <span className="small">Plano {plan.name}: {brl(plan.price)}/mês</span>
        <span className={net >= 0 ? "pos" : "neg"}>{net >= 0 ? `Sobra ${brl(net)} no seu bolso` : `Faltam ${brl(-net)} para pagar o plano`}</span>
        <Link href={cta} className="btn primary">Testar grátis agora</Link>
        <span className="tiny">Simulação com os seus números. O resultado real depende do produto e do alcance de cada post.</span>
      </div>
    </div>
  );
}
