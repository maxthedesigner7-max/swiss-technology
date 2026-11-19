import type { Metadata } from "next";
import { CategoriesView } from "@/components/store/categories-view";
import { alternatesFor } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "All categories",
  description: "Every category of certified pre-owned devices we sell, with how many devices each has and the lowest price.",
  alternates: alternatesFor("/categories", "en"),
};

export default function CategoriesPage() {
  return <CategoriesView locale="en" />;
}
