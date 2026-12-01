import Link from "next/link";

export default function NotFound() {
  return (
    <div className="max-w-[720px] w-full mx-auto px-4 py-16 text-center">
      <div className="bg-surface rounded-xl border border-hairline p-10 space-y-4">
        <span className="font-mono text-xs uppercase tracking-widest text-muted">
          404 · Tidak Ditemukan
        </span>
        <h1 className="text-2xl sm:text-3xl font-bold text-ink">
          Halaman atau formasi tidak ditemukan
        </h1>
        <p className="text-sm text-secondary max-w-md mx-auto">
          Tautan yang kamu buka mungkin sudah berubah atau formasi tersebut telah ditarik
          dari rilis terbaru BKN.
        </p>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <Link
            href="/formasi"
            className="px-5 py-2.5 min-h-[44px] rounded-lg bg-pine hover:bg-pine-hover text-white text-sm font-semibold inline-flex items-center"
          >
            Eksplorasi Formasi
          </Link>
          <Link
            href="/"
            className="px-5 py-2.5 min-h-[44px] rounded-lg border border-hairline bg-paper hover:bg-stone text-ink text-sm font-semibold inline-flex items-center"
          >
            Kembali ke Beranda
          </Link>
        </div>
      </div>
    </div>
  );
}

