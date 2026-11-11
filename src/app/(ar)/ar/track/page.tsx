import type { Metadata } from "next";
import { PackageIcon } from "@/components/icons";
import { PageHero } from "@/components/premium";
import { TrackOrderForm } from "@/components/track-order-form";
import { ar } from "@/i18n/copy";
import { alternatesFor } from "@/lib/seo";

export const metadata: Metadata = {
  title: "تتبع طلبك",
  description: "تحقق من حالة طلبك من Swiss Technology ونزّل الإيصال.",
  alternates: alternatesFor("/track", "ar"),
};

export default async function ArabicTrackPage({ searchParams }: { searchParams: Promise<{ ref?: string | string[] }> }) {
  const { ref } = await searchParams;
  const t = ar.track;
  return (
    <>
      <PageHero compact eyebrow={t.eyebrow} icon={PackageIcon} title={t.title} accent={t.accent} subtitle={t.subtitle} />
      <TrackOrderForm defaultReference={typeof ref === "string" ? ref.slice(0, 40) : ""} />
    </>
  );
}
