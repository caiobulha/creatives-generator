// Custo real medido: ~R$ 1,20 por carrossel (Sonnet + ~17 imagens). Cotas pensadas para manter margem mesmo com uso cheio.
export const PLANS = {
  free: { name: "Teste grátis", price: 0, quota: 3, monthly: false, perks: ["3 carrosséis para testar", "Editor completo", "Sem cartão"] },
  iniciante: { name: "Iniciante", price: 29, quota: 15, monthly: true, perks: ["15 carrosséis por mês", "Editor completo", "Legenda e hashtags prontas"] },
  criador: { name: "Criador", price: 49, quota: 35, monthly: true, perks: ["35 carrosséis por mês", "Tudo do Iniciante", "Ideal para postar 1 por dia"] },
  escala: { name: "Escala", price: 97, quota: 80, monthly: true, perks: ["80 carrosséis por mês", "Tudo do Criador", "Para quem tem mais de uma conta"] },
} as const;

export type PlanId = keyof typeof PLANS;
export const isPlan = (p: unknown): p is PlanId => typeof p === "string" && p in PLANS;
