import Link from "next/link";
import { CategoryTileGrid } from "@/components/store/category-tiles";
import { dictionaries, type Copy, type Locale } from "@/i18n/copy";
import { getCategories } from "@/lib/categories";
import { categoryLabelIn } from "@/lib/category-list";
import { getAllActiveProducts } from "@/lib/queries";
import { buildMenu } from "@/lib/store-menu";

/**
 * "All categories": every category that has devices to buy, as tiles, whether
 * or not it is chosen for the home page's row. Reached from "View all
 * categories" (home page and menus). Shared by the English and Arabic storefronts.
 */
export async function CategoriesView({ locale }: { locale: Locale }) {
  const copy = dictionaries[locale] as unknown as Copy;
  const t = copy.store;
  const base = copy.base;
  const [products, categories] = await Promise.all([getAllActiveProducts(), getCategories()]);
  const menu = buildMenu(products, categories).filter((category) => category.count > 0);
  const label = (key: string) => categoryLabelIn(categories, key, locale);
  const devices = menu.reduce((sum, category) => sum + category.count, 0);

  return (
    <div className="container-page pb-10 pt-4 sm:pb-14">
      <nav className="flex flex-wrap items-center gap-1.5 text-[13px] text-muted max-sm:hidden" aria-label="Breadcrumb">
        <Link href={`${base}/`} className="py-1 transition hover:text-brand">
          {copy.nav.home}
        </Link>
        <span aria-hidden="true">/</span>
        <span className="text-brand">{t.allCategoriesTitle}</span>
      </nav>
      <h1 className="text-2xl font-normal text-ink max-sm:pt-4 sm:mt-3 sm:text-[28px]">
        {t.allCategoriesTitle} <span className="text-faint">({menu.length})</span>
      </h1>
      <p className="mt-1 max-w-3xl text-sm text-muted">{t.allCategoriesIntro}</p>

      {menu.length > 0 ? <CategoryTileGrid copy={copy} categories={menu} label={label} variant="page" /> : <p className="mt-6 text-sm text-muted">{t.menuEmpty}</p>}

      <div className="mt-8">
        <Link prefetch={false} href={`${base}/shop`} className="btn btn-outline">
          {t.browseAllDevices}
          {devices > 0 && <span className="text-faint">({devices})</span>}
        </Link>
      </div>
    </div>
  );
}
