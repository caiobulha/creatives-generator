"use client";
import { useRef } from "react";
import NavLink from "./NavLink";

// menu do celular; fecha ao tocar num link (o cabeçalho não recarrega entre páginas, então ficaria aberto)
export default function Menu({ links }: { links: { href: string; label: string }[] }) {
  const ref = useRef<HTMLDetailsElement>(null);
  return (
    <details className="menu" ref={ref}>
      <summary aria-label="Abrir menu"><span aria-hidden="true">☰</span></summary>
      <div className="menu-panel" onClick={() => { if (ref.current) ref.current.open = false; }}>
        {links.map((l) => <NavLink key={l.href} href={l.href}>{l.label}</NavLink>)}
      </div>
    </details>
  );
}
