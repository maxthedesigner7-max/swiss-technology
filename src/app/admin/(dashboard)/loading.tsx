/**
 * Shown inside the admin shell while a page's data loads, so the sidebar and
 * top bar stay put and the content area fills in with placeholders.
 */
function Block({ className }: { className: string }) {
  return <div className={`rounded-lg bg-line/60 motion-safe:animate-pulse ${className}`} />;
}

export default function AdminLoading() {
  return (
    <div aria-busy="true" aria-label="Loading">
      <div className="border-b border-line bg-white px-4 py-6 sm:px-6 lg:px-8">
        <Block className="h-3 w-32" />
        <Block className="mt-3 h-7 w-64" />
        <Block className="mt-3 h-4 w-80 max-w-full" />
      </div>
      <div className="space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
          {[0, 1, 2, 3].map((index) => (
            <div key={index} className="card p-5">
              <Block className="h-3 w-24" />
              <Block className="mt-4 h-7 w-32" />
              <Block className="mt-3 h-3 w-20" />
            </div>
          ))}
        </div>
        <div className="grid gap-6 xl:grid-cols-[1.35fr_1fr]">
          <div className="card p-5">
            <Block className="h-4 w-40" />
            <Block className="mt-6 h-44 w-full" />
          </div>
          <div className="card p-5">
            <Block className="h-4 w-36" />
            {[0, 1, 2, 3].map((index) => (
              <div key={index} className="mt-4 flex items-center gap-3">
                <Block className="h-9 w-9 shrink-0 rounded-xl" />
                <Block className="h-4 flex-1" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
