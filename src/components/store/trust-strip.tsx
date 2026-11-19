import { AwardIcon, MessageIcon, ShieldCheckIcon, StoreIcon, TruckIcon } from "@/components/icons";
import type { Copy } from "@/i18n/copy";

/**
 * The promises under the home banner. Every line comes from the storefront
 * copy (the same promises as the FAQ and the footer): up to 6 months of
 * warranty, delivery within the shop's delivery time (or free pickup),
 * inspected and graded, reserve for 24 hours, WhatsApp. Nothing here is a
 * promise the shop has not published, so a change of terms is a change in
 * src/i18n/copy.ts and src/lib/site.ts, not here.
 *
 * `deliveryDays` is passed only while delivery is switched on in Settings;
 * without it the free-pickup tile stands in.
 */
export function TrustStrip({ copy, deliveryDays }: { copy: Copy; deliveryDays?: number }) {
  const tiles = copy.store.trustTiles;
  const perks = [
    { icon: ShieldCheckIcon, ...tiles.warranty },
    deliveryDays
      ? { icon: TruckIcon, ...tiles.delivery, title: tiles.delivery.title.replace("{days}", String(deliveryDays)) }
      : { icon: StoreIcon, ...tiles.pickup },
    { icon: AwardIcon, ...tiles.graded },
    { icon: StoreIcon, ...tiles.seeFirst },
    { icon: MessageIcon, ...tiles.whatsapp },
  ];

  return (
    <section className="container-page py-3 sm:py-4" aria-label={copy.store.whyShop}>
      <ul className="grid grid-cols-2 gap-2.5 rounded-2xl border border-rule/70 bg-surface/50 p-3 sm:gap-3 sm:p-4 lg:grid-cols-5">
        {perks.map((perk, i) => (
          <li
            key={perk.title}
            className={`flex items-center gap-3 rounded-xl bg-white p-3 shadow-xs ring-1 ring-black/5 transition-all duration-300 hover:shadow-md hover:ring-brand/20 ${
              i === perks.length - 1 ? "col-span-2 sm:col-span-1 lg:col-span-1" : ""
            }`}
          >
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand/5 text-brand transition-colors duration-200">
              <perk.icon className="h-5 w-5" />
            </span>
            <div className="min-w-0 flex-1">
              <h3 className="line-clamp-2 text-xs font-bold leading-snug text-ink sm:text-[13px]">{perk.title}</h3>
              <p className="line-clamp-2 text-xs leading-snug text-muted">{perk.body}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
