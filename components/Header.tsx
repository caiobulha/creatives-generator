import Link from "next/link";
import { getUser } from "@/lib/auth";
import Menu from "./Menu";
import NavLink from "./NavLink";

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
        {links.map((l) => <NavLink key={l.href} href={l.href} className="navlink">{l.label}</NavLink>)}
        <NavLink href={cta.href} className="btn primary sm">{cta.label}</NavLink>
        {/* celular: os links vão para um menu; o botão laranja fica sempre visível */}
        <Menu links={links} />
      </nav>
    </header>
  );
}
