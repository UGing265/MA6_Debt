import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: 'standalone',
  // Dev only: let phones load the dev server through a Cloudflare quick tunnel.
  allowedDevOrigins: ['*.trycloudflare.com'],
};

export default nextConfig;
