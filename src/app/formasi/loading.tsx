export default function FormasiLoading() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Memuat daftar formasi"
      className="max-w-[1400px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-5 animate-pulse"
    >
      {/* Coverage banner skeleton */}
      <div className="rounded-xl bg-surface border border-hairline px-5 py-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-4">
          <div className="h-3.5 w-44 rounded bg-stone" />
          <div className="h-3.5 w-28 rounded bg-stone/80" />
          <div className="h-3.5 w-28 rounded bg-stone/80" />
        </div>
        <div className="h-3 w-64 rounded bg-stone/70" />
      </div>

      {/* 3-Column Master-Detail Skeleton */}
      <div className="grid grid-cols-1 xl:grid-cols-[248px_1fr_400px] gap-6 items-start">
        {/* Left Filter Sidebar */}
        <aside className="hidden xl:block bg-surface rounded-xl border border-hairline p-5 space-y-5">
          <div className="flex justify-between pb-3 border-b border-hairline">
            <div className="h-3.5 w-24 rounded bg-stone" />
            <div className="h-3.5 w-10 rounded bg-stone/70" />
          </div>
          {[1, 2, 3, 4].map((grp) => (
            <div key={grp} className="space-y-2.5">
              <div className="h-3 w-28 rounded bg-stone/80" />
              <div className="h-8 w-full rounded-lg bg-paper border border-hairline" />
              <div className="h-3 w-3/4 rounded bg-stone/60" />
            </div>
          ))}
        </aside>

        {/* Center Search + 2-Col Index Cards */}
        <section className="space-y-4">
          <div className="bg-surface rounded-xl border border-hairline p-4 space-y-3">
            <div className="h-9 w-full rounded-lg bg-paper border border-hairline" />
            <div className="flex justify-between">
              <div className="h-3.5 w-32 rounded bg-stone" />
              <div className="h-6 w-36 rounded bg-stone/80" />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {[1, 2, 3, 4, 5, 6].map((card) => (
              <div
                key={card}
                className="bg-surface rounded-xl p-4 border border-hairline space-y-3.5"
              >
                <div className="flex justify-between items-start">
                  <div className="w-9 h-9 rounded-lg bg-stone" />
                  <div className="w-9 h-9 rounded-lg bg-paper border border-hairline" />
                </div>
                <div className="space-y-2">
                  <div className="h-3 w-36 rounded bg-stone/70" />
                  <div className="h-4 w-5/6 rounded bg-stone" />
                  <div className="h-3 w-2/3 rounded bg-stone/60" />
                </div>
                <div className="h-3 w-full rounded bg-stone/70 pt-3 border-t border-hairline" />
                <div className="flex justify-between pt-1">
                  <div className="h-3.5 w-20 rounded bg-stone/80" />
                  <div className="h-3.5 w-20 rounded bg-stone/70" />
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Right Dossier Skeleton */}
        <aside className="hidden xl:block bg-surface rounded-xl border border-hairline overflow-hidden">
          <div className="p-5 border-b border-hairline space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-11 h-11 rounded-lg bg-stone shrink-0" />
              <div className="space-y-2 flex-1">
                <div className="h-3 w-24 rounded bg-stone/70" />
                <div className="h-5 w-4/5 rounded bg-stone" />
                <div className="h-3.5 w-40 rounded bg-stone/80" />
              </div>
            </div>
            <div className="h-14 w-full rounded-lg bg-paper border border-hairline" />
            <div className="grid grid-cols-2 gap-2">
              {[1, 2, 3, 4].map((box) => (
                <div key={box} className="h-14 rounded-lg bg-paper border border-hairline" />
              ))}
            </div>
            <div className="flex gap-2">
              <div className="h-11 flex-1 rounded-lg bg-stone" />
              <div className="h-11 w-24 rounded-lg bg-paper border border-hairline" />
            </div>
          </div>
          <div className="p-5 space-y-2.5">
            <div className="h-3 w-36 rounded bg-stone" />
            <div className="h-3.5 w-full rounded bg-stone/70" />
            <div className="h-3.5 w-5/6 rounded bg-stone/60" />
          </div>
        </aside>
      </div>
    </div>
  );
}
