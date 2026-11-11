import "server-only";

import { cache } from "react";
import { prisma } from "@/lib/db";
import { categoryLabelIn, DEFAULT_CATEGORIES, type CategoryInfo } from "@/lib/category-list";

export type { CategoryInfo } from "@/lib/category-list";

/**
 * Every category in display order, hidden ones included. A database without
 * any categories yet is given the default set. If the table can't be read
 * (e.g. a deploy before its migration), the defaults are used so the shop
 * still renders. Cached per request.
 */
export const getCategories = cache(async (): Promise<CategoryInfo[]> => {
  try {
    let rows = await prisma.category.findMany({ orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] });
    if (rows.length === 0) {
      await prisma.$transaction(
        DEFAULT_CATEGORIES.map((category, index) =>
          prisma.category.upsert({
            where: { key: category.key },
            create: { ...category, sortOrder: index },
            update: {},
          }),
        ),
      );
      rows = await prisma.category.findMany({ orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] });
    }
    return rows.map(({ key, name, nameAr, visible, showOnHome, image }) => ({
      key,
      name,
      nameAr,
      visible,
      showOnHome,
      image,
    }));
  } catch (error) {
    console.error("[categories] falling back to defaults", error);
    return DEFAULT_CATEGORIES;
  }
});

/** Categories customers can see (shop filters, footer). */
export async function getVisibleCategories(): Promise<CategoryInfo[]> {
  return (await getCategories()).filter((category) => category.visible);
}

export async function isCategoryKey(key: string): Promise<boolean> {
  return (await getCategories()).some((category) => category.key === key);
}

/** A label function bound to the current category list. */
export async function categoryLabeler(locale: string = "en"): Promise<(key: string) => string> {
  const categories = await getCategories();
  return (key) => categoryLabelIn(categories, key, locale);
}
