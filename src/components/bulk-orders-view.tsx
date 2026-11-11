import { BulkOrderForm } from "@/components/bulk-order-form";
import { CheckIcon, UsersIcon, WhatsAppIcon } from "@/components/icons";
import { PageHero } from "@/components/premium";
import { dictionaries, type Locale } from "@/i18n/copy";
import { whatsappLink } from "@/lib/site";

export function BulkOrdersView({ locale, defaultProducts }: { locale: Locale; defaultProducts?: string }) {
  const t = dictionaries[locale].bulk;
  return (
    <>
      <PageHero compact eyebrow={t.eyebrow} icon={UsersIcon} title={t.title} accent={t.accent} subtitle={t.subtitle} />
      <div className="container-page py-10">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.6fr_1fr] lg:items-start">
          <BulkOrderForm defaultProducts={defaultProducts} />
          <aside className="space-y-4">
            <div className="card p-5 sm:p-6">
              <h2 className="text-base font-semibold text-ink">{t.perksTitle}</h2>
              <ul className="mt-4 space-y-3">
                {t.perks.map((perk) => (
                  <li key={perk} className="flex items-start gap-2.5 text-sm text-ink-soft">
                    <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-brand/10 text-brand">
                      <CheckIcon className="h-3.5 w-3.5" />
                    </span>
                    {perk}
                  </li>
                ))}
              </ul>
            </div>
            <div className="card p-5 sm:p-6">
              <h2 className="text-base font-semibold text-ink">{t.whatsappTitle}</h2>
              <p className="mt-1 text-sm text-muted">{t.whatsappBody}</p>
              <a
                href={whatsappLink(t.whatsappMessage)}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-whatsapp mt-4 w-full"
              >
                <WhatsAppIcon className="h-[18px] w-[18px]" />
                {t.whatsappCta}
              </a>
            </div>
          </aside>
        </div>
      </div>
    </>
  );
}
