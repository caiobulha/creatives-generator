import { getUser } from "@/lib/auth";
import { isLayout } from "@/lib/layouts";
import { ownCarousel } from "@/lib/quota";
import type { Spec } from "@/lib/schema";
import { newHooks, sql, usedHooks } from "@/lib/server";

export const maxDuration = 60;
const MAX_REGENS = 10; // o mesmo limite de trocas de imagem: cada pedido de ganchos conta 1

// "Gerar outros ganchos": 3 opções novas em alt_hooks; o gancho atual da capa não muda
export async function POST(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getUser();
  if (!user) return Response.json({ error: "Entre na sua conta" }, { status: 401 });
  const row = await ownCarousel(user, (await params).id);
  if (!row) return Response.json({ error: "não encontrado" }, { status: 404 });
  const ok = await sql`update carousels set regens = regens + 1 where id = ${row.id} and regens < ${MAX_REGENS} returning id`;
  if (!ok.length) return Response.json({ error: `Limite de ${MAX_REGENS} trocas por carrossel` }, { status: 400 });
  try {
    const spec = row.spec as Spec;
    spec.cover.alt_hooks = await newHooks(row.product, spec, isLayout(row.layout) ? row.layout : "mosaico", await usedHooks(user.id));
    await sql`update carousels set spec = ${spec} where id = ${row.id}`;
    return Response.json({ spec });
  } catch (e) {
    console.error("[hooks] falhou:", e); // aparece nos logs da Vercel com o erro da API
    await sql`update carousels set regens = greatest(regens - 1, 0) where id = ${row.id}`; // falha não gasta troca
    return Response.json({ error: "Não consegui gerar ganchos agora. Tente de novo." }, { status: 400 });
  }
}
