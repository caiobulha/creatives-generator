// Estilos visuais do carrossel: só CSS (app/globals.css, classes .t-*), trocam na hora sem gastar IA
export const STYLES = {
  tiktok: "Nativo TikTok", // igual aos carrosséis manuais do usuário (@maxxed.supply.co): fonte e contorno do texto do próprio TikTok
  classico: "Clássico",
  minimal: "Minimalista P&B",
  light: "Light",
  feminino: "Feminino",
  caderno: "Caderno",
  revista: "Revista",
  bold: "Bold",
} as const;

export type StyleId = keyof typeof STYLES;
export const isStyle = (s: unknown): s is StyleId => typeof s === "string" && s in STYLES;
