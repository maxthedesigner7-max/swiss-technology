"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { logActivity } from "@/lib/activity";
import { requirePermission } from "@/lib/auth";
import { getCategories } from "@/lib/categories";
import {
  categoryKeyFromName,
  clampCategoryHomeLimit,
  cleanCategoryIcon,
  cleanCategoryImage,
} from "@/lib/category-list";
import { prisma } from "@/lib/db";
import { revalidateStorefront } from "@/lib/revalidate";

const NAME_MAX = 60;
const BADGE_MAX = 24;
const DESC_MAX = 280;

function str(formData: FormData, key: string): string {
  return String(formData.get(key) ?? "").trim();
}

function back(params: Record<string, string>): never {
  redirect(`/admin/categories?${new URLSearchParams(params)}`);
}

/** Category names, icons, sections and tiles show across the whole storefront. */
function refreshStorefront(...keys: (string | undefined)[]) {
  revalidateStorefront({ layout: true });
  revalidatePath("/categories");
  revalidatePath("/ar/categories");
  revalidatePath("/admin/categories");
  for (const key of keys) {
    if (!key) continue;
    revalidatePath(`/category/${encodeURIComponent(key)}`);
    revalidatePath(`/ar/category/${encodeURIComponent(key)}`);
  }
}

export async function createCategory(formData: FormData): Promise<void> {
  const actor = await requirePermission("products");
  await getCategories(); // make sure the default set exists before adding to it

  const name = str(formData, "name");
  const nameAr = str(formData, "nameAr") || null;
  const rawKey = str(formData, "key");
  const rawImage = str(formData, "image");
  const image = cleanCategoryImage(rawImage);
  const icon = cleanCategoryIcon(str(formData, "icon"));
  const badge = str(formData, "badge") || null;
  const badgeAr = str(formData, "badgeAr") || null;
  const description = str(formData, "description") || null;
  const descriptionAr = str(formData, "descriptionAr") || null;

  if (name.length < 2 || name.length > NAME_MAX) back({ error: `Enter an English name of 2–${NAME_MAX} characters.` });
  if (nameAr && nameAr.length > NAME_MAX) back({ error: `Keep the Arabic name under ${NAME_MAX} characters.` });
  if (rawImage && !image) back({ error: "The tile photo must be an uploaded image or an https:// link." });
  if (badge && badge.length > BADGE_MAX) back({ error: `Keep the English badge under ${BADGE_MAX} characters.` });
  if (badgeAr && badgeAr.length > BADGE_MAX) back({ error: `Keep the Arabic badge under ${BADGE_MAX} characters.` });
  if (description && description.length > DESC_MAX) {
    back({ error: `Keep the English description under ${DESC_MAX} characters.` });
  }
  if (descriptionAr && descriptionAr.length > DESC_MAX) {
    back({ error: `Keep the Arabic description under ${DESC_MAX} characters.` });
  }

  const key = categoryKeyFromName(rawKey || name);
  if (!key) back({ error: "Use letters or numbers in the URL slug or English name." });
  if (await prisma.category.findUnique({ where: { key } })) {
    back({ error: `A category with the address "${key}" already exists.` });
  }

  const last = await prisma.category.findFirst({ orderBy: { sortOrder: "desc" }, select: { sortOrder: true } });
  const created = await prisma.category.create({
    data: {
      key,
      name,
      nameAr,
      icon,
      badge,
      badgeAr,
      description,
      descriptionAr,
      image,
      visible: formData.get("visible") === "on",
      showOnHome: formData.get("showOnHome") === "on",
      showInFooter: formData.get("showInFooter") === "on",
      showHomeSection: formData.get("showHomeSection") === "on",
      homeLimit: clampCategoryHomeLimit(str(formData, "homeLimit")),
      sortOrder: (last?.sortOrder ?? -1) + 1,
    },
  });

  await logActivity({
    actor,
    action: "category.created",
    entityType: "settings",
    entityId: created.id,
    summary: `Category added: ${name}`,
  });
  refreshStorefront(created.key);
  back({ saved: name });
}

export async function updateCategory(formData: FormData): Promise<void> {
  const actor = await requirePermission("products");
  const id = str(formData, "id");
  const name = str(formData, "name");
  const nameAr = str(formData, "nameAr") || null;
  const rawKey = str(formData, "key");
  const rawImage = str(formData, "image");
  const image = cleanCategoryImage(rawImage);
  const icon = cleanCategoryIcon(str(formData, "icon"));
  const badge = str(formData, "badge") || null;
  const badgeAr = str(formData, "badgeAr") || null;
  const description = str(formData, "description") || null;
  const descriptionAr = str(formData, "descriptionAr") || null;

  if (name.length < 2 || name.length > NAME_MAX) back({ error: `Enter an English name of 2–${NAME_MAX} characters.` });
  if (nameAr && nameAr.length > NAME_MAX) back({ error: `Keep the Arabic name under ${NAME_MAX} characters.` });
  if (rawImage && !image) back({ error: "The tile photo must be an uploaded image or an https:// link." });
  if (badge && badge.length > BADGE_MAX) back({ error: `Keep the English badge under ${BADGE_MAX} characters.` });
  if (badgeAr && badgeAr.length > BADGE_MAX) back({ error: `Keep the Arabic badge under ${BADGE_MAX} characters.` });
  if (description && description.length > DESC_MAX) {
    back({ error: `Keep the English description under ${DESC_MAX} characters.` });
  }
  if (descriptionAr && descriptionAr.length > DESC_MAX) {
    back({ error: `Keep the Arabic description under ${DESC_MAX} characters.` });
  }

  const existing = await prisma.category.findUnique({ where: { id } });
  if (!existing) back({ error: "That category no longer exists." });

  const nextKey = rawKey ? categoryKeyFromName(rawKey) : existing.key;
  if (!nextKey) back({ error: "Use letters or numbers in the URL slug." });
  if (nextKey !== existing.key) {
    const clash = await prisma.category.findUnique({ where: { key: nextKey }, select: { id: true } });
    if (clash && clash.id !== id) {
      back({ error: `Another category already uses the address "${nextKey}".` });
    }
  }

  const data = {
    key: nextKey,
    name,
    nameAr,
    icon,
    badge,
    badgeAr,
    description,
    descriptionAr,
    image,
    visible: formData.get("visible") === "on",
    showOnHome: formData.get("showOnHome") === "on",
    showInFooter: formData.get("showInFooter") === "on",
    showHomeSection: formData.get("showHomeSection") === "on",
    homeLimit: clampCategoryHomeLimit(str(formData, "homeLimit")),
  };

  const updated = await prisma.$transaction(async (tx) => {
    const row = await tx.category.update({ where: { id }, data });
    if (nextKey !== existing.key) {
      await tx.product.updateMany({ where: { category: existing.key }, data: { category: nextKey } });
    }
    return row;
  });

  await logActivity({
    actor,
    action: "category.updated",
    entityType: "settings",
    entityId: id,
    summary: `Category updated: ${name}${updated.visible ? "" : " (hidden)"}${nextKey !== existing.key ? ` (${existing.key} → ${nextKey})` : ""}`,
  });
  refreshStorefront(existing.key, updated.key);
  back({ saved: name });
}

export async function moveCategory(formData: FormData): Promise<void> {
  await requirePermission("products");
  const id = str(formData, "id");
  const direction = str(formData, "direction");

  const rows = await prisma.category.findMany({
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    select: { id: true },
  });
  const from = rows.findIndex((row) => row.id === id);
  if (from < 0) back({});

  const order = rows.map((row) => row.id);
  if (direction === "top") {
    if (from === 0) back({});
    order.splice(from, 1);
    order.unshift(id);
  } else if (direction === "bottom") {
    if (from === rows.length - 1) back({});
    order.splice(from, 1);
    order.push(id);
  } else {
    const delta = direction === "up" ? -1 : 1;
    const to = from + delta;
    if (to < 0 || to >= rows.length) back({});
    [order[from], order[to]] = [order[to], order[from]];
  }

  await prisma.$transaction(
    order.map((categoryId, index) => prisma.category.update({ where: { id: categoryId }, data: { sortOrder: index } })),
  );

  refreshStorefront();
  back({});
}

export async function deleteCategory(formData: FormData): Promise<void> {
  const actor = await requirePermission("products");
  const id = str(formData, "id");
  const reassignTo = str(formData, "reassignTo");

  const category = await prisma.category.findUnique({ where: { id } });
  if (!category) back({ error: "That category no longer exists." });

  const [inUse, total] = await Promise.all([
    prisma.product.count({ where: { category: category.key } }),
    prisma.category.count(),
  ]);
  if (total <= 1) back({ error: "The shop needs at least one category." });

  if (inUse > 0) {
    if (!reassignTo) {
      back({
        error: `"${category.name}" still has ${inUse} product${inUse === 1 ? "" : "s"}. Pick a category to move them to first, or hide the category instead.`,
      });
    }
    if (reassignTo === category.key) {
      back({ error: "Choose a different category to move the products into." });
    }
    const target = await prisma.category.findUnique({ where: { key: reassignTo } });
    if (!target) {
      back({ error: "The target category for moving products no longer exists." });
    }

    await prisma.$transaction(async (tx) => {
      await tx.product.updateMany({ where: { category: category.key }, data: { category: target.key } });
      await tx.category.delete({ where: { id } });
    });

    await logActivity({
      actor,
      action: "category.deleted",
      entityType: "settings",
      entityId: id,
      summary: `Category deleted: ${category.name} (${inUse} product${inUse === 1 ? "" : "s"} moved to ${target.name})`,
    });
    refreshStorefront(category.key, target.key);
    back({ deleted: category.name });
  }

  await prisma.category.delete({ where: { id } });
  await logActivity({
    actor,
    action: "category.deleted",
    entityType: "settings",
    entityId: id,
    summary: `Category deleted: ${category.name}`,
  });
  refreshStorefront(category.key);
  back({ deleted: category.name });
}
