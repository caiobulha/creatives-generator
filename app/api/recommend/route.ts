import { getUser } from "@/lib/auth";
import { readProduct, recommend } from "@/lib/server";

// passo 1 da criação: lê o produto do link e recomenda formato e estilo (o usuário escolhe no passo 2)
export async function POST(req: Request) {
  if (!(await getUser())) return Response.json({ error: "Entre na sua conta" }, { status: 401 });
  try {
    const product = await readProduct(String((await req.json()).link ?? ""));
    return Response.json({ product, ...(await recommend(product)) });
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 400 });
  }
}
