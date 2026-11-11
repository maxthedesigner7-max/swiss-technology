"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { logActivity } from "@/lib/activity";
import { requirePermission } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { parseJsonArray, slugify } from "@/lib/format";
import { logStockMovement } from "@/lib/inventory";
import { receiveUnits, STOCKED_UNIT_STATUSES, syncTrackedStock } from "@/lib/units";
import { getCategories, isCategoryKey } from "@/lib/categories";
import { CONDITIONS } from "@/lib/site";

export type ProductFormState = { error: string } | null;

function str(formData: FormData, key: string): string {
  return String(formData.get(key) ?? "").trim();
}

function num(formData: FormData, key: string): number | null {
  const raw = str(formData, key);
  if (!raw) return null;
  const value = Number(raw.replace(/[^0-9.-]/g, ""));
  return Number.isFinite(value) ? Math.round(value) : null;
}

function linesToList(value: string): string[] {
  try {
    const parsed = JSON.parse(value);
    if (Array.isArray(parsed)) {
      return parsed
        .map((item) => String(item).trim())
        .filter(Boolean)
        .slice(0, 40);
    }
  } catch {
    /* plain text below */
  }
  return value
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .slice(0, 40);
}

const MAX_IMAGES = 8;

function normalizeImages(value: string): string[] {
  let list: string[];
  try {
    const parsed = JSON.parse(value);
    if (!Array.isArray(parsed)) throw new Error("not an array");
    list = parsed.map((item) => String(item).trim()).filter(Boolean);
  } catch {
    list = value
      .split(/[\n,]/)
      .map((line) => line.trim())
      .filter(Boolean);
  }
  return [...new Set(list)].slice(0, MAX_IMAGES);
}

export async function saveProduct(_prev: ProductFormState, formData: FormData): Promise<ProductFormState> {
  const admin = await requirePermission("products");

  const id = str(formData, "id");
  const name = str(formData, "name");
  const brand = str(formData, "brand") || "Apple";
  const category = str(formData, "category");
  const condition = str(formData, "condition") || "Good";
  const price = num(formData, "price");
  const costPrice = Math.max(0, num(formData, "costPrice") ?? 0);
  const oldPrice = num(formData, "oldPrice");
  const stock = Math.max(0, num(formData, "stock") ?? 1);
  const description = str(formData, "description");
  const status = str(formData, "status") || "active";
  const featured = formData.get("featured") === "on";
  const trackUnits = formData.get("trackUnits") === "on";

  if (!name) return { error: "Product name is required." };
  if (!(await isCategoryKey(category))) {
    return { error: "Choose a valid category." };
  }
  if (price === null || price <= 0) return { error: "Enter a price greater than zero." };

  const data = {
    name,
    brand,
    category,
    condition,
    price,
    costPrice,
    oldPrice: oldPrice && oldPrice > 0 ? oldPrice : null,
    storage: str(formData, "storage") || null,
    color: str(formData, "color") || null,
    battery: str(formData, "battery") || null,
    processor: str(formData, "processor").slice(0, 80) || null,
    ram: str(formData, "ram").slice(0, 40) || null,
    graphics: str(formData, "graphics").slice(0, 80) || null,
    screen: str(formData, "screen").slice(0, 60) || null,
    description,
    features: JSON.stringify(linesToList(str(formData, "features"))),
    images: JSON.stringify(normalizeImages(str(formData, "images"))),
    descriptionAr: str(formData, "descriptionAr") || null,
    featuresAr: JSON.stringify(linesToList(str(formData, "featuresAr"))),
    colorAr: str(formData, "colorAr") || null,
    batteryAr: str(formData, "batteryAr") || null,
    stock,
    status,
    featured,
    trackUnits,
  };

  if (id) {
    const existing = await prisma.product.findUnique({
      where: { id },
      select: { stock: true, trackUnits: true },
    });
    if (!existing) return { error: "Product not found." };

    await prisma.$transaction(async (tx) => {
      // Tracked products count their devices, so the stock box is ignored.
      const nextStock = trackUnits ? existing.stock : stock;

      await tx.product.update({
        where: { id },
        data: {
          ...data,
          stock: nextStock,
          // A sold-out listing that gets stock back starts a fresh ageing clock.
          ...(existing.stock === 0 && nextStock > 0 ? { stockedAt: new Date() } : {}),
        },
      });

      if (!trackUnits && existing.stock !== nextStock) {
        await logStockMovement(tx, {
          productId: id,
          productName: name,
          type: "adjustment",
          qty: nextStock - existing.stock,
          unitCost: costPrice,
          reference: "Product editor",
          note: "Stock edited in the product form",
          actor: admin,
        });
      }

      // Turning tracking on: give every unit on hand a device record to fill in.
      if (trackUnits && !existing.trackUnits && existing.stock > 0) {
        await receiveUnits(tx, {
          product: { id, name, stock: existing.stock },
          qty: existing.stock,
          unitCost: costPrice,
          reference: "Product editor",
          note: "Tracking enabled — IMEI pending",
          actor: admin,
        });
        await syncTrackedStock(tx, { id, name, stock: existing.stock });
      }
    });

    await logActivity({
      actor: admin,
      action: "product.updated",
      entityType: "product",
      entityId: id,
      summary: `Product updated — ${name} · AED ${price.toLocaleString("en-AE")}${costPrice > 0 ? ` (cost ${costPrice.toLocaleString("en-AE")})` : ""}`,
    });
  } else {
    let slug = slugify(name);
    const clash = await prisma.product.findUnique({ where: { slug } });
    if (clash) slug = `${slug}-${Date.now().toString().slice(-4)}`;

    const created = await prisma.$transaction(async (tx) => {
      const product = await tx.product.create({
        data: { ...data, slug, stock: trackUnits ? 0 : stock },
      });
      if (trackUnits) {
        if (stock > 0) {
          await receiveUnits(tx, {
            product: { id: product.id, name, stock: 0 },
            qty: stock,
            unitCost: costPrice,
            reference: "New listing",
            note: "Initial stock — IMEI pending",
            actor: admin,
          });
          // receiveUnits only writes the devices; the catalogue count follows them.
          await syncTrackedStock(tx, { id: product.id, name, stock: 0 });
        }
      } else if (stock > 0) {
        await logStockMovement(tx, {
          productId: product.id,
          productName: name,
          type: "intake",
          qty: stock,
          unitCost: costPrice,
          reference: "New listing",
          note: "Initial stock",
          actor: admin,
        });
      }
      return product;
    });

    await logActivity({
      actor: admin,
      action: "product.created",
      entityType: "product",
      entityId: created.id,
      summary: `Product created — ${name} · AED ${price.toLocaleString("en-AE")}`,
    });
  }

  revalidatePath("/admin/products");
  revalidatePath("/admin/inventory");
  revalidatePath("/shop");
  revalidatePath("/");
  redirect("/admin/products");
}

export type ProductUnitState = { ok: true; message: string } | { error: string } | null;

/**
 * Create or update a single device record (serial / IMEI) for a product that
 * tracks its units individually.
 */
export async function saveProductUnit(
  _prev: ProductUnitState,
  formData: FormData,
): Promise<ProductUnitState> {
  const admin = await requirePermission("products");

  const productId = str(formData, "productId");
  const unitId = str(formData, "unitId");
  const serial = str(formData, "serial");
  const condition = str(formData, "condition") || null;
  const note = str(formData, "note") || null;
  const costPrice = num(formData, "costPrice");
  const status = str(formData, "status") || "in_stock";

  if (!productId) return { error: "Missing product." };
  if (!serial) return { error: "Enter the serial / IMEI for this device." };
  if (!["in_stock", "faulty", "returned"].includes(status)) {
    return { error: "Choose a valid status." };
  }

  const product = await prisma.product.findUnique({
    where: { id: productId },
    select: { id: true, name: true, trackUnits: true },
  });
  if (!product) return { error: "Product not found." };
  if (!product.trackUnits) {
    return { error: "Turn on “Track each device” for this product first." };
  }

  const clash = await prisma.productUnit.findFirst({
    where: { productId, serial, ...(unitId ? { id: { not: unitId } } : {}) },
    select: { id: true },
  });
  if (clash) return { error: `Serial ${serial} is already recorded for this product.` };

  if (unitId) {
    const existing = await prisma.productUnit.findUnique({
      where: { id: unitId },
      select: { id: true, productId: true, status: true, orderItemId: true },
    });
    if (!existing || existing.productId !== productId) return { error: "Device not found." };
    if (existing.orderItemId) {
      return { error: "This device is on an order — cancel the order or record a return first." };
    }

    await prisma.$transaction(async (tx) => {
      await tx.productUnit.update({
        where: { id: unitId },
        data: { serial, condition, note, costPrice: costPrice && costPrice > 0 ? costPrice : null, status },
      });

      // Writing a device off (or putting it back) moves the catalogue count.
      const wasCounted = STOCKED_UNIT_STATUSES.includes(existing.status);
      const isCounted = STOCKED_UNIT_STATUSES.includes(status);
      if (wasCounted !== isCounted) {
        const delta = isCounted ? 1 : -1;
        await tx.product.update({ where: { id: productId }, data: { stock: { increment: delta } } });
        await logStockMovement(tx, {
          productId,
          productName: product.name,
          type: "adjustment",
          qty: delta,
          unitCost: costPrice ?? 0,
          unitId,
          unitSerial: serial,
          reference: "Device record",
          note: isCounted ? "Device returned to sellable stock" : "Device written off",
          actor: admin,
        });
      }
    });
  } else {
    await prisma.$transaction(async (tx) => {
      const unit = await tx.productUnit.create({
        data: {
          productId,
          serial,
          condition,
          note,
          costPrice: costPrice && costPrice > 0 ? costPrice : null,
          status,
        },
        select: { id: true, serial: true },
      });

      if (STOCKED_UNIT_STATUSES.includes(status)) {
        await tx.product.update({ where: { id: productId }, data: { stock: { increment: 1 } } });
        await logStockMovement(tx, {
          productId,
          productName: product.name,
          type: "intake",
          qty: 1,
          unitCost: costPrice ?? 0,
          unitId: unit.id,
          unitSerial: unit.serial,
          reference: "Device record",
          note: "Device added in the product editor",
          actor: admin,
        });
      }
    });
  }

  await logActivity({
    actor: admin,
    action: unitId ? "product.unit.updated" : "product.unit.created",
    entityType: "product",
    entityId: productId,
    summary: `${unitId ? "Device updated" : "Device added"} — ${serial} · ${product.name}`,
    meta: { serial, status },
  });

  revalidatePath(`/admin/products/${productId}`);
  revalidatePath("/admin/serials");
  revalidatePath("/admin/products");
  return { ok: true, message: `${serial} saved.` };
}

export async function deleteProductUnit(formData: FormData): Promise<{ error?: string }> {
  const admin = await requirePermission("products");
  const unitId = str(formData, "unitId");
  if (!unitId) return {};

  const unit = await prisma.productUnit.findUnique({
    where: { id: unitId },
    include: { product: { select: { name: true } } },
  });
  if (!unit) return {};
  if (unit.orderItemId) {
    return { error: "This device is on an order — cancel the order or record a return first." };
  }

  await prisma.$transaction(async (tx) => {
    if (STOCKED_UNIT_STATUSES.includes(unit.status)) {
      await tx.product.update({ where: { id: unit.productId }, data: { stock: { decrement: 1 } } });
      await logStockMovement(tx, {
        productId: unit.productId,
        productName: unit.product.name,
        type: "adjustment",
        qty: -1,
        unitCost: unit.costPrice ?? 0,
        unitId: unit.id,
        unitSerial: unit.serial,
        reference: "Device record",
        note: "Device record removed",
        actor: admin,
      });
    }
    await tx.productUnit.delete({ where: { id: unitId } });
  });

  await logActivity({
    actor: admin,
    action: "product.unit.deleted",
    entityType: "product",
    entityId: unit.productId,
    summary: `Device removed — ${unit.serial} · ${unit.product.name}`,
    meta: { serial: unit.serial },
  });

  revalidatePath(`/admin/products/${unit.productId}`);
  revalidatePath("/admin/serials");
  return {};
}

export async function deleteProduct(formData: FormData): Promise<void> {
  const admin = await requirePermission("products");
  const id = str(formData, "id");
  if (!id) return;

  const product = await prisma.product.findUnique({ where: { id } });

  await prisma.$transaction(async (tx) => {
    // Keep the order history intact: drop the link, keep the line item.
    await tx.orderItem.updateMany({ where: { productId: id }, data: { productId: null } });

    if (product && product.stock > 0) {
      await logStockMovement(tx, {
        productId: id,
        productName: product.name,
        type: "adjustment",
        qty: -product.stock,
        unitCost: product.costPrice,
        reference: "Product deleted",
        note: "Remaining stock removed with the listing",
        actor: admin,
      });
    }

    await tx.product.delete({ where: { id } });
  });

  await logActivity({
    actor: admin,
    action: "product.deleted",
    entityType: "product",
    entityId: id,
    summary: `Product deleted — ${product?.name ?? id}${product && product.stock > 0 ? ` (${product.stock} units written off)` : ""}`,
  });

  revalidatePath("/admin/products");
  revalidatePath("/admin/inventory");
  revalidatePath("/shop");
  revalidatePath("/");
}

export async function setProductStatus(formData: FormData): Promise<void> {
  const admin = await requirePermission("products");
  const id = str(formData, "id");
  const status = str(formData, "status");
  if (!id || !["active", "draft", "sold"].includes(status)) return;

  const product = await prisma.product.update({ where: { id }, data: { status } });

  await logActivity({
    actor: admin,
    action: "product.status",
    entityType: "product",
    entityId: id,
    summary: `Product marked ${status} — ${product.name}`,
  });

  revalidatePath("/admin/products");
  revalidatePath("/admin/inventory");
  revalidatePath("/shop");
  revalidatePath("/");
}

export async function duplicateProduct(formData: FormData): Promise<void> {
  const admin = await requirePermission("products");
  const id = str(formData, "id");
  const product = await prisma.product.findUnique({ where: { id } });
  if (!product) return;

  const { id: _id, createdAt: _c, updatedAt: _u, ...rest } = product;
  const slug = `${rest.slug}-copy-${Date.now().toString().slice(-4)}`;

  const created = await prisma.product.create({
    data: {
      ...rest,
      slug,
      name: `${rest.name} (copy)`,
      status: "draft",
      featured: false,
      // A duplicate is a listing template, not physical stock.
      stock: 0,
      stockedAt: new Date(),
      views: 0,
      images: JSON.stringify(parseJsonArray(rest.images)),
    },
  });

  await logActivity({
    actor: admin,
    action: "product.created",
    entityType: "product",
    entityId: created.id,
    summary: `Product duplicated — ${rest.name} → draft copy`,
  });

  revalidatePath("/admin/products");
  revalidatePath("/admin/inventory");
}

function productReturnPath(formData: FormData, count: number): string {
  const requested = str(formData, "returnTo");
  const base = requested.startsWith("/admin/products") ? requested : "/admin/products";
  const url = new URL(base, "http://admin.local");
  url.searchParams.set("bulk", String(count));
  return `${url.pathname}?${url.searchParams.toString()}`;
}

export async function bulkUpdateProducts(formData: FormData): Promise<void> {
  const admin = await requirePermission("products");
  const ids = [...new Set(formData.getAll("ids").map(String).filter(Boolean))].slice(0, 200);
  const action = str(formData, "bulkAction");
  if (ids.length === 0) return;

  let summary = "";
  let changed = 0;

  if (action === "activate" || action === "draft" || action === "sold") {
    const result = await prisma.product.updateMany({ where: { id: { in: ids } }, data: { status: action } });
    changed = result.count;
    summary = `${changed} product${changed === 1 ? "" : "s"} marked ${action}`;
  } else if (action === "feature" || action === "unfeature") {
    const featured = action === "feature";
    const result = await prisma.product.updateMany({ where: { id: { in: ids } }, data: { featured } });
    changed = result.count;
    summary = `${changed} product${changed === 1 ? "" : "s"} ${featured ? "featured" : "unfeatured"}`;
  } else if (action === "category") {
    const category = str(formData, "category");
    if (!(await isCategoryKey(category))) return;
    const result = await prisma.product.updateMany({ where: { id: { in: ids } }, data: { category } });
    changed = result.count;
    summary = `${changed} product${changed === 1 ? "" : "s"} moved to ${category}`;
  } else if (action === "price-up" || action === "price-down") {
    const percentRaw = Math.abs(Number(str(formData, "percent")));
    const percent = Math.min(50, Math.max(1, Number.isFinite(percentRaw) ? Math.round(percentRaw) : 0));
    if (!percent) return;

    const products = await prisma.product.findMany({
      where: { id: { in: ids } },
      select: { id: true, name: true, price: true },
    });
    await prisma.$transaction(async (tx) => {
      for (const product of products) {
        const multiplier = action === "price-up" ? 1 + percent / 100 : 1 - percent / 100;
        const price = Math.max(1, Math.round(product.price * multiplier));
        await tx.product.update({ where: { id: product.id }, data: { price } });
      }
    });
    changed = products.length;
    summary = `${changed} price${changed === 1 ? "" : "s"} ${action === "price-up" ? "increased" : "reduced"} by ${percent}%`;
  } else {
    return;
  }

  await logActivity({
    actor: admin,
    action: "product.bulk",
    entityType: "product",
    entityId: "bulk",
    summary,
    meta: { action, ids, changed },
  });

  revalidatePath("/admin/products");
  revalidatePath("/admin/inventory");
  revalidatePath("/shop");
  revalidatePath("/");
  redirect(productReturnPath(formData, changed));
}

/* ---------------------------------------------------------------- *
 * Catalogue CSV import
 * ---------------------------------------------------------------- */

export type ProductImportPreviewRow = {
  line: number;
  slug: string;
  name: string;
  category: string;
  price: number;
  stock: number;
  status: string;
  mode: "create" | "update";
};

export type ProductImportState =
  | { error: string }
  | {
      preview: {
        rows: ProductImportPreviewRow[];
        errors: string[];
        creates: number;
        updates: number;
        total: number;
        payload: string;
      };
    }
  | { done: { created: number; updated: number; total: number } }
  | null;

type NormalizedImportRow = {
  slug: string;
  name: string;
  brand: string;
  category: string;
  condition: string;
  price: number;
  oldPrice: number | null;
  costPrice: number;
  stock: number;
  storage: string | null;
  color: string | null;
  battery: string | null;
  processor: string | null;
  ram: string | null;
  graphics: string | null;
  screen: string | null;
  description: string;
  features: string[];
  images: string[];
  status: string;
  featured: boolean;
};

const IMPORT_LIMIT = 500;
const IMPORT_BYTES = 1_000_000;

function normalizeHeader(value: string): string {
  return value.trim().toLowerCase().replace(/[^a-z0-9]/g, "");
}

function rawField(raw: Record<string, unknown>, key: string): unknown {
  return raw[key] ?? raw[normalizeHeader(key)];
}

function csvBoolean(value: string | undefined): boolean {
  return ["true", "1", "yes", "y"].includes(String(value ?? "").trim().toLowerCase());
}

function csvNumber(value: string | undefined): number {
  const parsed = Number(String(value ?? "").replace(/[^0-9.-]/g, ""));
  return Number.isFinite(parsed) ? Math.round(parsed) : 0;
}

function csvList(value: unknown, max: number): string[] {
  if (Array.isArray(value)) {
    return [...new Set(value.map((item) => String(item).trim()).filter(Boolean))].slice(0, max);
  }
  const raw = String(value ?? "").trim();
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return [...new Set(parsed.map((item) => String(item).trim()).filter(Boolean))].slice(0, max);
    }
  } catch {
    /* pipe/newline list below */
  }
  return [...new Set(raw.split(/\r?\n|\|/).map((item) => item.trim()).filter(Boolean))].slice(0, max);
}

function parseCsv(text: string): string[][] {
  const source = text.replace(/^\uFEFF/, "");
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;

  for (let index = 0; index < source.length; index += 1) {
    const char = source[index];

    if (quoted) {
      if (char === '"') {
        if (source[index + 1] === '"') {
          field += '"';
          index += 1;
        } else {
          quoted = false;
        }
      } else {
        field += char;
      }
      continue;
    }

    if (char === '"') {
      quoted = true;
    } else if (char === ",") {
      row.push(field);
      field = "";
    } else if (char === "\n" || char === "\r") {
      if (char === "\r" && source[index + 1] === "\n") index += 1;
      row.push(field);
      if (row.some((cell) => cell.trim() !== "")) rows.push(row);
      row = [];
      field = "";
    } else {
      field += char;
    }
  }

  row.push(field);
  if (row.some((cell) => cell.trim() !== "")) rows.push(row);
  return rows;
}

function validateImportRow(
  raw: Record<string, unknown>,
  line: number,
  categoryKeys: Set<string>,
): { row?: NormalizedImportRow; error?: string } {
  const name = String(rawField(raw, "name") ?? "").trim();
  const brand = String(rawField(raw, "brand") ?? "").trim();
  const category = String(rawField(raw, "category") ?? "").trim();
  const condition = String(rawField(raw, "condition") ?? "").trim();
  const slug = slugify(String(rawField(raw, "slug") || name));

  if (!name) return { error: `Line ${line}: product name is required.` };
  if (!slug) return { error: `Line ${line}: could not build a slug.` };
  if (!brand) return { error: `Line ${line}: brand is required.` };
  if (!categoryKeys.has(category)) {
    return { error: `Line ${line}: category "${category}" is not valid. Use one of: ${[...categoryKeys].join(", ")}.` };
  }
  if (!CONDITIONS.includes(condition as (typeof CONDITIONS)[number])) {
    return { error: `Line ${line}: condition must be Like New, Excellent, Good or Fair.` };
  }

  const price = csvNumber(String(rawField(raw, "price") ?? ""));
  const stock = csvNumber(String(rawField(raw, "stock") ?? ""));
  const costPrice = csvNumber(String(rawField(raw, "costPrice") ?? ""));
  const oldPrice = csvNumber(String(rawField(raw, "oldPrice") ?? ""));
  const status = String(rawField(raw, "status") ?? "active").trim().toLowerCase() || "active";

  if (price <= 0) return { error: `Line ${line}: price must be greater than zero.` };
  if (stock < 0) return { error: `Line ${line}: stock cannot be negative.` };
  if (!["active", "draft", "sold"].includes(status)) {
    return { error: `Line ${line}: status must be active, draft or sold.` };
  }

  return {
    row: {
      slug,
      name,
      brand,
      category,
      condition,
      price,
      oldPrice: oldPrice > 0 ? oldPrice : null,
      costPrice: Math.max(0, costPrice),
      stock: Math.max(0, stock),
      storage: String(rawField(raw, "storage") ?? "").trim() || null,
      color: String(rawField(raw, "color") ?? rawField(raw, "colour") ?? "").trim() || null,
      battery: String(rawField(raw, "battery") ?? "").trim() || null,
      processor: String(rawField(raw, "processor") ?? "").trim().slice(0, 80) || null,
      ram: String(rawField(raw, "ram") ?? "").trim().slice(0, 40) || null,
      graphics: String(rawField(raw, "graphics") ?? "").trim().slice(0, 80) || null,
      screen: String(rawField(raw, "screen") ?? "").trim().slice(0, 60) || null,
      description: String(rawField(raw, "description") ?? "").trim(),
      features: csvList(rawField(raw, "features"), 40),
      images: csvList(rawField(raw, "images"), MAX_IMAGES),
      status,
      featured: csvBoolean(String(rawField(raw, "featured") ?? "")),
    },
  };
}

async function stageImport(rows: NormalizedImportRow[]): Promise<ProductImportState> {
  const existing = await prisma.product.findMany({
    where: { slug: { in: rows.map((row) => row.slug) } },
    select: { slug: true },
  });
  const existingSlugs = new Set(existing.map((row) => row.slug));
  const seen = new Set<string>();
  const errors: string[] = [];
  const previewRows: ProductImportPreviewRow[] = [];

  rows.forEach((row, index) => {
    if (seen.has(row.slug)) {
      errors.push(`Line ${index + 2}: duplicate slug "${row.slug}" in this file.`);
      return;
    }
    seen.add(row.slug);
    previewRows.push({
      line: index + 2,
      slug: row.slug,
      name: row.name,
      category: row.category,
      price: row.price,
      stock: row.stock,
      status: row.status,
      mode: existingSlugs.has(row.slug) ? "update" : "create",
    });
  });

  return {
    preview: {
      rows: previewRows,
      errors,
      creates: previewRows.filter((row) => row.mode === "create").length,
      updates: previewRows.filter((row) => row.mode === "update").length,
      total: previewRows.length,
      payload: JSON.stringify(rows),
    },
  };
}

export async function importProducts(
  _prev: ProductImportState,
  formData: FormData,
): Promise<ProductImportState> {
  const admin = await requirePermission("products");
  const mode = str(formData, "mode");
  const categoryKeys = new Set((await getCategories()).map((category) => category.key));

  if (mode === "commit") {
    let rawRows: unknown;
    try {
      rawRows = JSON.parse(str(formData, "payload"));
    } catch {
      return { error: "Could not read the import preview. Please upload the file again." };
    }
    if (!Array.isArray(rawRows) || rawRows.length === 0) {
      return { error: "The import preview is empty. Please upload a CSV file." };
    }
    if (rawRows.length > IMPORT_LIMIT) {
      return { error: `Import at most ${IMPORT_LIMIT} products at a time.` };
    }

    const rows: NormalizedImportRow[] = [];
    for (let index = 0; index < rawRows.length; index += 1) {
      const candidate = rawRows[index];
      if (!candidate || typeof candidate !== "object") {
        return { error: `Line ${index + 2}: invalid product data.` };
      }
      const validated = validateImportRow(candidate as Record<string, unknown>, index + 2, categoryKeys);
      if (!validated.row) return { error: validated.error ?? "The import contains invalid data." };
      rows.push(validated.row);
    }

    const existing = await prisma.product.findMany({
      where: { slug: { in: rows.map((row) => row.slug) } },
      select: { id: true, slug: true, stock: true },
    });
    const existingBySlug = new Map(existing.map((row) => [row.slug, row]));

    let created = 0;
    let updated = 0;

    await prisma.$transaction(async (tx) => {
      for (const row of rows) {
        const current = existingBySlug.get(row.slug);
        const data = {
          name: row.name,
          brand: row.brand,
          category: row.category,
          condition: row.condition,
          price: row.price,
          oldPrice: row.oldPrice,
          costPrice: row.costPrice,
          stock: row.stock,
          storage: row.storage,
          color: row.color,
          battery: row.battery,
          processor: row.processor,
          ram: row.ram,
          graphics: row.graphics,
          screen: row.screen,
          description: row.description,
          features: JSON.stringify(row.features),
          images: JSON.stringify(row.images),
          status: row.status,
          featured: row.featured,
        };

        if (current) {
          await tx.product.update({
            where: { id: current.id },
            data: {
              ...data,
              ...(current.stock === 0 && row.stock > 0 ? { stockedAt: new Date() } : {}),
            },
          });
          if (current.stock !== row.stock) {
            await logStockMovement(tx, {
              productId: current.id,
              productName: row.name,
              type: "adjustment",
              qty: row.stock - current.stock,
              unitCost: row.costPrice,
              reference: "Catalogue import",
              note: "Stock changed by CSV import",
              actor: admin,
            });
          }
          updated += 1;
        } else {
          const product = await tx.product.create({ data: { ...data, slug: row.slug } });
          if (row.stock > 0) {
            await logStockMovement(tx, {
              productId: product.id,
              productName: row.name,
              type: "intake",
              qty: row.stock,
              unitCost: row.costPrice,
              reference: "Catalogue import",
              note: "Initial stock from CSV import",
              actor: admin,
            });
          }
          created += 1;
        }
      }
    });

    await logActivity({
      actor: admin,
      action: "product.imported",
      entityType: "product",
      entityId: "catalogue-import",
      summary: `Catalogue CSV imported — ${created} created, ${updated} updated`,
      meta: { created, updated },
    });

    revalidatePath("/admin/products");
    revalidatePath("/admin/inventory");
    revalidatePath("/shop");
    revalidatePath("/");

    return { done: { created, updated, total: created + updated } };
  }

  const file = formData.get("file");
  if (!file || typeof file === "string" || typeof (file as File).text !== "function") {
    return { error: "Choose a CSV file to import." };
  }
  const upload = file as File;
  if (upload.size === 0) return { error: "The selected file is empty." };
  if (upload.size > IMPORT_BYTES) return { error: "The CSV file must be smaller than 1 MB." };

  const text = await upload.text();
  const table = parseCsv(text);
  if (table.length < 2) return { error: "The CSV needs a header row and at least one product." };
  if (table.length - 1 > IMPORT_LIMIT) {
    return { error: `Import at most ${IMPORT_LIMIT} products at a time.` };
  }

  const headers = table[0].map(normalizeHeader);
  const headerIndex = new Map(headers.map((header, index) => [header, index]));
  const required = ["name", "brand", "category", "condition", "price", "stock"];
  const missing = required.filter((header) => !headerIndex.has(header));
  if (missing.length) {
    return { error: `Missing required column${missing.length === 1 ? "" : "s"}: ${missing.join(", ")}.` };
  }

  const rows: NormalizedImportRow[] = [];
  const errors: string[] = [];
  for (let line = 1; line < table.length; line += 1) {
    const values = table[line];
    const raw: Record<string, string> = {};
    for (const [header, index] of headerIndex) {
      raw[header] = values[index] ?? "";
    }
    const validated = validateImportRow(raw, line + 1, categoryKeys);
    if (validated.row) rows.push(validated.row);
    else if (validated.error) errors.push(validated.error);
  }

  if (rows.length === 0 && errors.length === 0) return { error: "No product rows were found in the file." };

  if (errors.length > 0) {
    return {
      preview: {
        rows: rows.map((row, index) => ({
          line: index + 2,
          slug: row.slug,
          name: row.name,
          category: row.category,
          price: row.price,
          stock: row.stock,
          status: row.status,
          mode: "create" as const,
        })),
        errors,
        creates: 0,
        updates: 0,
        total: rows.length,
        payload: "[]",
      },
    };
  }

  return stageImport(rows);
}
