import type { Metadata } from "next";
import { Anton, Caveat, DM_Serif_Display, Inter, Playfair_Display, Plus_Jakarta_Sans, TikTok_Sans } from "next/font/google";
import Header from "@/components/Header";
import Toaster from "@/components/Toaster";
import "./globals.css";

const ui = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-ui" });
// fonte dos slides (a mesma do protótipo)
const slide = Inter({ subsets: ["latin"], weight: "700", variable: "--font-slide" });
// estilo Viral: TikTok Sans, a fonte do texto do próprio app do TikTok (livre, no Google Fonts); opsz automático = tamanho "display", letras juntinhas como no app
const tiktok = TikTok_Sans({ subsets: ["latin"], axes: ["opsz"], variable: "--font-tiktok", adjustFontFallback: false });
// estilo Feminino: título serifado itálico e dicas em letra de mão
const serif = Playfair_Display({ subsets: ["latin"], weight: "700", style: "italic", variable: "--font-serif" });
const hand = Caveat({ subsets: ["latin"], weight: "700", variable: "--font-hand" });
// estilos Revista (serifa editorial) e Bold (condensada)
const editorial = DM_Serif_Display({ subsets: ["latin"], weight: "400", variable: "--font-editorial" });
const condensed = Anton({ subsets: ["latin"], weight: "400", variable: "--font-condensed" });

export const metadata: Metadata = {
  title: "Carrinho Laranja · Criativos que vendem no TikTok Shop",
  description: "Cole o link do produto do TikTok Shop e receba um carrossel pronto para postar, com legenda e hashtags. 3 grátis.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={`${ui.variable} ${slide.variable} ${tiktok.variable} ${serif.variable} ${hand.variable} ${editorial.variable} ${condensed.variable}`}>
      <body>
        <Header />
        <Toaster />
        {children}
        <footer className="foot"><a href="/termos">Termos de uso</a> · <a href="/privacidade">Privacidade</a></footer>
      </body>
    </html>
  );
}
