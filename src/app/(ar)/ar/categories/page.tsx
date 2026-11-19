import type { Metadata } from "next";
import { CategoriesView } from "@/components/store/categories-view";
import { alternatesFor } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "كل الفئات",
  description: "جميع فئات الأجهزة المستعملة والمعتمدة التي نبيعها، مع عدد الأجهزة في كل فئة وأقل سعر فيها.",
  alternates: alternatesFor("/categories", "ar"),
};

export default function ArabicCategoriesPage() {
  return <CategoriesView locale="ar" />;
}
