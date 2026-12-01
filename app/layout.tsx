import type { Metadata } from "next";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const ui = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-ui" });
// fonte dos slides (a mesma do protótipo)
const slide = Inter({ subsets: ["latin"], weight: "700", variable: "--font-slide" });

export const metadata: Metadata = {
  title: "Carrinho Laranja",
  description: "Carrosséis para afiliados do TikTok Shop",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={`${ui.variable} ${slide.variable}`}>
      <body>{children}</body>
    </html>
  );
}
