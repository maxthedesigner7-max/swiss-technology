import Link from "next/link";
import { categoryIcon } from "@/components/icons";
import { StaticImage } from "@/components/static-image";
import type { Copy } from "@/i18n/copy";
import { categoryHref } from "@/lib/category-list";
import { formatAED } from "@/lib/format";
import type { MenuCategory } from "@/lib/store-menu";

function fill(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? ""));
}

/** "1 device" / "21 devices". */
function devicesLabel(t: Copy["store"], n: number): string {
  return fill(n === 1 ? t.device : t.devices, { n });
}

/**
 * Category tiles: the category's photo, its name, how many devices it has and
 * the lowest price. `home` is the compact row on the home page (3 × 2 on
 * phones, the device count left out there); `page` is the all-categories page,
 * with bigger tiles and the count always shown.
 */
export function CategoryTileGrid({
  copy,
  categories,
  label,
  variant = "home",
}: {
  copy: Copy;
  categories: MenuCategory[];
  label: (key: string) => string;
  variant?: "home" | "page";
}) {
  const t = copy.store;
  const page = variant === "page";
  const ar = copy.locale === "ar";
  return (
    <ul className={page ? "mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4" : "mt-3 grid grid-cols-3 gap-2 sm:mt-5 sm:gap-4 lg:grid-cols-6"}>
      {categories.map((category) => {
        const badge = ar ? category.badgeAr || category.badge : category.badge;
        const description = ar ? category.descriptionAr || category.description : category.description;
        const Icon = categoryIcon(category.key, "", category.icon);
        return (
          <li key={category.key} className="min-w-0">
            <Link
              prefetch={false}
              href={categoryHref(copy.base, category.key)}
              className="group flex h-full flex-col overflow-hidden rounded-xl bg-surface ring-1 ring-transparent transition-shadow hover:ring-ink/15"
            >
              <span className="relative block aspect-[4/3] overflow-hidden bg-line">
                {category.image ? (
                  <StaticImage
                    src={category.image}
                    alt=""
                    fill
                    sizes={page ? "(max-width: 639px) 50vw, (max-width: 1023px) 33vw, 300px" : "(max-width: 1024px) 33vw, 210px"}
                    className="object-cover transition-transform duration-700 ease-[var(--ease-out)] group-hover:scale-[1.06]"
                  />
                ) : (
                  <span className="grid h-full w-full place-items-center bg-surface text-brand/70">
                    <Icon className="h-9 w-9" />
                  </span>
                )}
                {badge && (
                  <span className="absolute start-2 top-2 rounded-full bg-brand px-2 py-0.5 text-[10px] font-bold text-white shadow-sm">
                    {badge}
                  </span>
                )}
              </span>
              <span className={page ? "block px-3 pb-3.5 pt-2 sm:px-4" : "block px-2 pb-2.5 pt-1.5 sm:px-3 sm:pb-3 sm:pt-2"}>
                <span
                  className={`block font-extrabold leading-tight text-ink [overflow-wrap:anywhere] ${page ? "text-sm sm:text-base" : "text-[13px] sm:text-[15px]"}`}
                >
                  {label(category.key)}
                </span>
                <span className="mt-0.5 block text-xs leading-snug text-muted">
                  <span className={page ? undefined : "hidden sm:inline"}>
                    {devicesLabel(t, category.count)}
                    {category.fromPrice !== null ? " · " : ""}
                  </span>
                  {category.fromPrice !== null && fill(t.fromPrice, { price: formatAED(category.fromPrice) })}
                </span>
                {page && description && (
                  <span className="mt-1 line-clamp-2 block text-xs leading-relaxed text-faint">
                    {description}
                  </span>
                )}
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
