"use client";

import Link from "next/link";
import { useEffect } from "react";
import { useCopy } from "@/i18n/provider";
import { whatsappLink } from "@/lib/site";

/**
 * What a shopper sees when a storefront page fails to load (for example the
 * database is briefly unreachable): the header and footer stay, and they can
 * retry or reach the store instead of facing a blank screen.
 */
export function StorefrontError({ error, retry }: { error: unknown; retry: () => void }) {
  const copy = useCopy();

  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="container-page py-20 sm:py-28">
      <div className="mx-auto max-w-md text-center">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-red-50 text-2xl font-bold text-red-600">
          !
        </span>
        <h1 className="mt-5 text-2xl font-bold tracking-tight text-ink">{copy.errors.title}</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">{copy.errors.body}</p>
        <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
          <button type="button" onClick={() => retry()} className="btn btn-primary">
            {copy.errors.retry}
          </button>
          <Link href={`${copy.base}/`} className="btn btn-outline">
            {copy.errors.home}
          </Link>
        </div>
        <p className="mt-6 text-sm text-muted">
          <a
            href={whatsappLink()}
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-brand hover:underline"
          >
            {copy.errors.whatsapp}
          </a>
        </p>
      </div>
    </div>
  );
}
