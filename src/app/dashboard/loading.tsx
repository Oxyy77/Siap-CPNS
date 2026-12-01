export default function DashboardLoading() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Memuat dashboard"
      className="max-w-[1280px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6 animate-pulse"
    >
      <div className="pb-6 border-b border-hairline flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-2">
          <div className="h-3 w-48 rounded bg-stone" />
          <div className="h-8 w-56 rounded-md bg-stone" />
        </div>
        <div className="flex gap-2">
          <div className="h-11 w-32 rounded-lg bg-stone" />
          <div className="h-11 w-32 rounded-lg bg-surface border border-hairline" />
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="bg-surface rounded-xl border border-hairline p-5 space-y-3"
          >
            <div className="h-3 w-24 rounded bg-stone" />
            <div className="h-7 w-16 rounded bg-stone" />
            <div className="h-3 w-32 rounded bg-stone/70" />
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-surface rounded-xl border border-hairline p-6 space-y-4">
          <div className="h-4 w-36 rounded bg-stone" />
          <div className="h-60 w-full rounded-lg bg-paper border border-hairline" />
        </div>
        <div className="lg:col-span-5 bg-surface rounded-xl border border-hairline overflow-hidden">
          <div className="h-12 bg-stone/60 border-b border-hairline" />
          <div className="divide-y divide-hairline">
            {[1, 2, 3, 4, 5].map((r) => (
              <div key={r} className="px-5 py-3.5 flex justify-between gap-3">
                <div className="h-3.5 w-40 rounded bg-stone" />
                <div className="h-3.5 w-16 rounded bg-stone/70" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
