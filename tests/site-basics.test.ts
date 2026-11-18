import { describe, expect, it } from "vitest";
import { serializeJsonLd } from "@/lib/json-ld";
import { storeStatus } from "@/lib/opening-hours";
import { clientIpFrom, isCloudflareIp } from "@/lib/rate-limit";
import { absoluteUrl, alternatesFor, clipText, shareImageUrl, SITE_URL } from "@/lib/seo";

function headersOf(values: Record<string, string>) {
  return (name: string) => values[name] ?? null;
}

describe("visitor address for rate limits", () => {
  it("trusts only the nearest proxy's entry in X-Forwarded-For", () => {
    expect(clientIpFrom(headersOf({ "x-forwarded-for": "6.6.6.6, 5.5.5.5" }))).toBe("5.5.5.5");
  });

  it("takes CF-Connecting-IP when the request came through Cloudflare", () => {
    const viaCloudflare = headersOf({ "x-forwarded-for": "94.200.1.2, 172.70.10.20", "cf-connecting-ip": "94.200.1.2" });
    expect(clientIpFrom(viaCloudflare)).toBe("94.200.1.2");
  });

  it("ignores a CF-Connecting-IP header sent straight to the host", () => {
    const spoofed = headersOf({ "x-forwarded-for": "5.5.5.5", "cf-connecting-ip": "1.2.3.4" });
    expect(clientIpFrom(spoofed)).toBe("5.5.5.5");
  });

  it("knows Cloudflare's addresses, in both IPv4 and IPv6", () => {
    expect(isCloudflareIp("172.70.10.20")).toBe(true);
    expect(isCloudflareIp("2606:4700::1")).toBe(true);
    expect(isCloudflareIp("::ffff:104.16.0.1")).toBe(true);
    expect(isCloudflareIp("94.200.1.2")).toBe(false);
    expect(isCloudflareIp("not an ip")).toBe(false);
  });

  it("falls back to X-Real-IP, then 'unknown'", () => {
    expect(clientIpFrom(headersOf({ "x-real-ip": "7.7.7.7" }))).toBe("7.7.7.7");
    expect(clientIpFrom(headersOf({}))).toBe("unknown");
  });
});

describe("search and sharing", () => {
  it("names the English and Arabic twins of a page", () => {
    expect(alternatesFor("/shop", "ar")).toEqual({
      canonical: "/ar/shop",
      languages: { en: "/shop", ar: "/ar/shop", "x-default": "/shop" },
    });
    expect(alternatesFor("/", "en").languages.ar).toBe("/ar");
  });

  it("makes addresses absolute and leaves pasted https photos alone", () => {
    expect(absoluteUrl("/products/x/1.jpg")).toBe(`${SITE_URL}/products/x/1.jpg`);
    expect(absoluteUrl("https://cdn.example.com/a.jpg")).toBe("https://cdn.example.com/a.jpg");
  });

  it("sends our own photos through the resizer for link previews", () => {
    expect(shareImageUrl("/media/products/abc.jpg")).toBe(
      `${SITE_URL}/_next/image?url=%2Fmedia%2Fproducts%2Fabc.jpg&w=1200&q=75`,
    );
    expect(shareImageUrl("https://cdn.example.com/a.jpg")).toBe("https://cdn.example.com/a.jpg");
  });

  it("cuts long descriptions at a word", () => {
    expect(clipText("short text")).toBe("short text");
    const clipped = clipText("word ".repeat(100), 50);
    expect(clipped.length).toBeLessThanOrEqual(51);
    expect(clipped.endsWith("word…")).toBe(true);
  });

  it("can't be broken out of a JSON-LD script tag", () => {
    const html = serializeJsonLd({ description: "</script><script>alert(1)</script>" });
    expect(html).not.toContain("<");
    expect(JSON.parse(html).description).toBe("</script><script>alert(1)</script>");
  });
});

describe("opening hours (UAE time)", () => {
  it("is open on a weekday afternoon", () => {
    expect(storeStatus(new Date("2026-11-16T11:00:00Z"))).toEqual({ open: true, until: "21:00" }); // Monday 15:00
  });

  it("opens at 14:00 on Friday", () => {
    expect(storeStatus(new Date("2026-11-20T08:00:00Z"))).toEqual({ open: false, opens: "14:00", tomorrow: false }); // Friday 12:00
  });

  it("points to the next morning after closing", () => {
    expect(storeStatus(new Date("2026-11-21T18:30:00Z"))).toEqual({ open: false, opens: "10:00", tomorrow: true }); // Saturday 22:30
  });
});
