import Link from "next/link";
import { getUser } from "@/lib/auth";

export default async function Header() {
  const user = await getUser();
  return (
    <header className="top">
      <Link href={user ? "/app" : "/"} className="logo">
        <span className="dot" aria-hidden="true" />Carrinho Laranja
      </Link>
      <nav>
        <Link href="/exemplos">Exemplos</Link>
        <Link href="/precos">Preços</Link>
        {user ? (
          <>
            {user.admin && <Link href="/admin">Admin</Link>}
            <Link href="/conta">Conta</Link>
            <Link href="/app" className="btn primary sm">Meus carrosséis</Link>
          </>
        ) : (
          <>
            <Link href="/entrar">Entrar</Link>
            <Link href="/entrar" className="btn primary sm">Testar grátis</Link>
          </>
        )}
      </nav>
    </header>
  );
}
