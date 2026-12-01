"use client";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="max-w-[720px] w-full mx-auto px-4 py-16">
      <div
        role="alert"
        className="bg-surface rounded-xl border border-crimson/30 p-8 text-center space-y-4"
      >
        <span className="font-mono text-xs uppercase tracking-wider text-crimson font-semibold">
          Gangguan Sistem
        </span>
        <h1 className="text-2xl font-bold text-ink">
          Gagal memuat halaman saat ini
        </h1>
        <p className="text-sm text-secondary leading-relaxed">
          {error.message || "Terjadi kendala saat mengambil data dari server."}
        </p>
        <button
          type="button"
          onClick={reset}
          className="px-5 py-2.5 min-h-[44px] rounded-lg bg-pine hover:bg-pine-hover text-white text-sm font-semibold"
        >
          Muat Ulang Halaman
        </button>
      </div>
    </div>
  );
}

