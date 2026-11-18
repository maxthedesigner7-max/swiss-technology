"use client"; // Error boundaries must be Client Components.

import { useEffect } from "react";

/**
 * Last resort: shown when even the site's outer frame fails to render, so it
 * can't rely on the stylesheet, the header or the translations.
 */
export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang="en">
      <body style={{ margin: 0, fontFamily: "system-ui, sans-serif", background: "#fafafa", color: "#111214" }}>
        <main style={{ maxWidth: 420, margin: "0 auto", padding: "96px 24px", textAlign: "center" }}>
          <h1 style={{ fontSize: 24, margin: 0 }}>Swiss Technology</h1>
          <p style={{ marginTop: 12, lineHeight: 1.6, color: "#5b5f66" }}>
            The site couldn&apos;t load just now. Please try again in a moment.
            <br />
            <span dir="rtl" lang="ar">تعذّر تحميل الموقع الآن. يرجى المحاولة بعد قليل.</span>
          </p>
          <button
            type="button"
            onClick={() => retry()}
            style={{
              marginTop: 20,
              padding: "12px 24px",
              borderRadius: 999,
              border: 0,
              background: "#e10c0c",
              color: "#fff",
              fontSize: 15,
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Try again · حاول مجددًا
          </button>
        </main>
      </body>
    </html>
  );
}
