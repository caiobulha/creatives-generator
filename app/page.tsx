import Link from "next/link";
import Faq from "@/components/Faq";
import Pricing from "@/components/Pricing";
import { getUser } from "@/lib/auth";

const DEMO = ["fita_1", "fita_2", "feminino_2", "caderno_2", "bold_3", "minimal_2", "revista_2", "light_3", "serum_1", "feminino_4"];

export default async function Home() {
  const user = await getUser();
  const cta = user ? "/app" : "/entrar";
  return (
    <main className="landing">
      <section className="hero">
        <p className="eyebrow">Para afiliados do TikTok Shop</p>
        <h1>Carrosséis para vender no TikTok Shop, prontos em minutos</h1>
        <p className="lead">Cole o link do produto. A IA escreve as dicas, cria as fotos e entrega os slides prontos para postar, com legenda e hashtags.</p>
        <div className="cta">
          <Link href={cta} className="btn primary lg">Criar meu primeiro carrossel grátis</Link>
          <span className="muted small">3 carrosséis grátis · sem cartão</span>
        </div>
      </section>

      <div className="showcase" aria-label="Exemplos de slides gerados">
        {DEMO.map((d) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={d} src={`/demo/${d}.jpg`} alt="" width={270} height={360} loading="lazy" />
        ))}
      </div>

      <p className="center small"><a href="/exemplos">Ver carrosséis completos de exemplo →</a></p>

      <section>
        <h2>Como funciona</h2>
        <ol className="steps">
          <li><strong>Cole o link</strong><span>Do produto que você já divulga no TikTok Shop.</span></li>
          <li><strong>Escolha o formato</strong><span>Mosaico 2x2, Lista numerada, Evite x Prefira ou Notas do celular. A IA escreve o carrossel e o produto entra como uma das dicas.</span></li>
          <li><strong>Edite e baixe</strong><span>Mude qualquer texto ou foto e salve os slides direto na galeria.</span></li>
        </ol>
      </section>

      <section>
        <h2>Por que funciona</h2>
        <div className="features">
          <div><strong>Parece dica, não anúncio</strong><span>Lista de dicas prende a atenção, e o produto aparece como mais um conselho, de forma natural.</span></div>
          <div><strong>Gancho que faz passar o slide</strong><span>Toda capa abre com uma frase que faz a pessoa se reconhecer.</span></div>
          <div><strong>Sem fotos de banco repetidas</strong><span>Cada foto é criada para o seu carrossel, com cara de foto de celular.</span></div>
          <div><strong>7 estilos, cara de feito à mão</strong><span>Clássico, Minimalista P&amp;B, Light, Feminino, Caderno, Revista e Bold. A IA escolhe pelo nicho e você troca com um toque.</span></div>
          <div><strong>Pronto para postar</strong><span>Legenda com chamada para o carrinho laranja e hashtags dentro do limite do TikTok e do Instagram.</span></div>
        </div>
        <p className="compare"><span>Na mão: buscar fotos, escrever, alinhar textos no Canva</span><span>Aqui: <strong>poucos minutos</strong>, do link ao slide</span></p>
      </section>

      <section id="precos">
        <h2>Preços</h2>
        <Pricing current={user?.plan} loggedIn={!!user} />
        <p className="muted small center">Cancele quando quiser. Se não gostar, devolvemos o valor em até 7 dias.</p>
      </section>

      <Faq />

      <section className="final">
        <h2>Teste agora com um produto seu</h2>
        <Link href={cta} className="btn primary lg">Criar carrossel grátis</Link>
      </section>
    </main>
  );
}
