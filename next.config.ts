import type { NextConfig } from "next";

const extraAllowedDevOrigins = process.env.NEXT_ALLOWED_DEV_ORIGINS?.split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

const nextConfig: NextConfig = {
  allowedDevOrigins: ["127.0.0.1", "10.7.0.203", ...(extraAllowedDevOrigins ?? [])],
  typedRoutes: true
};

export default nextConfig;
