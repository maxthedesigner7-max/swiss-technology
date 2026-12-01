"use client";

import Image from "@/components/image";
import Link from "next/link";
import { useState } from "react";
import { CategoryIconPicker } from "@/components/admin/category-icon-picker";
import { CategoryImageField } from "@/components/admin/category-image-field";
import { ConfirmButton } from "@/components/admin/form-controls";
import { categoryIcon, ExternalLinkIcon, PlusIcon, SearchIcon, TrashIcon } from "@/components/icons";
import { createCategory, deleteCategory, moveCategory, updateCategory } from "@/lib/actions/categories";
import {
  CATEGORY_HOME_LIMIT_DEFAULT,
  CATEGORY_HOME_LIMIT_MAX,
  CATEGORY_HOME_LIMIT_MIN,
  categoryKeyFromName,
  TECH_CATEGORY_PRESETS,
  type CategoryPreset,
} from "@/lib/category-list";

export type AdminCategoryRow = {
  id: string;
  key: string;
  name: string;
  nameAr: string | null;
  icon: string | null;
  description: string | null;
  descriptionAr: string | null;
  badge: string | null;
  badgeAr: string | null;
  visible: boolean;
  showOnHome: boolean;
  showInFooter: boolean;
  showHomeSection: boolean;
  homeLimit: number;
  image: string | null;
};

function Check({
  name,
  defaultChecked,
  checked,
  onChange,
  label,
  hint,
}: {
  name: string;
  defaultChecked?: boolean;
  checked?: boolean;
  onChange?: (checked: boolean) => void;
  label: string;
  hint?: string;
}) {
  return (
    <label className="flex cursor-pointer items-start gap-2 text-sm text-ink" title={hint}>
      <input
        type="checkbox"
        name={name}
        defaultChecked={onChange ? undefined : defaultChecked}
        checked={onChange ? checked : undefined}
        onChange={onChange ? (event) => onChange(event.target.checked) : undefined}
        className="mt-0.5 h-4 w-4 shrink-0 accent-[#f10e0e]"
      />
      <span>{label}</span>
    </label>
  );
}

/** Add a new category section (with quick tech-store starters and full customization). */
export function CategoryCreateCard({ existingKeys }: { existingKeys: string[] }) {
  const existing = new Set(existingKeys);
  const [name, setName] = useState("");
  const [nameAr, setNameAr] = useState("");
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [icon, setIcon] = useState("");
  const [badge, setBadge] = useState("");
  const [badgeAr, setBadgeAr] = useState("");
  const [description, setDescription] = useState("");
  const [descriptionAr, setDescriptionAr] = useState("");
  const [showMore, setShowMore] = useState(false);
  const [showHomeSection, setShowHomeSection] = useState(false);

  const effectiveSlug = slugTouched ? slug : categoryKeyFromName(name);

  function applyPreset(preset: CategoryPreset) {
    setName(preset.name);
    setNameAr(preset.nameAr);
    setSlug(preset.key);
    setSlugTouched(true);
    setIcon(preset.icon);
    setDescription(preset.description);
    setDescriptionAr(preset.descriptionAr);
    setShowHomeSection(true);
    setShowMore(true);
  }

  return (
    <section className="card p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-ink">Add a category section</h2>
          <p className="mt-0.5 text-xs text-muted">
            Create sections like Computer Accessories, Chargers, or Mobile Parts, or start from a tech preset below.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowMore((prev) => !prev)}
          className="text-xs font-semibold text-brand hover:underline"
        >
          {showMore ? "Hide extra customization" : "Customize icon, photo, badge & description"}
        </button>
      </div>

      {/* One-click tech-store starters */}
      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-faint">Quick starters:</span>
        {TECH_CATEGORY_PRESETS.map((preset) => {
          const added = existing.has(preset.key);
          return (
            <button
              key={preset.key}
              type="button"
              onClick={() => applyPreset(preset)}
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium transition ${
                added
                  ? "border-line bg-surface text-faint hover:text-ink"
                  : "border-line bg-white text-ink-soft hover:border-brand hover:text-brand"
              }`}
              title={added ? "Already in your catalogue — click to prefill with a variation" : `Prefill ${preset.name}`}
            >
              <PlusIcon className="h-3 w-3" />
              {preset.name}
              {added && <span className="text-[10px] text-faint">(exists)</span>}
            </button>
          );
        })}
      </div>

      <form action={createCategory} className="mt-4 space-y-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-[1fr_1fr_0.9fr_auto] md:items-end">
          <div>
            <label className="label" htmlFor="new-name">Name (English)</label>
            <input
              id="new-name"
              name="name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              className="field"
              placeholder="e.g. Computer Accessories"
              maxLength={60}
              required
            />
          </div>
          <div>
            <label className="label" htmlFor="new-name-ar">Name (Arabic)</label>
            <input
              id="new-name-ar"
              name="nameAr"
              value={nameAr}
              onChange={(event) => setNameAr(event.target.value)}
              className="field"
              placeholder="مثال: إكسسوارات الكمبيوتر"
              maxLength={60}
              dir="rtl"
            />
          </div>
          <div>
            <label className="label" htmlFor="new-key">URL slug</label>
            <input
              id="new-key"
              name="key"
              value={effectiveSlug}
              onChange={(event) => {
                setSlugTouched(true);
                setSlug(event.target.value);
              }}
              className="field font-mono text-xs"
              placeholder="computer-accessories"
              maxLength={50}
            />
          </div>
          <button type="submit" className="btn btn-primary">
            <PlusIcon className="h-4 w-4" />
            Add section
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 rounded-xl border border-line bg-surface/50 px-4 py-3">
          <Check name="visible" defaultChecked label="Show in shop (filters & menu)" />
          <Check name="showInFooter" defaultChecked label="Show in footer" />
          <Check name="showOnHome" defaultChecked label="Show as home tile" />
          <Check
            name="showHomeSection"
            checked={showHomeSection}
            onChange={setShowHomeSection}
            label="Own product section on home page"
          />
          {showHomeSection && (
            <label className="flex items-center gap-2 text-xs text-muted">
              <span>Products to show:</span>
              <input
                type="number"
                name="homeLimit"
                min={CATEGORY_HOME_LIMIT_MIN}
                max={CATEGORY_HOME_LIMIT_MAX}
                defaultValue={CATEGORY_HOME_LIMIT_DEFAULT}
                className="field h-8 w-16 px-2 text-center text-xs"
              />
            </label>
          )}
        </div>

        {showMore && (
          <div className="grid grid-cols-1 gap-4 rounded-xl border border-line bg-surface/30 p-4 sm:grid-cols-2">
            <div>
              <p className="label">Section icon</p>
              <CategoryIconPicker
                name="icon"
                value={icon}
                onChange={setIcon}
                previewKey={effectiveSlug}
                previewName={name}
              />
            </div>
            <div>
              <p className="label">Home tile photo</p>
              <CategoryImageField initial={null} label="Tile photo for new category" />
            </div>
            <div>
              <label className="label" htmlFor="new-badge">Badge (English, optional)</label>
              <input
                id="new-badge"
                name="badge"
                value={badge}
                onChange={(event) => setBadge(event.target.value)}
                className="field"
                placeholder="e.g. New, Hot, Genuine"
                maxLength={24}
              />
            </div>
            <div>
              <label className="label" htmlFor="new-badge-ar">Badge (Arabic, optional)</label>
              <input
                id="new-badge-ar"
                name="badgeAr"
                value={badgeAr}
                onChange={(event) => setBadgeAr(event.target.value)}
                className="field"
                placeholder="مثال: جديد"
                maxLength={24}
                dir="rtl"
              />
            </div>
            <div>
              <label className="label" htmlFor="new-desc">Section description (English, optional)</label>
              <textarea
                id="new-desc"
                name="description"
                rows={2}
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                className="field resize-y"
                placeholder="Shown on the category landing page and home section."
                maxLength={280}
              />
            </div>
            <div>
              <label className="label" htmlFor="new-desc-ar">Section description (Arabic, optional)</label>
              <textarea
                id="new-desc-ar"
                name="descriptionAr"
                rows={2}
                value={descriptionAr}
                onChange={(event) => setDescriptionAr(event.target.value)}
                className="field resize-y"
                placeholder="وصف القسم على المتجر بالعربية"
                maxLength={280}
                dir="rtl"
              />
            </div>
          </div>
        )}
      </form>
    </section>
  );
}

/** Searchable list of all category sections with expand/collapse and inline reassignment on delete. */
export function CategorySectionsList({
  rows,
  totalCounts,
  liveCounts,
}: {
  rows: AdminCategoryRow[];
  totalCounts: Record<string, number>;
  liveCounts: Record<string, number>;
}) {
  const [query, setQuery] = useState("");
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const q = query.trim().toLowerCase();
  const filtered = q
    ? rows.filter(
        (row) =>
          row.name.toLowerCase().includes(q) ||
          (row.nameAr ?? "").toLowerCase().includes(q) ||
          row.key.toLowerCase().includes(q),
      )
    : rows;

  const anyExpanded = filtered.some((row) => expandedIds[row.id]);

  function toggleAll(expand: boolean) {
    const next: Record<string, boolean> = {};
    for (const row of filtered) next[row.id] = expand;
    setExpandedIds(next);
  }

  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative min-w-[220px] flex-1 max-w-sm">
          <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Filter category sections…"
            className="field h-9 pl-9 text-sm"
            aria-label="Filter category sections"
          />
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted">
            Showing {filtered.length} of {rows.length} section{rows.length === 1 ? "" : "s"}
          </span>
          {filtered.length > 0 && (
            <button
              type="button"
              onClick={() => toggleAll(!anyExpanded)}
              className="rounded-lg border border-line bg-white px-3 py-1.5 text-xs font-semibold text-ink-soft transition hover:text-ink"
            >
              {anyExpanded ? "Collapse all" : "Expand all"}
            </button>
          )}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="card p-8 text-center text-sm text-muted">
          No category sections match &ldquo;{query}&rdquo;.
        </div>
      ) : (
        filtered.map((category) => {
          const index = rows.findIndex((entry) => entry.id === category.id);
          const count = totalCounts[category.key] ?? 0;
          const live = liveCounts[category.key] ?? 0;
          const expanded = Boolean(expandedIds[category.id]);
          const deleting = deletingId === category.id;
          const Icon = categoryIcon(category.key, category.name, category.icon);
          const otherCategories = rows.filter((entry) => entry.id !== category.id);

          return (
            <article key={category.id} className={`card overflow-hidden ${category.visible ? "" : "opacity-85"}`}>
              <div className="flex flex-wrap items-center justify-between gap-3 bg-surface/50 px-5 py-3">
                <div className="flex min-w-0 flex-wrap items-center gap-2.5">
                  <span className="font-mono text-xs text-faint">#{index + 1}</span>
                  {category.image ? (
                    <span className="relative h-8 w-10 shrink-0 overflow-hidden rounded-md border border-line bg-white">
                      <Image src={category.image} alt="" fill sizes="40px" className="object-cover" />
                    </span>
                  ) : (
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-brand/10 text-brand">
                      <Icon className="h-4 w-4" />
                    </span>
                  )}
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="truncate text-sm font-semibold text-ink">{category.name}</span>
                      {category.nameAr && (
                        <span className="truncate text-xs text-muted" dir="rtl">
                          ({category.nameAr})
                        </span>
                      )}
                      {category.badge && (
                        <span className="badge bg-brand/10 text-brand ring-1 ring-brand/20">
                          {category.badge}
                        </span>
                      )}
                      {!category.visible && (
                        <span className="badge bg-zinc-100 text-zinc-600 ring-1 ring-zinc-200">Hidden</span>
                      )}
                      {category.visible && category.showOnHome && (
                        <span className="badge bg-sky-50 text-sky-700 ring-1 ring-sky-200">Home tile</span>
                      )}
                      {category.visible && category.showHomeSection && (
                        <span className="badge bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200">
                          Home section
                        </span>
                      )}
                      {category.visible && category.showInFooter && (
                        <span className="badge bg-zinc-100 text-zinc-700 ring-1 ring-zinc-200">Footer</span>
                      )}
                    </div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-muted">
                      <span className="font-mono text-[11px] text-faint">/category/{category.key}</span>
                      <span>·</span>
                      <Link
                        href={`/admin/products?category=${encodeURIComponent(category.key)}`}
                        className="hover:text-brand hover:underline"
                      >
                        {live} live · {count} total product{count === 1 ? "" : "s"}
                      </Link>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedIds((prev) => ({ ...prev, [category.id]: !prev[category.id] }))
                    }
                    className="rounded-lg border border-line bg-white px-3 py-1.5 text-xs font-semibold text-ink transition hover:border-ink/25"
                  >
                    {expanded ? "Done" : "Customize"}
                  </button>
                  <Link
                    href={`/category/${encodeURIComponent(category.key)}`}
                    target="_blank"
                    className="grid h-8 w-8 place-items-center rounded-lg border border-line bg-white text-muted transition hover:text-ink"
                    title="View on storefront"
                    aria-label={`View ${category.name} on storefront`}
                  >
                    <ExternalLinkIcon className="h-3.5 w-3.5" />
                  </Link>
                  <form action={moveCategory}>
                    <input type="hidden" name="id" value={category.id} />
                    <input type="hidden" name="direction" value="up" />
                    <button
                      type="submit"
                      disabled={index === 0}
                      className="grid h-8 w-8 place-items-center rounded-lg border border-line bg-white text-sm text-ink-soft transition hover:text-ink disabled:opacity-30"
                      title="Move up"
                      aria-label={`Move ${category.name} up`}
                    >
                      ↑
                    </button>
                  </form>
                  <form action={moveCategory}>
                    <input type="hidden" name="id" value={category.id} />
                    <input type="hidden" name="direction" value="down" />
                    <button
                      type="submit"
                      disabled={index === rows.length - 1}
                      className="grid h-8 w-8 place-items-center rounded-lg border border-line bg-white text-sm text-ink-soft transition hover:text-ink disabled:opacity-30"
                      title="Move down"
                      aria-label={`Move ${category.name} down`}
                    >
                      ↓
                    </button>
                  </form>
                  {count === 0 ? (
                    <form action={deleteCategory}>
                      <input type="hidden" name="id" value={category.id} />
                      <ConfirmButton
                        message={`Delete the category "${category.name}"? This cannot be undone.`}
                        className="grid h-8 w-8 place-items-center rounded-lg text-muted transition hover:bg-red-50 hover:text-red-600"
                        title="Delete category"
                      >
                        <TrashIcon className="h-4 w-4" />
                      </ConfirmButton>
                    </form>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setDeletingId(deleting ? null : category.id)}
                      className={`grid h-8 w-8 place-items-center rounded-lg transition ${
                        deleting ? "bg-red-50 text-red-600" : "text-muted hover:bg-red-50 hover:text-red-600"
                      }`}
                      title={`Move ${count} product${count === 1 ? "" : "s"} & delete`}
                      aria-label={`Delete ${category.name}`}
                    >
                      <TrashIcon className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>

              {deleting && count > 0 && otherCategories.length > 0 && (
                <form
                  action={deleteCategory}
                  className="flex flex-wrap items-center justify-between gap-3 border-t border-red-200 bg-red-50/70 px-5 py-3 text-sm"
                >
                  <input type="hidden" name="id" value={category.id} />
                  <p className="text-red-800">
                    <strong>{category.name}</strong> has {count} product{count === 1 ? "" : "s"}. Move them to:
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <select name="reassignTo" className="field h-9 w-52 text-xs" defaultValue={otherCategories[0]?.key}>
                      {otherCategories.map((entry) => (
                        <option key={entry.key} value={entry.key}>
                          {entry.name}
                        </option>
                      ))}
                    </select>
                    <button type="submit" className="btn h-9 bg-red-600 px-3 text-xs text-white hover:bg-red-700">
                      Move &amp; delete section
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeletingId(null)}
                      className="btn btn-outline h-9 px-3 text-xs"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}

              {expanded && (
                <CategoryEditForm category={category} />
              )}
            </article>
          );
        })
      )}
    </section>
  );
}

function CategoryEditForm({ category }: { category: AdminCategoryRow }) {
  const [showHomeSection, setShowHomeSection] = useState(category.showHomeSection);

  return (
    <form action={updateCategory} className="space-y-4 border-t border-line p-5">
      <input type="hidden" name="id" value={category.id} />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div>
          <label className="label" htmlFor={`name-${category.id}`}>Name (English)</label>
          <input
            id={`name-${category.id}`}
            name="name"
            defaultValue={category.name}
            className="field"
            maxLength={60}
            required
          />
        </div>
        <div>
          <label className="label" htmlFor={`name-ar-${category.id}`}>Name (Arabic)</label>
          <input
            id={`name-ar-${category.id}`}
            name="nameAr"
            defaultValue={category.nameAr ?? ""}
            className="field"
            maxLength={60}
            dir="rtl"
            placeholder="Falls back to English"
          />
        </div>
        <div>
          <label className="label" htmlFor={`key-${category.id}`}>URL slug</label>
          <input
            id={`key-${category.id}`}
            name="key"
            defaultValue={category.key}
            className="field font-mono text-xs"
            maxLength={50}
            required
          />
          <p className="mt-1 text-[11px] text-faint">Changing the slug updates all products in this section.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <p className="label">Section icon</p>
          <CategoryIconPicker
            name="icon"
            value={category.icon ?? ""}
            previewKey={category.key}
            previewName={category.name}
          />
        </div>
        <div>
          <p className="label">Home page tile photo</p>
          <CategoryImageField initial={category.image} label={`Tile photo for ${category.name}`} />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor={`badge-${category.id}`}>Badge (English, optional)</label>
          <input
            id={`badge-${category.id}`}
            name="badge"
            defaultValue={category.badge ?? ""}
            className="field"
            maxLength={24}
            placeholder="e.g. New, Popular, OEM"
          />
        </div>
        <div>
          <label className="label" htmlFor={`badge-ar-${category.id}`}>Badge (Arabic, optional)</label>
          <input
            id={`badge-ar-${category.id}`}
            name="badgeAr"
            defaultValue={category.badgeAr ?? ""}
            className="field"
            maxLength={24}
            dir="rtl"
            placeholder="مثال: جديد"
          />
        </div>
        <div>
          <label className="label" htmlFor={`desc-${category.id}`}>Section description (English, optional)</label>
          <textarea
            id={`desc-${category.id}`}
            name="description"
            rows={2}
            defaultValue={category.description ?? ""}
            className="field resize-y"
            maxLength={280}
            placeholder="Shown at the top of the category page and on its home section."
          />
        </div>
        <div>
          <label className="label" htmlFor={`desc-ar-${category.id}`}>Section description (Arabic, optional)</label>
          <textarea
            id={`desc-ar-${category.id}`}
            name="descriptionAr"
            rows={2}
            defaultValue={category.descriptionAr ?? ""}
            className="field resize-y"
            maxLength={280}
            dir="rtl"
            placeholder="وصف القسم بالعربية"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-line bg-surface/50 px-4 py-3">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
          <Check name="visible" defaultChecked={category.visible} label="Show in shop (filters & menu)" />
          <Check name="showInFooter" defaultChecked={category.showInFooter} label="Show in footer" />
          <Check name="showOnHome" defaultChecked={category.showOnHome} label="Show as tile on home page" />
          <Check
            name="showHomeSection"
            checked={showHomeSection}
            onChange={setShowHomeSection}
            label="Show dedicated product section on home page"
          />
          {showHomeSection && (
            <label className="flex items-center gap-2 text-xs text-muted">
              <span>Products to show:</span>
              <input
                type="number"
                name="homeLimit"
                min={CATEGORY_HOME_LIMIT_MIN}
                max={CATEGORY_HOME_LIMIT_MAX}
                defaultValue={category.homeLimit}
                className="field h-8 w-16 px-2 text-center text-xs"
              />
            </label>
          )}
        </div>
        <button type="submit" className="btn btn-primary">Save section</button>
      </div>
    </form>
  );
}
