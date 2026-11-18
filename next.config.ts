import type { NextConfig } from "next";
import { ADMIN_HIDDEN_HEADER } from "./src/lib/admin-gate";

const isProduction = process.env.NODE_ENV === "production";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), interest-cohort=()" },
  { key: "X-DNS-Prefetch-Control", value: "on" },
  ...(isProduction
    ? [
        {
          key: "Strict-Transport-Security",
          value: "max-age=63072000; includeSubDomains",
        },
        {
          key: "Content-Security-Policy",
          value: [
            "default-src 'self'",
            "script-src 'self' 'unsafe-inline'",
            "style-src 'self' 'unsafe-inline'",
            "img-src 'self' data: blob: https:",
            "font-src 'self' data:",
            "connect-src 'self' https:",
            "media-src 'self' blob:",
            // The embedded Google map of the store on the About page.
            "frame-src 'self' https://www.google.com",
            "object-src 'none'",
            "base-uri 'self'",
            "form-action 'self'",
            "frame-ancestors 'self'",
          ].join("; "),
        },
      ]
    : []),
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // NEXT_OUTPUT=standalone builds a self-contained server for the cPanel host
  // (deploy/cpanel); Docker and local `next start` keep the default output.
  ...(process.env.NEXT_OUTPUT === "standalone" ? { output: "standalone" as const } : {}),
  // Dev server only: lets a phone on the same Wi-Fi open http://<this PC>:3000
  // with working buttons (Next blocks its dev scripts for non-localhost hosts).
  // Any home-network address, so it keeps working when the PC's IP changes.
  allowedDevOrigins: ["192.168.*.*"],
  // No remote hosts: pasted https image URLs skip the optimizer and load
  // directly (see src/components/image.tsx), so it only ever resizes our files.
  images: {
    remotePatterns: [],
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      // Catalogue photos (public/products/<slug>/…) are never replaced in
      // place; new photos are uploaded under new names. Files in public/
      // default to max-age=0, so browsers rechecked every photo on every
      // visit, and the image optimizer kept its resized copies for only
      // 4 hours (it uses the longer of its own TTL and this header).
      {
        source: "/products/:slug/:file(.+\\.(?:jpg|jpeg|png|webp|avif))",
        headers: [{ key: "Cache-Control", value: "public, max-age=2592000" }],
      },
      // Icons, logos and the link-preview picture: a day, then refreshed in the background.
      {
        source: "/:file(icon\\.png|apple-icon\\.png|logo-wordmark\\.png|logo-wordmark-white\\.png|og-image\\.jpg)",
        headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }],
      },
    ];
  },
  // The store no longer buys devices from customers; old "Sell your device"
  // links land on the shop instead of a 404.
  async redirects() {
    return [
      { source: "/sell", destination: "/shop", permanent: true },
      { source: "/ar/sell", destination: "/ar/shop", permanent: true },
    ];
  },
  // The staff gate (src/proxy.ts) marks admin page requests from visitors who
  // haven't been through the secret entry address; serve them the storefront's
  // ordinary 404 instead. Done here rather than as a rewrite in the proxy:
  // behind the host's proxy Next.js mistakes that for an external URL.
  async rewrites() {
    const has = [{ type: "header" as const, key: ADMIN_HIDDEN_HEADER }];
    return {
      beforeFiles: [
        { source: "/admin", has, destination: "/_not-found-page" },
        { source: "/admin/:path*", has, destination: "/_not-found-page" },
      ],
      afterFiles: [],
      fallback: [],
    };
  },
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
