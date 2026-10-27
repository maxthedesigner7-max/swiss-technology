// Extracts the product catalog from the mirrored site (JSON-LD + page markup)
// and downloads the product images locally so the rebuild works offline.
//
// Usage: node tools/extract-catalog.mjs
import fs from 'node:fs/promises';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const MIRROR = path.join(ROOT, '_reference', 'site-mirror');
const OUT_JSON = path.join(ROOT, 'prisma', 'catalog.json');
const OUT_IMG = path.join(ROOT, 'public', 'products');

const CATEGORY_LABELS = {
  iphone: 'iPhone',
  'android-phones': 'Android Phones',
  ipad: 'iPad',
  laptops: 'Laptops',
  smartwatches: 'Smartwatches',
  accessories: 'Accessories',
};

function slugify(s) {
  return s
    .toLowerCase()
    .replace(/&amp;/g, 'and')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

function stripTags(html) {
  return html
    .replace(/<[^>]+>/g, '\n')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
}

function parseJsonLdProducts(html) {
  const out = [];
  for (const m of html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)) {
    try {
      const data = JSON.parse(m[1]);
      if (data && data['@type'] === 'Product') out.push(data);
    } catch {
      /* ignore malformed */
    }
  }
  return out;
}

async function download(url, destNoExt) {
  const res = await fetch(url, {
    headers: {
      'user-agent':
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
    },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const ct = (res.headers.get('content-type') || 'image/jpeg').split(';')[0].trim();
  const ext = ct === 'image/png' ? 'png' : ct === 'image/webp' ? 'webp' : ct === 'image/avif' ? 'avif' : 'jpg';
  const buf = Buffer.from(await res.arrayBuffer());
  const dest = `${destNoExt}.${ext}`;
  await fs.mkdir(path.dirname(dest), { recursive: true });
  await fs.writeFile(dest, buf);
  return `${path.basename(path.dirname(dest))}/${path.basename(dest)}`.replace(/\\/g, '/');
}

async function main() {
  const sitemap = await fs.readFile(path.join(MIRROR, 'sitemap.xml'), 'utf8');
  const ids = [];
  for (const m of sitemap.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)) {
    const u = m[1];
    const mm = u.match(/^https:\/\/swisstechnology\.ae\/products\/([a-z0-9]+)$/);
    if (mm) ids.push(mm[1]);
  }
  const uniqueIds = [...new Set(ids)];
  console.log(`Found ${uniqueIds.length} product pages in the mirror`);

  const products = [];
  for (const id of uniqueIds) {
    const file = path.join(MIRROR, 'products', id, 'index.html');
    let html;
    try {
      html = await fs.readFile(file, 'utf8');
    } catch {
      console.log(`  skip ${id} (no mirror)`);
      continue;
    }
    const ld = parseJsonLdProducts(html)[0];
    if (!ld) {
      console.log(`  skip ${id} (no JSON-LD)`);
      continue;
    }

    const text = stripTags(html);
    const catMatch = html.match(/category=([a-z-]+)/);
    const category = catMatch ? catMatch[1] : 'iphone';
    const condMatch = html.match(/>(Excellent|Like New|Good|Fair|Brand New)</);
    const condition = condMatch ? condMatch[1] : 'Good';
    const viewsMatch = text.join(' ').match(/Viewed (\d+) times/);

    const props = {};
    for (const p of ld.additionalProperty || []) props[p.name] = p.value;

    const fStart = text.indexOf('Features');
    const fEnd = text.indexOf('Specifications');
    const features = fStart !== -1 && fEnd > fStart ? text.slice(fStart + 1, fEnd) : [];

    const name = ld.name;
    const slug = slugify(name);
    const images = [];

    let i = 0;
    for (const url of (ld.image || []).slice(0, 4)) {
      i++;
      try {
        const rel = await download(url, path.join(OUT_IMG, slug, String(i)));
        images.push(`/products/${rel}`);
      } catch (e) {
        console.log(`  image fail ${slug} #${i}: ${e.message}`);
      }
    }

    products.push({
      slug,
      name,
      brand: ld.brand?.name || 'Apple',
      category,
      categoryLabel: CATEGORY_LABELS[category] || category,
      condition,
      price: Math.round(ld.offers?.price || 0),
      description: ld.description || '',
      storage: props.storage || null,
      color: props.color || null,
      battery: props.battery || null,
      features,
      images,
      views: viewsMatch ? Number(viewsMatch[1]) : 0,
      rating: ld.aggregateRating?.ratingValue || null,
      reviewCount: ld.aggregateRating?.reviewCount || 0,
      reviews: (ld.review || []).map((r) => ({
        author: r.author?.name || 'Customer',
        rating: r.reviewRating?.ratingValue || 5,
        body: r.reviewBody || '',
      })),
    });
    console.log(`  ok ${slug} (${images.length} images)`);
  }

  await fs.mkdir(path.dirname(OUT_JSON), { recursive: true });
  await fs.writeFile(OUT_JSON, JSON.stringify(products, null, 2));
  console.log(`\nWrote ${products.length} products to ${path.relative(ROOT, OUT_JSON)}`);
  const totalImgs = products.reduce((a, p) => a + p.images.length, 0);
  console.log(`Downloaded ${totalImgs} images to public/products/`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
