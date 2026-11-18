// Smoke test for a running build: the pages shoppers and search engines hit,
// their status codes, link previews, structured data and caching headers.
//
//   node scripts/smoke.mjs                         # http://localhost:3000
//   node scripts/smoke.mjs https://swisstechnology.ae
//
// Read-only: it only sends GET requests. Its browser name contains "monitor",
// so its visits don't count towards product views. Exits 1 if a check fails.

const base = (process.argv[2] ?? "http://localhost:3000").replace(/\/+$/, "");
// The live host's firewall answers 406 to clients that don't look like a browser.
const headers = { "user-agent": "Mozilla/5.0 (compatible; SwissTechnology-smoke-monitor/1.0)", accept: "text/html,*/*" };

let failures = 0;

function check(name, ok, detail = "") {
  if (!ok) failures += 1;
  console.log(`${ok ? "✓" : "✗"} ${name}${!ok && detail ? `\n    ${detail}` : ""}`);
}

async function get(path) {
  const response = await fetch(`${base}${path}`, { headers, redirect: "manual" });
  return { status: response.status, headers: response.headers, text: await response.text() };
}

function meta(html, property) {
  const tag = html.match(new RegExp(`<meta[^>]+(?:property|name)="${property}"[^>]*>`))?.[0] ?? "";
  return tag.match(/content="([^"]*)"/)?.[1]?.replaceAll("&amp;", "&") ?? null;
}

function jsonLd(html) {
  return [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((match) => JSON.parse(match[1]));
}

async function waitForServer() {
  const deadline = Date.now() + 90_000;
  while (Date.now() < deadline) {
    try {
      if ((await fetch(`${base}/api/health`, { headers })).ok) return true;
    } catch {
      // not up yet
    }
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
  return false;
}

if (!(await waitForServer())) {
  console.log(`✗ ${base}/api/health never answered`);
  process.exit(1);
}

const home = await get("/");
check("home page answers 200", home.status === 200, `got ${home.status}`);
check("home page has the default link-preview picture", meta(home.text, "og:image")?.includes("/og-image.jpg"), meta(home.text, "og:image"));
check("home page describes the store for Google", jsonLd(home.text).some((data) => data["@type"] === "ElectronicsStore"));

const arabic = await get("/ar");
check("Arabic home page answers 200", arabic.status === 200, `got ${arabic.status}`);
check("Arabic link preview is in Arabic", meta(arabic.text, "og:locale") === "ar_AE", meta(arabic.text, "og:locale"));
const arabicTitle = arabic.text.match(/<title>([^<]*)<\/title>/)?.[1] ?? "";
check("Arabic home title names the shop once", arabicTitle.split("Swiss Technology").length === 2, arabicTitle);

for (const path of ["/shop", "/ar/shop", "/about", "/contact", "/faq", "/track", "/account/login"]) {
  const page = await get(path);
  check(`${path} answers 200`, page.status === 200, `got ${page.status}`);
}

const sitemap = await get("/sitemap.xml");
const urls = [...sitemap.text.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
check("sitemap answers 200", sitemap.status === 200, `got ${sitemap.status}`);
check("sitemap lists Arabic pages on their own", urls.some((url) => url.includes("/ar/products/")));

const productUrl = urls.find((url) => /\/products\/[^/]+$/.test(url) && !url.includes("/ar/"));
check("sitemap lists products", Boolean(productUrl));
if (productUrl) {
  const path = new URL(productUrl).pathname;
  const product = await get(path);
  check(`${path} answers 200`, product.status === 200, `got ${product.status}`);
  const image = meta(product.text, "og:image");
  check("product link preview shows the product photo", Boolean(image) && !image.includes("/og-image.jpg"), image);
  check("product link preview names the price", /AED\s?[\d,]+/.test(meta(product.text, "og:title") ?? ""), meta(product.text, "og:title"));
  const data = jsonLd(product.text).find((entry) => entry["@type"] === "Product");
  check("product structured data has an absolute photo and an offer URL",
    Boolean(data) && /^https?:\/\//.test(data.image?.[0] ?? "") && /^https?:\/\//.test(data.offers?.url ?? ""),
    JSON.stringify(data?.offers ?? null));
  check("no star ratings without reviews", !/aggregateRating/.test(product.text));

  if (image) {
    const preview = await fetch(image.replace(/^https?:\/\/[^/]+/, base), { headers: { ...headers, accept: "*/*" } });
    const bytes = (await preview.arrayBuffer()).byteLength;
    check("product preview picture loads as a JPEG under 300 KB",
      preview.status === 200 && preview.headers.get("content-type") === "image/jpeg" && bytes < 300_000,
      `status ${preview.status}, ${preview.headers.get("content-type")}, ${bytes} bytes`);
  }
}

for (const path of [
  "/products/this-device-does-not-exist",
  "/ar/products/this-device-does-not-exist",
  "/order/SWT-AAAAAA?key=wrong",
  "/no-such-page",
]) {
  const missing = await get(path);
  check(`${path} answers a real 404`, missing.status === 404, `got ${missing.status}`);
}

const photo = await fetch(`${base}/products/iphone-15-pro-max-256gb/1.jpg`, { headers });
if (photo.status === 200) {
  check("catalogue photos are cached for 30 days", photo.headers.get("cache-control")?.includes("max-age=2592000"), photo.headers.get("cache-control"));
}

const robots = await get("/robots.txt");
check("robots.txt points at the sitemap", robots.status === 200 && robots.text.includes("Sitemap:"));

console.log(failures ? `\n${failures} check(s) failed against ${base}` : `\nAll checks passed against ${base}`);
process.exit(failures ? 1 : 0);
