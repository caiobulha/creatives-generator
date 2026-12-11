// Estilos visuais do carrossel: só CSS (app/globals.css, classes .t-*), trocam na hora sem gastar IA
export const STYLES = {
  viral: "Viral", // cópia milimétrica dos carrosséis virais do usuário (sono e cabelo, @maxxed.supply.co)
  tiktok: "Nativo TikTok", // tamanhos e contorno dos carrosséis manuais do usuário (@maxxed.supply.co), com a fonte do Clássico (Inter Bold)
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

// miniatura de cada estilo (um slide de Mosaico real) para a escolha na criação
export const STYLE_PREVIEW: Record<StyleId, string> = {
  viral: "/demo/viral_2.jpg",
  tiktok: "/examples/mosaico/slide_2.jpg",
  classico: "/demo/fita_2.jpg",
  minimal: "/demo/minimal_2.jpg",
  light: "/demo/light_3.jpg",
  feminino: "/demo/feminino_2.jpg",
  caderno: "/demo/caderno_2.jpg",
  revista: "/demo/revista_2.jpg",
  bold: "/demo/bold_3.jpg",
};
