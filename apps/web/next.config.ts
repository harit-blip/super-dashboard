import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: [
    "@attribridge/api",
    "@attribridge/db",
    "@attribridge/shared",
  ],
  experimental: {
    serverActions: {
      bodySizeLimit: "2mb",
    },
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "lh3.googleusercontent.com",
      },
      {
        protocol: "https",
        hostname: "graph.microsoft.com",
      },
    ],
  },
};

export default nextConfig;
