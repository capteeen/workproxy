import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactCompiler: true,
  async redirects() {
    return [
      {
        source: "/listings",
        destination: "/jobs",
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
