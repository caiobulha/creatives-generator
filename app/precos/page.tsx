import Faq from "@/components/Faq";
import Pricing from "@/components/Pricing";
import { getUser } from "@/lib/auth";

export const metadata = { title: "Preços · Carrinho Laranja", description: "Planos a partir de R$ 29/mês. Comece com 3 carrosséis grátis, sem cartão." };

export default async function Precos() {
  const user = await getUser();
  return (
    <main>
      <div className="center">
        <h1>Criativos <span className="hl">QUE VENDEM</span>, por menos de R$ 2 cada</h1>
        <p className="muted">Comece com <strong>3 carrosséis grátis</strong>, sem cartão. Depois escolha quantos você quer por mês.</p>
      </div>
      <Pricing current={user?.plan} loggedIn={!!user} />
      <p className="muted small center">Cancele quando quiser. Se não gostar, devolvemos o valor em até 7 dias. Pagamento por Pix.</p>
      <Faq />
    </main>
  );
}
