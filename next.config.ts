import type { NextConfig } from "next";

// slides enviados ao TikTok: servidos pelo nosso domínio (o TikTok só aceita fotos de domínio verificado)
const blobHost = process.env.BLOB_STORE_ID && `${process.env.BLOB_STORE_ID.replace(/^store_/, "").toLowerCase()}.public.blob.vercel-storage.com`;

const nextConfig: NextConfig = {
  // um endereço só: cada endereço guarda o seu próprio login, e entrar por um e voltar pelo outro parecia "deslogou"
  async redirects() {
    return [{ source: "/:path*", has: [{ type: "host", value: "creatives-generator-bice.vercel.app" }], destination: "https://carrinho.usestatura.com/:path*", permanent: true }];
  },
  async rewrites() {
    return blobHost ? [{ source: "/m/tiktok/:path*", destination: `https://${blobHost}/tiktok/:path*` }] : [];
  },
};

export default nextConfig;
