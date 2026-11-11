"use client";

import { createContext, useCallback, useContext } from "react";
import { categoryLabelIn, DEFAULT_CATEGORIES, type CategoryInfo } from "@/lib/category-list";
import { useCopy } from "@/i18n/provider";

const CategoriesContext = createContext<CategoryInfo[]>(DEFAULT_CATEGORIES);

/** Hands the storefront's category list (from the database) to client components. */
export function CategoriesProvider({ categories, children }: { categories: CategoryInfo[]; children: React.ReactNode }) {
  return <CategoriesContext.Provider value={categories}>{children}</CategoriesContext.Provider>;
}

export function useCategories(): CategoryInfo[] {
  return useContext(CategoriesContext);
}

/** (key) → the category's name in the page's language. */
export function useCategoryLabel(): (key: string) => string {
  const categories = useCategories();
  const { locale } = useCopy();
  return useCallback((key: string) => categoryLabelIn(categories, key, locale), [categories, locale]);
}
