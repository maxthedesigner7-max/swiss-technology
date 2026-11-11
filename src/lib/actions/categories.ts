"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { logActivity } from "@/lib/activity";
import { requirePermission } from "@/lib/auth";
import { getCategories } from "@/lib/categories";
import { categoryKeyFromName } from "@/lib/category-list";
import { prisma } from "@/lib/db";

const NAME_MAX = 60;
const IMAGE_MAX = 500;

function str(formData: FormData, key: string): string {
  return String(formData.get(key) ?? "").trim();
}

function back(params: Record<string, string>): never {
  redirect(`/admin/categories?${new URLSearchParams(params)}`);
}

/** Category names and tiles show across the whole storefront. */
function refreshStorefront() {
  revalidatePath("/", "layout");
}

/** Only our own uploads or https images — never javascript: or data: URLs. */
function cleanImage(value: string): string | null {
  if (!value) return null;
  if (value.length > IMAGE_MAX) return null;
  if (value.startsWith("/") && !value.startsWith("//")) return value;
  if (/^https:\/\/[^\s"'<>]+$/i.test(value)) return value;
  return null;
}

export async function createCategory(formData: FormData): Promise<void> {
  const actor = await requirePermission("products");
  await getCategories(); // make sure the default set exists before adding to it

  const name = str(formData, "name");
  const nameAr = str(formData, "nameAr") || null;
  if (name.length < 2 || name.length > NAME_MAX) back({ error: `Enter an English name of 2–${NAME_MAX} characters.` });
  if (nameAr && nameAr.length > NAME_MAX) back({ error: `Keep the Arabic name under ${NAME_MAX} characters.` });

  const key = categoryKeyFromName(name);
  if (!key) back({ error: "Use letters or numbers in the English name — it also becomes the web address." });
  if (await prisma.category.findUnique({ where: { key } })) {
    back({ error: `A category with the address "${key}" already exists.` });
  }

  const last = await prisma.category.findFirst({ orderBy: { sortOrder: "desc" }, select: { sortOrder: true } });
  const created = await prisma.category.create({
    data: {
      key,
      name,
      nameAr,
      visible: formData.get("visible") === "on",
      showOnHome: formData.get("showOnHome") === "on",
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
  refreshStorefront();
  back({ saved: name });
}

export async function updateCategory(formData: FormData): Promise<void> {
  const actor = await requirePermission("products");
  const id = str(formData, "id");
  const name = str(formData, "name");
  const nameAr = str(formData, "nameAr") || null;
  const rawImage = str(formData, "image");
  const image = cleanImage(rawImage);

  if (name.length < 2 || name.length > NAME_MAX) back({ error: `Enter an English name of 2–${NAME_MAX} characters.` });
  if (nameAr && nameAr.length > NAME_MAX) back({ error: `Keep the Arabic name under ${NAME_MAX} characters.` });
  if (rawImage && !image) back({ error: "The tile photo must be an uploaded image or an https:// link." });

  const updated = await prisma.category
    .update({
      where: { id },
      data: {
        name,
        nameAr,
        image,
        visible: formData.get("visible") === "on",
        showOnHome: formData.get("showOnHome") === "on",
      },
    })
    .catch(() => null);
  if (!updated) back({ error: "That category no longer exists." });

  await logActivity({
    actor,
    action: "category.updated",
    entityType: "settings",
    entityId: id,
    summary: `Category updated: ${name}${updated.visible ? "" : " (hidden)"}`,
  });
  refreshStorefront();
  back({ saved: name });
}

export async function moveCategory(formData: FormData): Promise<void> {
  await requirePermission("products");
  const id = str(formData, "id");
  const direction = str(formData, "direction") === "up" ? -1 : 1;

  const rows = await prisma.category.findMany({
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    select: { id: true },
  });
  const from = rows.findIndex((row) => row.id === id);
  const to = from + direction;
  if (from < 0 || to < 0 || to >= rows.length) back({});

  const order = rows.map((row) => row.id);
  [order[from], order[to]] = [order[to], order[from]];
  await prisma.$transaction(
    order.map((categoryId, index) => prisma.category.update({ where: { id: categoryId }, data: { sortOrder: index } })),
  );

  refreshStorefront();
  back({});
}

export async function deleteCategory(formData: FormData): Promise<void> {
  const actor = await requirePermission("products");
  const id = str(formData, "id");

  const category = await prisma.category.findUnique({ where: { id } });
  if (!category) back({ error: "That category no longer exists." });

  const [inUse, total] = await Promise.all([
    prisma.product.count({ where: { category: category.key } }),
    prisma.category.count(),
  ]);
  if (inUse > 0) {
    back({
      error: `"${category.name}" still has ${inUse} product${inUse === 1 ? "" : "s"}. Move them to another category first (Products → select → Change category), or hide the category instead.`,
    });
  }
  if (total <= 1) back({ error: "The shop needs at least one category." });

  await prisma.category.delete({ where: { id } });
  await logActivity({
    actor,
    action: "category.deleted",
    entityType: "settings",
    entityId: id,
    summary: `Category deleted: ${category.name}`,
  });
  refreshStorefront();
  back({ deleted: category.name });
}
