// Layouts = esqueleto do carrossel (o que o Sonnet escreve e como o editor monta). Estilos (lib/styles.ts) são só o visual.
export const LAYOUTS = {
  mosaico: {
    name: "Mosaico 2x2",
    desc: "4 fotos por slide com dicas curtas. O formato que mais viraliza.",
    rules: `- Depois da capa, 5 slides. Slides 1 a 4: grade 2x2, ou seja, 4 quadrantes, cada um com uma dica curta escrita sobre a foto e um título atravessando o meio do slide.
- Slide 1: o PROBLEMA. Título de problema (ex.: "Sinais de sono ruim"); 4 sinais que o público reconhece em si mesmo.
- Slides 2, 3 e 4: SOLUÇÕES, uma categoria por slide (ex.: ambiente, rotina, alimentação). 4 dicas por slide.
- O produto aparece EXATAMENTE UMA VEZ entre as dicas (fora a foto do fechamento), como uma das dicas de um slide de solução (kind "product"), no slide onde faz mais sentido.
- Slide 5: fechamento, 1 único quadrante (foto inteira), título que manda tocar no carrinho do post NOMEANDO o produto pelo nome genérico, até 7 palavras (ex.: "A fita bucal tá no carrinho 🛒", "Toca no carrinho e leva a fita 🛒"); nunca uma frase vaga que não diga qual é o produto.
- Dica ("tip"): 2 a 5 palavras, minúsculas, sem ponto final. As 4 dicas de um slide formam um conjunto coerente.`,
  },
  lista: {
    name: "Lista numerada",
    desc: "Uma foto grande por slide, com número e explicação.",
    rules: `- Depois da capa, 7 slides: 6 itens numerados (slides 1 a 6) e o fechamento (slide 7).
- Cada item tem 1 único quadrante (foto inteira). "title" é a dica, 2 a 5 palavras, começando com maiúscula. "tip" é uma frase de 6 a 14 palavras explicando o porquê, em tom de amigo, sem alegação de saúde.
- Ordene do mais fácil ao mais surpreendente. O produto é EXATAMENTE UM dos itens 3 a 5 (kind "product"), com o nome genérico no "title".
- A capa promete a lista com o número certo (ex.: "6 hábitos que te deixam com cara de cansado").
- Slide 7: fechamento, 1 quadrante (foto inteira), título que manda tocar no carrinho do post NOMEANDO o produto pelo nome genérico, até 7 palavras (ex.: "A fita bucal tá no carrinho 🛒", "Toca no carrinho e leva a fita 🛒"); nunca uma frase vaga que não diga qual é o produto, "tip" "".`,
  },
  versus: {
    name: "Evite x Prefira",
    desc: "Em cima o hábito a evitar, embaixo a troca certa.",
    rules: `- Depois da capa, 5 slides: 4 comparações (slides 1 a 4) e o fechamento (slide 5).
- Cada comparação tem "title" com o tema (até 4 palavras) e EXATAMENTE 2 quadrantes: o primeiro é o que EVITAR, o segundo é o que PREFERIR no lugar. "tip": 2 a 5 palavras, minúsculas.
- As duas fotos de uma comparação mostram a mesma situação, só que feita do jeito errado e do jeito certo.
- O produto aparece EXATAMENTE UMA VEZ entre as dicas (fora a foto do fechamento), como um "prefira" (kind "product").
- Slide 5: fechamento, 1 quadrante (foto inteira), título que manda tocar no carrinho do post NOMEANDO o produto pelo nome genérico, até 7 palavras (ex.: "A fita bucal tá no carrinho 🛒", "Toca no carrinho e leva a fita 🛒"); nunca uma frase vaga que não diga qual é o produto, "tip" "".`,
  },
  notas: {
    name: "Notas do celular",
    desc: "Parece uma nota do iPhone. Só texto, sem fotos.",
    rules: `- Imita prints do app Notas do celular: NÃO há fotos. Todos os quadrantes têm kind "text", menos o do produto (kind "product", que mostra a foto do produto colada na nota).
- A capa ("hook") é o título da nota, 3 a 8 palavras, sem primeira pessoa (ex.: "Rotina pra quem acorda cansado"). O "ai_prompt" da capa é "".
- Depois da capa, 4 slides: 3 seções da nota (slides 1 a 3) e o fechamento (slide 4).
- Cada seção tem "title" curto (até 4 palavras) e 4 a 6 quadrantes, um por item de checklist. "tip" do item: 3 a 10 palavras, começando com minúscula, como uma anotação curta (sem primeira pessoa).
- O produto é EXATAMENTE UM item (kind "product"), escrito com o nome genérico; o "ai_prompt" dele é "" (a nota usa a foto oficial).
- Slide 4: fechamento, 1 quadrante kind "text", título que manda tocar no carrinho do post NOMEANDO o produto pelo nome genérico, até 7 palavras (ex.: "A fita bucal tá no carrinho 🛒", "Toca no carrinho e leva a fita 🛒"); nunca uma frase vaga que não diga qual é o produto, "tip" "".`,
  },
} as const;

export type LayoutId = keyof typeof LAYOUTS;
export const isLayout = (l: unknown): l is LayoutId => typeof l === "string" && l in LAYOUTS;
