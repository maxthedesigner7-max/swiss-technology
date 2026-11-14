import type { MetadataRoute } from "next";

/**
 * The storefront is open to crawlers; the APIs are not. The back office isn't
 * listed: in production it answers 404 to anyone without the staff gate.
 * Customer account pages are private to each shopper.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/api/", "/account", "/ar/account"],
    },
    sitemap: `${(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "")}/sitemap.xml`,
  };
}
