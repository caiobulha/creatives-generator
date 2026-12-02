const QA = [
  ["Preciso de cartão para testar?", "Não. Conta nova ganha 3 carrosséis grátis, só com o e-mail."],
  ["Como funciona?", "Você cola o link de compartilhamento do produto do TikTok Shop. A IA lê o produto, escreve um carrossel de dicas onde o produto aparece como uma delas, cria as fotos e monta os 6 slides. Você edita o que quiser e baixa as imagens direto para a galeria."],
  ["Posso editar o carrossel?", "Sim. Toque em qualquer texto para mudar, gere outra versão de qualquer foto ou envie a sua própria."],
  ["As imagens têm direitos autorais?", "As fotos são criadas por IA para cada carrossel, então você pode postar. O quadrante do produto usa a foto oficial do próprio TikTok Shop."],
  ["Preciso marcar como conteúdo de IA?", "Sim. Ao postar, ative o rótulo de conteúdo gerado por IA e o de conteúdo comercial no TikTok. Isso protege sua conta."],
  ["Posso cancelar?", "Quando quiser, sem multa. E se não gostar, devolvemos o valor em até 7 dias."],
  ["Funciona no Instagram?", "Sim. Os slides saem em 3:4 (1080x1440) e a legenda respeita os limites do Instagram e do TikTok."],
];

export default function Faq() {
  return (
    <section className="faq" aria-labelledby="faq">
      <h2 id="faq">Perguntas frequentes</h2>
      {QA.map(([q, a]) => (
        <details key={q}>
          <summary>{q}</summary>
          <p>{a}</p>
        </details>
      ))}
    </section>
  );
}
