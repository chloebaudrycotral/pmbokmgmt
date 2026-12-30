import type { NextConfig } from "next";

const allowedOrigins = (
  process.env.SERVER_ACTIONS_ALLOWED_ORIGINS ??
  "localhost:3000,127.0.0.1:3000"
)
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

const nextConfig: NextConfig = {
  reactStrictMode: true,
  experimental: {
    serverActions: {
      allowedOrigins,
    },
  },
};

export default nextConfig;
