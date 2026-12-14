import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@team-sync/ui"],
  /* config options here */
  reactCompiler: true,
  allowedDevOrigins: ["192.168.1.77"],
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