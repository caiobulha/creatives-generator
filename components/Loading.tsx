"use client";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

/** Tela de espera: escurece e bloqueia o site, carrinho laranja correndo e frases que trocam a cada 3,5 s. */
export default function Loading({ messages }: { messages: string[] }) {
  const [i, setI] = useState(0);

  useEffect(() => {
    const t = setInterval(() => setI((n) => Math.min(n + 1, messages.length - 1)), 3500);
    // bloqueia clique, teclado e leitor de tela no resto da página enquanto carrega
    const rest = [...document.querySelectorAll("body > *:not(.loading-overlay)")];
    rest.forEach((el) => el.setAttribute("inert", ""));
    document.body.style.overflow = "hidden";
    return () => {
      clearInterval(t);
      rest.forEach((el) => el.removeAttribute("inert"));
      document.body.style.overflow = "";
    };
  }, [messages.length]);

  return createPortal(
    <div className="loading-overlay" role="alertdialog" aria-modal="true" aria-busy="true" aria-label="Carregando">
      <div className="loading-card">
        <svg className="runner" viewBox="0 0 160 110" aria-hidden="true">
          <g className="speed"><path d="M4 40h22M0 56h18M8 72h20" /></g>
          <g className="cart">
            {/* corpo do carrinho */}
            <path d="M34 22h10l8 44h56l10-34H50" fill="none" stroke="#1a1d24" strokeWidth="6" strokeLinejoin="round" strokeLinecap="round" />
            <path d="M52 32h66l-9 30H58z" fill="#ff5a1f" />
            <circle cx="78" cy="44" r="4" fill="#fff" /><circle cx="96" cy="44" r="4" fill="#fff" />
            <circle cx="79" cy="45" r="2" fill="#1a1d24" /><circle cx="97" cy="45" r="2" fill="#1a1d24" />
            <path d="M82 54q5 4 10 0" stroke="#fff" strokeWidth="2.5" fill="none" strokeLinecap="round" />
            {/* perninhas */}
            <g className="leg a"><path d="M62 66l-6 18 10 2" /></g>
            <g className="leg b"><path d="M100 66l6 18 10 2" /></g>
          </g>
          <path className="ground" d="M0 100h160" />
        </svg>
        <p key={i} className="loading-msg" role="status">{messages[i]}</p>
        <div className="loading-bar"><span /></div>
      </div>
    </div>,
    document.body,
  );
}
