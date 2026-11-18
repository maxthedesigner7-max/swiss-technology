/**
 * What a product page looks like while it loads: the same three columns
 * (photos, details, buy box) in shimmering placeholders, so the layout
 * doesn't jump when the real page arrives.
 */
export function ProductPageSkeleton() {
  return (
    <div aria-busy="true" aria-live="polite" className="min-h-screen">
      <div className="container-page pt-4">
        <span className="skeleton block h-3.5 w-56" />
      </div>
      <div className="container-page grid gap-8 py-6 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)_330px]">
        <div>
          <span className="skeleton block aspect-square w-full rounded-2xl" />
          <div className="mt-3 flex gap-3">
            {[0, 1, 2].map((thumb) => (
              <span key={thumb} className="skeleton block h-20 w-20 rounded-lg" />
            ))}
          </div>
        </div>
        <div className="space-y-3">
          <span className="skeleton block h-3 w-16" />
          <span className="skeleton block h-7 w-4/5" />
          <span className="skeleton block h-3.5 w-1/2" />
          <span className="skeleton mt-5 block h-16 w-full" />
          {[0, 1, 2, 3].map((line) => (
            <span key={line} className="skeleton block h-3.5" style={{ width: `${80 - line * 12}%` }} />
          ))}
          <span className="skeleton mt-5 block h-28 w-full rounded-xl" />
        </div>
        <div className="space-y-4 rounded-lg border border-rule p-5">
          <span className="skeleton block h-4 w-24" />
          <span className="skeleton block h-8 w-40" />
          <span className="skeleton block h-3.5 w-full" />
          <span className="skeleton block h-3.5 w-5/6" />
          <span className="skeleton block h-11 w-full" />
          <span className="skeleton block h-11 w-full" />
          <span className="skeleton block h-11 w-full" />
        </div>
      </div>
    </div>
  );
}
