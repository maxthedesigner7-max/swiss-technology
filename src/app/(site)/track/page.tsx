import type { Metadata } from "next";
import { PackageIcon } from "@/components/icons";
import { PageHero } from "@/components/premium";
import { TrackOrderForm } from "@/components/track-order-form";
import { en } from "@/i18n/copy";
import { alternatesFor } from "@/lib/seo";

export const metadata: Metadata = {
  title: "Track your order",
  description: "Check the status of your Swiss Technology order and download your receipt.",
  alternates: alternatesFor("/track", "en"),
};

export default async function TrackPage({ searchParams }: { searchParams: Promise<{ ref?: string | string[] }> }) {
  const { ref } = await searchParams;
  const t = en.track;
  return (
    <>
      <PageHero compact eyebrow={t.eyebrow} icon={PackageIcon} title={t.title} accent={t.accent} subtitle={t.subtitle} />
      <TrackOrderForm defaultReference={typeof ref === "string" ? ref.slice(0, 40) : ""} />
    </>
  );
}
