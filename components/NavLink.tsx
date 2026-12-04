"use client";
import Link, { useLinkStatus } from "next/link";
import Loading from "./Loading";

// link do cabeçalho que mostra a tela de espera enquanto a página nova não chega
export default function NavLink(props: React.ComponentProps<typeof Link>) {
  return <Link {...props}>{props.children}<Pending /></Link>;
}

function Pending() {
  const { pending } = useLinkStatus();
  return pending ? <Loading messages={["Carregando…"]} /> : null;
}
