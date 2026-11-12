"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { logActivity } from "@/lib/activity";
import { requirePermission } from "@/lib/auth";
import { BANNER_LIMITS, bannerTheme, parseUaeDateTime } from "@/lib/banner-config";
import { prisma } from "@/lib/db";

function str(formData: FormData, key: string): string {
  return String(formData.get(key) ?? "").trim();
}

function back(params: Record<string, string>): never {
  redirect(`/admin/banners?${new URLSearchParams(params)}`);
}

function refreshStorefront() {
  revalidatePath("/", "layout");
}

/** Only our own uploads or https images — never javascript: or data: URLs. */
function cleanImage(value: string): string | null {
  if (!value || value.length > BANNER_LIMITS.image) return null;
  if (value.startsWith("/") && !value.startsWith("//")) return value;
  if (/^https:\/\/[^\s"'<>]+$/i.test(value)) return value;
  return null;
}

/** A storefront path (/shop?…) or an https link. Arabic visitors get /ar put in front of paths. */
function cleanHref(value: string): string | null {
  if (!value || value.length > BANNER_LIMITS.href || /\s/.test(value)) return null;
  if (/^https?:\/\/(www\.)?swisstechnology\.ae(\/|$)/i.test(value)) {
    const path = value.replace(/^https?:\/\/(www\.)?swisstechnology\.ae/i, "");
    return cleanHref(path || "/");
  }
  if (value.startsWith("/") && !value.startsWith("//")) {
    // Paths are stored without the language prefix.
    return value.replace(/^\/ar(?=\/|$|\?)/, "") || "/";
  }
  if (/^https:\/\/[^\s"'<>]+$/i.test(value)) return value;
  return null;
}

type BannerData = {
  title: string;
  titleAr: string | null;
  eyebrow: string | null;
  eyebrowAr: string | null;
  subtitle: string | null;
  subtitleAr: string | null;
  ctaLabel: string | null;
  ctaLabelAr: string | null;
  href: string;
  image: string | null;
  theme: string;
  showCountdown: boolean;
  salePercent: number | null;
  startsAt: Date | null;
  endsAt: Date | null;
  active: boolean;
};

export type BannerFormState = { error: string } | null;

class FormProblem extends Error {}

/** Reads and checks the banner form; throws a FormProblem with a message for the admin. */
function readBanner(formData: FormData): BannerData {
  const fail = (message: string): never => {
    throw new FormProblem(message);
  };

  const text = (key: keyof typeof BANNER_LIMITS, label: string, required = false) => {
    const value = str(formData, key);
    if (required && !value) fail(`Enter the ${label}.`);
    if (value.length > BANNER_LIMITS[key]) fail(`Keep the ${label} under ${BANNER_LIMITS[key]} characters.`);
    return value || null;
  };
  const arabic = (key: string, limit: number, label: string) => {
    const value = str(formData, key);
    if (value.length > limit) fail(`Keep the Arabic ${label} under ${limit} characters.`);
    return value || null;
  };

  const title = text("title", "headline", true)!;
  const href = cleanHref(str(formData, "href"));
  if (!href) fail("The link must be a page on this site (like /shop?deals=1) or an https:// address.");
  const rawImage = str(formData, "image");
  const image = cleanImage(rawImage);
  if (rawImage && !image) fail("The photo must be an uploaded image or an https:// link.");

  const rawStart = str(formData, "startsAt");
  const rawEnd = str(formData, "endsAt");
  const startsAt = rawStart ? parseUaeDateTime(rawStart) : null;
  const endsAt = rawEnd ? parseUaeDateTime(rawEnd) : null;
  if (rawStart && !startsAt) fail("Pick a valid start date and time.");
  if (rawEnd && !endsAt) fail("Pick a valid end date and time.");
  if (startsAt && endsAt && endsAt <= startsAt) fail("The end has to be after the start.");
  const showCountdown = formData.get("showCountdown") === "on";
  if (showCountdown && !endsAt) fail("Set an end date to show a countdown.");

  const rawSale = str(formData, "salePercent");
  const salePercent = rawSale ? Number(rawSale) : null;
  if (salePercent !== null && (!Number.isInteger(salePercent) || salePercent < 1 || salePercent > 90)) {
    fail("The sale has to be a whole number between 1 and 90 percent, or empty for no sale.");
  }

  return {
    title,
    titleAr: arabic("titleAr", BANNER_LIMITS.title, "headline"),
    eyebrow: text("eyebrow", "label"),
    eyebrowAr: arabic("eyebrowAr", BANNER_LIMITS.eyebrow, "label"),
    subtitle: text("subtitle", "supporting line"),
    subtitleAr: arabic("subtitleAr", BANNER_LIMITS.subtitle, "supporting line"),
    ctaLabel: text("ctaLabel", "button text"),
    ctaLabelAr: arabic("ctaLabelAr", BANNER_LIMITS.ctaLabel, "button text"),
    href: href!,
    image,
    theme: bannerTheme(str(formData, "theme")),
    showCountdown,
    salePercent,
    startsAt,
    endsAt,
    active: formData.get("active") === "on",
  };
}

/** Adds a banner (no id) or saves an existing one. Problems come back as a message; the form keeps what was typed. */
export async function saveBanner(_prev: BannerFormState, formData: FormData): Promise<BannerFormState> {
  const actor = await requirePermission("discounts");
  const id = str(formData, "id");

  let data: BannerData;
  try {
    data = readBanner(formData);
  } catch (problem) {
    if (!(problem instanceof FormProblem)) throw problem;
    return { error: problem.message };
  }

  if (id) {
    const updated = await prisma.banner.update({ where: { id }, data }).catch(() => null);
    if (!updated) return { error: "That banner no longer exists." };
    await logActivity({
      actor,
      action: "banner.updated",
      entityType: "settings",
      entityId: id,
      summary: `Home banner updated: ${data.title}${data.salePercent ? ` (${data.salePercent}% off sale)` : ""}${data.active ? "" : " (switched off)"}`,
    });
  } else {
    // New banners go first: a campaign is usually the most urgent thing to show.
    const first = await prisma.banner.findFirst({ orderBy: { sortOrder: "asc" }, select: { sortOrder: true } });
    const created = await prisma.banner.create({ data: { ...data, sortOrder: (first?.sortOrder ?? 1) - 1 } });
    await logActivity({
      actor,
      action: "banner.created",
      entityType: "settings",
      entityId: created.id,
      summary: `Home banner added: ${data.title}${data.salePercent ? ` (${data.salePercent}% off sale)` : ""}`,
    });
  }

  refreshStorefront();
  back({ saved: data.title });
}

/** Quick on/off from the list without opening the form. */
export async function toggleBanner(formData: FormData): Promise<void> {
  const actor = await requirePermission("discounts");
  const id = str(formData, "id");
  const banner = await prisma.banner.findUnique({ where: { id }, select: { active: true, title: true } });
  if (!banner) back({ error: "That banner no longer exists." });

  await prisma.banner.update({ where: { id }, data: { active: !banner.active } });
  await logActivity({
    actor,
    action: "banner.updated",
    entityType: "settings",
    entityId: id,
    summary: `Home banner switched ${banner.active ? "off" : "on"}: ${banner.title}`,
  });
  refreshStorefront();
  back({ saved: banner.title });
}

export async function moveBanner(formData: FormData): Promise<void> {
  await requirePermission("discounts");
  const id = str(formData, "id");
  const direction = str(formData, "direction") === "up" ? -1 : 1;

  const rows = await prisma.banner.findMany({ orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }], select: { id: true } });
  const from = rows.findIndex((row) => row.id === id);
  const to = from + direction;
  if (from < 0 || to < 0 || to >= rows.length) back({});

  const order = rows.map((row) => row.id);
  [order[from], order[to]] = [order[to], order[from]];
  await prisma.$transaction(order.map((bannerId, index) => prisma.banner.update({ where: { id: bannerId }, data: { sortOrder: index } })));

  refreshStorefront();
  back({});
}

export async function deleteBanner(formData: FormData): Promise<void> {
  const actor = await requirePermission("discounts");
  const id = str(formData, "id");
  const banner = await prisma.banner.findUnique({ where: { id }, select: { title: true } });
  if (!banner) back({ error: "That banner no longer exists." });

  await prisma.banner.delete({ where: { id } });
  await logActivity({
    actor,
    action: "banner.deleted",
    entityType: "settings",
    entityId: id,
    summary: `Home banner deleted: ${banner.title}`,
  });
  refreshStorefront();
  back({ deleted: banner.title });
}
