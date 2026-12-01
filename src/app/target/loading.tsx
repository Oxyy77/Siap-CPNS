export default function TargetLoading() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Memuat daftar target dan checklist berkas"
      className="max-w-[1140px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6 animate-pulse"
    >
      <div className="pb-6 border-b border-hairline flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-2.5 max-w-xl w-full">
          <div className="h-3 w-48 rounded bg-stone" />
          <div className="h-8 w-72 rounded bg-stone" />
          <div className="h-4 w-full rounded bg-stone/70" />
        </div>
        <div className="h-11 w-36 rounded-lg bg-surface border border-hairline shrink-0" />
      </div>

      {[1, 2].map((card) => (
        <div
          key={card}
          className="bg-surface rounded-xl border border-hairline overflow-hidden grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-hairline"
        >
          <div className="lg:col-span-5 p-6 space-y-4">
            <div className="flex justify-between">
              <div className="w-10 h-10 rounded-lg bg-stone" />
              <div className="h-7 w-28 rounded-md bg-paper border border-hairline" />
            </div>
            <div className="space-y-2">
              <div className="h-3 w-36 rounded bg-stone/70" />
              <div className="h-5 w-4/5 rounded bg-stone" />
              <div className="h-3 w-2/3 rounded bg-stone/60" />
            </div>
            <div className="h-20 w-full rounded-lg bg-paper border border-hairline" />
          </div>
          <div className="lg:col-span-7 p-6 space-y-4">
            <div className="flex justify-between">
              <div className="h-3 w-44 rounded bg-stone" />
              <div className="h-4 w-24 rounded bg-stone" />
            </div>
            <div className="h-1.5 w-full rounded-full bg-stone" />
            <div className="space-y-2.5 pt-2">
              {[1, 2, 3, 4].map((row) => (
                <div
                  key={row}
                  className="h-12 w-full rounded-lg bg-paper border border-hairline"
                />
              ))}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
