"use client";

import { useActionState } from "react";
import { SearchIcon, WhatsAppIcon } from "@/components/icons";
import { trackOrder, type TrackState } from "@/lib/actions/tracking";
import { useCopy } from "@/i18n/provider";
import { whatsappLink } from "@/lib/site";

export function TrackOrderForm({ defaultReference = "" }: { defaultReference?: string }) {
  const copy = useCopy();
  const t = copy.track;
  const [state, action, pending] = useActionState<TrackState, FormData>(trackOrder, null);

  return (
    <div className="container-page py-10">
      <form action={action} className="card mx-auto max-w-lg p-5 sm:p-7">
        <input type="hidden" name="locale" value={copy.locale} />

        <div>
          <label className="label" htmlFor="track-reference">
            {t.reference}
          </label>
          <input
            id="track-reference"
            name="reference"
            className="field font-mono uppercase"
            placeholder={t.referencePlaceholder}
            defaultValue={state?.reference ?? defaultReference}
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            maxLength={40}
            dir="ltr"
            required
          />
          <p className="mt-1 text-xs text-faint">{t.referenceHint}</p>
        </div>

        <div className="mt-4">
          <label className="label" htmlFor="track-phone">
            {t.phone}
          </label>
          <input
            id="track-phone"
            name="phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            className="field"
            placeholder={copy.checkout.phonePlaceholder}
            defaultValue={state?.phone ?? ""}
            maxLength={40}
            dir="ltr"
            required
          />
        </div>

        {state?.message && (
          <p role="alert" className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
            {state.message}
          </p>
        )}

        <button type="submit" className="btn btn-primary mt-5 w-full" disabled={pending}>
          <SearchIcon className="h-4 w-4" />
          {pending ? t.finding : t.submit}
        </button>

        <a
          href={whatsappLink()}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-4 flex items-start gap-2 text-xs leading-relaxed text-muted transition hover:text-brand"
        >
          <WhatsAppIcon className="mt-0.5 h-4 w-4 shrink-0 text-[#25D366]" />
          {t.help}
        </a>
      </form>
    </div>
  );
}
