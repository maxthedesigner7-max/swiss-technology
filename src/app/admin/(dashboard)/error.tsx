"use client"; // Error boundaries must be Client Components.

import Link from "next/link";
import { useEffect } from "react";

/**
 * Friendly fallback for an admin page that failed to load. Server errors only
 * expose a reference code (digest) to the browser; it matches the server log.
 */
export default function AdminError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  const digest = error instanceof Error && "digest" in error ? String((error as Error & { digest?: string }).digest ?? "") : "";

  return (
    <div className="grid place-items-center px-4 py-20">
      <div className="w-full max-w-md text-center">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-red-50 text-2xl font-bold text-red-600">!</span>
        <h1 className="mt-5 text-xl font-bold tracking-tight text-ink">This page couldn&apos;t load</h1>
        <p className="mt-2 text-sm text-muted">
          Something went wrong on our side. Try again — if it keeps happening, the reference below helps track it down.
        </p>
        {digest && (
          <p className="mt-3 font-mono text-xs text-faint">
            Reference: <span className="select-all">{digest}</span>
          </p>
        )}
        <div className="mt-6 flex justify-center gap-3">
          <button type="button" onClick={() => retry()} className="btn btn-primary">
            Try again
          </button>
          <Link href="/admin" className="btn btn-outline">
            Back to dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}
