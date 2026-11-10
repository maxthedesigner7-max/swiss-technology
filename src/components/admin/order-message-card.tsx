"use client";

import { useMemo, useState } from "react";
import { CheckIcon, CopyIcon, MailIcon, WhatsAppIcon } from "@/components/icons";
import {
  buildOrderMessage,
  customerWhatsAppLink,
  ORDER_MESSAGE_KINDS,
  ORDER_MESSAGE_LABELS,
  type OrderMessageData,
  type OrderMessageKind,
  type OrderMessageLocale,
} from "@/lib/order-messages";

export function OrderMessageCard({ order }: { order: OrderMessageData }) {
  const [kind, setKind] = useState<OrderMessageKind>("confirmation");
  const [locale, setLocale] = useState<OrderMessageLocale>("en");
  const [draft, setDraft] = useState<{ subject: string; body: string } | null>(null);
  const [copied, setCopied] = useState(false);

  const message = useMemo(() => {
    if (draft) return draft;
    return buildOrderMessage(kind, locale, order);
  }, [draft, kind, locale, order]);

  const pick = (nextKind: OrderMessageKind, nextLocale: OrderMessageLocale) => {
    setKind(nextKind);
    setLocale(nextLocale);
    setDraft(null);
    setCopied(false);
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(message.body);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const mailto = `mailto:${order.email}?subject=${encodeURIComponent(message.subject)}&body=${encodeURIComponent(message.body)}`;

  return (
    <section className="card p-5">
      <h2 className="text-sm font-semibold text-ink">Message the customer</h2>
      <p className="mt-1 text-xs text-muted">
        Pick a template, edit the wording if you like, then send it on WhatsApp or email — in the
        customer&apos;s language.
      </p>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {ORDER_MESSAGE_KINDS.map((option) => (
          <button
            key={option.key}
            type="button"
            onClick={() => pick(option.key, locale)}
            className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
              kind === option.key
                ? "border-ink bg-ink text-white"
                : "border-line bg-white text-ink-soft hover:border-faint"
            }`}
          >
            {locale === "ar" ? ORDER_MESSAGE_LABELS[option.key].ar : option.label}
          </button>
        ))}
      </div>

      <div className="mt-2 flex items-center gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-faint">Language</span>
        <div className="flex overflow-hidden rounded-lg border border-line text-xs">
          {(["en", "ar"] as const).map((code) => (
            <button
              key={code}
              type="button"
              onClick={() => pick(kind, code)}
              className={`px-3 py-1.5 font-semibold transition ${
                locale === code ? "bg-ink text-white" : "bg-white text-ink-soft hover:bg-surface"
              }`}
            >
              {code === "en" ? "English" : "العربية"}
            </button>
          ))}
        </div>
      </div>

      <label className="label mt-4" htmlFor="order-message">
        Message
      </label>
      <textarea
        id="order-message"
        dir={locale === "ar" ? "rtl" : "ltr"}
        value={message.body}
        onChange={(event) => setDraft({ subject: message.subject, body: event.target.value })}
        rows={9}
        className="field resize-y text-sm leading-relaxed"
      />

      <div className={`mt-3 grid gap-2 ${order.email ? "grid-cols-3" : "grid-cols-2"}`}>
        <button type="button" onClick={copy} className="btn btn-outline text-xs">
          {copied ? <CheckIcon className="h-3.5 w-3.5" /> : <CopyIcon className="h-3.5 w-3.5" />}
          {copied ? "Copied" : "Copy"}
        </button>
        <a
          href={customerWhatsAppLink(order.phone, message.body)}
          target="_blank"
          rel="noopener noreferrer"
          className="btn btn-whatsapp text-xs"
        >
          <WhatsAppIcon className="h-3.5 w-3.5" />
          WhatsApp
        </a>
        {order.email && (
          <a href={mailto} className="btn btn-outline text-xs">
            <MailIcon className="h-3.5 w-3.5" />
            Email
          </a>
        )}
      </div>
      <p className="mt-2 text-[11px] text-faint">
        {[order.phone, order.email].filter(Boolean).join(" · ")}
      </p>
    </section>
  );
}
