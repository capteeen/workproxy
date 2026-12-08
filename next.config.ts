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
    ];
  },
};

export default nextConfig;
