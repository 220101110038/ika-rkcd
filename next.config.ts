import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    agentFeedback: true,
  },
  // Izinkan akses dev server dari perangkat lain di jaringan lokal
  allowedDevOrigins: ["192.168.18.221", "192.168.*.*"],
  cacheComponents: true,
  partialPrefetching: true,
  async redirects() {
    return [
      // Tautan pendek pada QR code KTA
      { source: "/k/:nia", destination: "/cek-data?nia=:nia", permanent: false },
    ];
  },
  images: {
    remotePatterns: [{ protocol: "https", hostname: "res.cloudinary.com" }],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
