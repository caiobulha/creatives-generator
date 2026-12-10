import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getUser } from "@/lib/auth";
import Login from "./Login";
import { safeNext } from "./next";

// já logado (aba antiga, histórico): vai direto para dentro em vez de mostrar o formulário
export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  if (await getUser()) redirect(safeNext((await searchParams).next));
  return <Suspense><Login /></Suspense>;
}
