import Link from "next/link";
import { getUser } from "@/lib/auth";

export default async function Header() {
  const user = await getUser();
  const links = [
    { href: "/exemplos", label: "Exemplos" },
    { href: "/precos", label: "Preços" },
    ...(user
      ? [...(user.admin ? [{ href: "/admin", label: "Admin" }] : []), { href: "/conta", label: "Conta" }]
      : [{ href: "/entrar", label: "Entrar" }]),
  ];
  const cta = user ? { href: "/app", label: "Meus carrosséis" } : { href: "/entrar", label: "Testar grátis" };

  return (
    <header className="top">
      <Link href={user ? "/app" : "/"} className="logo">
        <span className="dot" aria-hidden="true" />Carrinho Laranja
      </Link>
      <nav className="nav" aria-label="Principal">
        {links.map((l) => <Link key={l.href} href={l.href} className="navlink">{l.label}</Link>)}
        <Link href={cta.href} className="btn primary sm">{cta.label}</Link>
        {/* celular: os links vão para um menu; o botão laranja fica sempre visível */}
        <details className="menu">
          <summary aria-label="Abrir menu"><span aria-hidden="true">☰</span></summary>
          <div className="menu-panel">
            {links.map((l) => <Link key={l.href} href={l.href}>{l.label}</Link>)}
          </div>
        </details>
      </nav>
    </header>
  );
}
