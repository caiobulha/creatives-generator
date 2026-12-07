export const metadata = { title: "Termos de uso · Carrinho Laranja" };

const CONTATO = "privacidade@usestatura.com";

export default function Termos() {
  return (
    <main className="legal">
      <h1>Termos de uso</h1>
      <p className="muted">Atualizados em 7 de dezembro de 2026</p>
      <p>Ao usar o Carrinho Laranja (carrinho.usestatura.com) você concorda com estes termos.</p>

      <h2>O serviço</h2>
      <p>O Carrinho Laranja cria carrosséis de dicas para afiliados do TikTok Shop: você cola o link de um produto, a IA escreve os textos e cria as imagens, e você edita, baixa ou envia o carrossel para os rascunhos do seu TikTok.</p>

      <h2>Sua responsabilidade</h2>
      <ul>
        <li>Revisar textos e imagens antes de publicar. A IA pode errar, e o que vai ao ar é decisão sua.</li>
        <li>Seguir as regras do TikTok e do TikTok Shop, incluindo marcar o conteúdo como gerado por IA e como conteúdo comercial.</li>
        <li>Enviar só fotos que você tem direito de usar e não usar o app para conteúdo enganoso, ilegal ou que viole direitos de terceiros.</li>
        <li>Manter seguro o acesso ao seu e-mail, que é a sua forma de entrar.</li>
      </ul>

      <h2>Conteúdo</h2>
      <p>Os carrosséis que você cria são seus para usar e publicar. As fotos do produto vêm da página do próprio TikTok Shop. Guardamos os carrosséis para você poder voltar e editar.</p>

      <h2>Integração com o TikTok</h2>
      <p>Se você conectar sua conta do TikTok, o app só envia para os seus rascunhos os carrosséis que você mandar. Nada é publicado automaticamente. Você pode desconectar quando quiser.</p>

      <h2>Planos e pagamento</h2>
      <p>Contas novas têm 3 carrosséis grátis. Os planos pagos têm um limite de carrosséis por mês, podem ser cancelados quando você quiser e, se você não gostar, devolvemos o valor em até 7 dias após a compra.</p>

      <h2>Limites</h2>
      <p>O serviço é oferecido como está. Não garantimos vendas, alcance ou aprovação de conteúdo pelo TikTok. Podemos suspender contas que violem estes termos.</p>

      <h2>Mudanças e contato</h2>
      <p>Podemos atualizar estes termos e avisaremos no app quando houver mudança importante. Dúvidas: <a href={`mailto:${CONTATO}`}>{CONTATO}</a>.</p>
    </main>
  );
}
