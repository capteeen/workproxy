import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactCompiler: true,
  // PDF.js (via unpdf) and mammoth ship files the bundler should not rewrite.
  serverExternalPackages: ["unpdf", "pdfjs-dist", "mammoth"],
  async redirects() {
    return [
      {
        source: "/listings",
        destination: "/jobs",
        permanent: true,
      },
      {
        source: "/dashboard",
        destination: "/proxies",
        permanent: true,
      },
      {
        source: "/dashboard/overview",
        destination: "/proxies",
        permanent: true,
      },
      {
        source: "/academy/ai-trainer",
        destination: "/academy",
        permanent: true,
      },
      {
        source: "/academy/ai-trainer/exam",
        destination: "/academy/exam",
        permanent: true,
      },
      {
        source: "/academy/ai-trainer/:slug",
        destination: "/academy/:slug",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
