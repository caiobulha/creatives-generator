import Link from "next/link";
import { getUser } from "@/lib/auth";
import { LAYOUTS, type LayoutId } from "@/lib/layouts";

export const metadata = { title: "Exemplos · Carrinho Laranja", description: "Carrosséis reais gerados em cada formato: Mosaico, Lista, Evite x Prefira e Notas." };

// carrosséis de exemplo em public/examples/<layout>/slide_N.jpg
const EXAMPLES: { layout: LayoutId; slides: number; product: string; style: string; caption: string }[] = [
  { layout: "mosaico", slides: 6, product: "Fita bucal para dormir", style: "Nativo TikTok", caption: "Salva essa lista pra hoje à noite. A fita bucal tá no carrinho laranja" },
  { layout: "lista", slides: 8, product: "Mini processador elétrico", style: "Light", caption: "Salva pra organizar a cozinha no fim de semana. O processador tá no carrinho laranja" },
  { layout: "versus", slides: 6, product: "Fita bucal para dormir", style: "Bold", caption: "Salva e troca um hábito por noite. A fita tá no carrinho laranja" },
  { layout: "notas", slides: 5, product: "Sérum de vitamina C", style: "Notas", caption: "Salva pra montar sua rotina. O sérum tá no carrinho laranja" },
];

export default async function Exemplos() {
  const user = await getUser();
  return (
    <main>
      <h1>Exemplos</h1>
      <p className="muted">Carrosséis completos em cada formato, como saem para baixar. Use como base: o estilo visual de cada um você troca no editor.</p>
      {EXAMPLES.map((e) => (
        <section key={e.layout} className="example">
          <h2>{LAYOUTS[e.layout].name}</h2>
          <p className="muted small">{LAYOUTS[e.layout].desc} · Produto: {e.product} · Estilo: {e.style}</p>
          <div className="showcase">
            {Array.from({ length: e.slides }, (_, i) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={i} src={`/examples/${e.layout}/slide_${i + 1}.jpg`} alt={`Slide ${i + 1}`} width={210} height={280} loading="lazy" />
            ))}
          </div>
          <p className="small"><strong>Legenda:</strong> {e.caption}</p>
        </section>
      ))}
      <div className="final">
        <h2>Faça um desses com o seu produto</h2>
        <Link href={user ? "/app" : "/entrar"} className="btn primary lg">Criar carrossel</Link>
      </div>
    </main>
  );
}
