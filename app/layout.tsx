import type { Metadata } from "next";
import { Caveat, Inter, Playfair_Display, Plus_Jakarta_Sans } from "next/font/google";
import Header from "@/components/Header";
import "./globals.css";

const ui = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-ui" });
// fonte dos slides (a mesma do protótipo)
const slide = Inter({ subsets: ["latin"], weight: "700", variable: "--font-slide" });
// estilo Feminino: título serifado itálico e dicas em letra de mão
const serif = Playfair_Display({ subsets: ["latin"], weight: "700", style: "italic", variable: "--font-serif" });
const hand = Caveat({ subsets: ["latin"], weight: "700", variable: "--font-hand" });

export const metadata: Metadata = {
  title: "Carrinho Laranja",
  description: "Cole o link do produto do TikTok Shop e receba um carrossel pronto para postar, com legenda e hashtags. 3 grátis.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={`${ui.variable} ${slide.variable} ${serif.variable} ${hand.variable}`}>
      <body>
        <Header />
        {children}
      </body>
    </html>
  );
}
