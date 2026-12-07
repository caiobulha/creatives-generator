import type { NextConfig } from "next";

// slides enviados ao TikTok: servidos pelo nosso domínio (o TikTok só aceita fotos de domínio verificado)
const blobHost = process.env.BLOB_STORE_ID && `${process.env.BLOB_STORE_ID.replace(/^store_/, "").toLowerCase()}.public.blob.vercel-storage.com`;

const nextConfig: NextConfig = {
  async rewrites() {
    return blobHost ? [{ source: "/m/tiktok/:path*", destination: `https://${blobHost}/tiktok/:path*` }] : [];
  },
};

export default nextConfig;
