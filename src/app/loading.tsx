export default function GlobalLoading() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Memuat halaman"
      className="max-w-[1280px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6 animate-pulse"
    >
      {/* Header skeleton */}
      <div className="pb-6 border-b border-hairline flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-2.5 w-full max-w-md">
          <div className="h-3 w-40 rounded bg-stone" />
          <div className="h-8 w-72 rounded-md bg-stone" />
          <div className="h-4 w-full rounded bg-stone/70" />
        </div>
        <div className="h-10 w-36 rounded-lg bg-stone shrink-0" />
      </div>

      {/* Stat strip skeleton */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="bg-surface rounded-xl border border-hairline p-5 space-y-3"
          >
            <div className="h-3 w-24 rounded bg-stone" />
            <div className="h-7 w-20 rounded bg-stone" />
            <div className="h-3 w-32 rounded bg-stone/70" />
          </div>
        ))}
      </div>

      {/* Main content cards skeleton */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-surface rounded-xl border border-hairline p-6 space-y-4">
          <div className="h-4 w-44 rounded bg-stone" />
          <div className="h-48 w-full rounded-lg bg-paper border border-hairline" />
        </div>
        <div className="lg:col-span-5 bg-surface rounded-xl border border-hairline divide-y divide-hairline">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="p-4 flex items-center justify-between gap-3">
              <div className="space-y-2 flex-1">
                <div className="h-3.5 w-40 rounded bg-stone" />
                <div className="h-3 w-28 rounded bg-stone/70" />
              </div>
              <div className="h-6 w-16 rounded bg-stone" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
