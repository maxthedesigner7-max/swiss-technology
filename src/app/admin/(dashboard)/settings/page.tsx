import type { Metadata } from "next";
import { SettingsForm } from "@/components/admin/settings-form";
import { requirePermission } from "@/lib/auth";
import { getStoreSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Settings — Admin" };

export default async function AdminSettingsPage() {
  await requirePermission("settings");
  const settings = await getStoreSettings();

  return (
    <>
      <div className="border-b border-line bg-white">
        <div className="px-4 py-6 sm:px-6 lg:px-8">
          <h1 className="text-2xl font-bold tracking-tight text-ink">Settings</h1>
          <p className="mt-1 text-sm text-muted">
            Store details, delivery pricing, VAT and the payment methods customers can choose at checkout.
          </p>
        </div>
      </div>

      <div className="px-4 py-6 sm:px-6 lg:px-8">
        <SettingsForm settings={settings} />
      </div>
    </>
  );
}
