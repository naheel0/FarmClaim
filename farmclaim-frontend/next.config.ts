import type { NextConfig } from "next";
import { withSentryConfig } from "@sentry/nextjs";

const nextConfig: NextConfig = {
  output: "standalone",
  reactStrictMode: false,
  allowedDevOrigins: ["*.space-z.ai"],
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "images.unsplash.com" },
      { protocol: "https", hostname: "plus.unsplash.com" },
      { protocol: "https", hostname: "source.unsplash.com" },
      { protocol: "https", hostname: "z.ai" },
    ],
  },
  async rewrites() {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5161";
    return [
      {
        source: "/api/:path*",
        destination: `${apiUrl}/api/:path*`,
      },
      // ponytail: /swagger and /hangfire rewrites removed. They exposed the API explorer
      // and the job dashboard on the public frontend origin. The dev server does not need
      // them — hit the backend on localhost:5161 directly when you need either.
      {
        source: "/hubs/:path*",
        destination: `${apiUrl}/hubs/:path*`,
      },
      // FM3: SPA fallback — any non-file, non-API path serves index.html
      // so deep links and pasted URLs work with hash routing
      {
        source: "/((?!_next|api|swagger|hangfire|hubs|favicon.svg).*)",
        destination: "/",
      },
    ];
  },
};

export default withSentryConfig(nextConfig, {
  silent: true,
  org: process.env.SENTRY_ORG,
  project: process.env.SENTRY_PROJECT,
});
