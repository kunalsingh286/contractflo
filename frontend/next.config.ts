import type { NextConfig } from "next";

const apiOrigin = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000";
const supabaseOrigin =
  process.env.NEXT_PUBLIC_SUPABASE_URL || "https://lvjmhyacmnexeofsmikl.supabase.co";

const connectSources = Array.from(
  new Set([
    "'self'",
    supabaseOrigin,
    "https://*.supabase.co",
    apiOrigin,
    "https://*.onrender.com",
    "http://localhost:8000",
    "http://127.0.0.1:8000",
  ])
).join(" ");

const nextConfig: NextConfig = {
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          {
            key: "X-Frame-Options",
            value: "DENY",
          },
          {
            key: "X-Content-Type-Options",
            value: "nosniff",
          },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          {
            key: "Strict-Transport-Security",
            value: "max-age=63072000; includeSubDomains; preload",
          },
          {
            key: "Content-Security-Policy",
            value: `default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https: blob:; font-src 'self' data:; connect-src ${connectSources};`,
          },
        ],
      },
    ];
  },
};

export default nextConfig;
