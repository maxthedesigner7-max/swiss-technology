/**
 * Applies the Arabic storefront copy (prisma/ar-catalog.json) to the catalogue.
 *
 *   npm run db:sync-ar
 *
 * Safe to re-run: it only writes the Arabic fields, matched by product slug.
 */
import fs from "node:fs";
import path from "node:path";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1")), "..");
const file = path.join(root, "prisma", "ar-catalog.json");
const arCatalog = JSON.parse(fs.readFileSync(file, "utf8"));

let updated = 0;
let missing = 0;

for (const [slug, entry] of Object.entries(arCatalog)) {
  const product = await prisma.product.findUnique({ where: { slug }, select: { id: true } });
  if (!product) {
    console.warn(`  ! no product for ${slug}`);
    missing += 1;
    continue;
  }

  await prisma.product.update({
    where: { id: product.id },
    data: {
      descriptionAr: entry.description ?? null,
      featuresAr: JSON.stringify(entry.features ?? []),
      colorAr: entry.color ?? null,
      batteryAr: entry.battery ?? null,
    },
  });
  updated += 1;
}

console.log(`Applied Arabic copy to ${updated} product(s)${missing ? `, ${missing} skipped` : ""}.`);
await prisma.$disconnect();
