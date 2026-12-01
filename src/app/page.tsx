import Link from "next/link";
import { ArrowRight, ArrowUpRight, SlidersHorizontal } from "lucide-react";
import { EditorialStatLedger } from "@/components/EditorialStatLedger";
import { HeroSearchForm } from "@/components/HeroSearchForm";
import { formatNumberID, formatTanggalID } from "@/lib/format";
import { getBannerCakupan, getSektorSummary } from "@/lib/queries/formasi";
import { getTimelineEvents } from "@/lib/queries/info";

export const revalidate = 300;

export default async function HomePage() {
  const [cakupan, sectors, timeline] = await Promise.all([
    getBannerCakupan(),
    getSektorSummary(),
    getTimelineEvents(),
  ]);

  const topSectors = sectors.slice(0, 8);

  return (
    <div className="flex-1 flex flex-col">
      {/* Asymmetric 12-Col Editorial Hero */}
      <section className="border-b border-hairline bg-paper-dots">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
            {/* Left 7 Cols */}
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-widest text-pine font-semibold mb-4">
                <span className="w-1.5 h-1.5 rounded-full bg-pine" />
                <span>Seleksi CPNS Prioritas Nasional 2026</span>
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-[54px] font-bold tracking-tight text-ink leading-[1.08] mb-5">
                Pilih formasi dengan{" "}
                <span className="font-serif italic font-normal text-pine text-[1.12em]">
                  presisi
                </span>
                , taklukkan SKD tanpa panik.
              </h1>

              <p className="text-base sm:text-lg text-secondary max-w-xl leading-relaxed mb-7">
                Saring {formatNumberID(cakupan.total_baris_formasi)} baris formasi CPNS
                2026 sesuai prodi dan batas usiamu, siapkan berkas wajib anti-TMS, dan
                berlatih simulasi CAT dalam ruang baca yang tenang.
              </p>

              <HeroSearchForm />

              <div className="pt-5 border-t border-hairline flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-secondary font-mono tabular-nums">
                <span className="inline-flex items-center gap-1.5 text-ink font-medium">
                  <span className="w-2 h-2 rounded-full bg-pine" />
                  Sync BKN: {formatTanggalID(cakupan.last_synced_at, true)}
                </span>
                <span>{formatNumberID(cakupan.total_baris_formasi)} Formasi Aktif</span>
                <span>{formatNumberID(cakupan.total_kuota)} Kuota Tayang</span>
                <span>{cakupan.total_instansi} Instansi</span>
              </div>
            </div>

            {/* Right 5 Cols */}
            <div className="lg:col-span-5">
              <EditorialStatLedger events={timeline} cakupan={cakupan} />
            </div>
          </div>
        </div>
      </section>

      {/* Real Priority Sector Allocations from PostgreSQL */}
      <section className="max-w-[1400px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6">
          <div>
            <span className="font-mono text-[11px] uppercase tracking-widest text-muted">
              Alokasi Formasi Tayang (Data BKN)
            </span>
            <h2 className="text-2xl font-bold text-ink tracking-tight mt-1">
              Telusuri berdasarkan{" "}
              <span className="font-serif italic font-normal text-pine">
                sektor utama
              </span>
            </h2>
          </div>
          <Link
            href="/formasi"
            className="text-xs font-semibold text-pine hover:underline inline-flex items-center gap-1 self-start sm:self-auto"
          >
            Lihat seluruh {formatNumberID(cakupan.total_kuota)} kuota tayang
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {topSectors.map((sec, i) => (
            <Link
              key={sec.sektor}
              href={`/formasi?sektor=${encodeURIComponent(sec.sektor)}`}
              className="text-left bg-surface rounded-xl p-5 border border-hairline hover:border-pine transition-colors group flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="font-mono text-[11px] text-muted">
                    {String(i + 1).padStart(2, "0")} / SEKTOR
                  </span>
                  <ArrowUpRight
                    className="w-4 h-4 text-muted group-hover:text-pine transition-colors"
                    aria-hidden="true"
                  />
                </div>
                <div className="font-mono text-2xl font-bold text-ink tabular-nums mb-1">
                  {formatNumberID(sec.total_kuota)}
                </div>
                <div className="font-semibold text-sm text-ink mb-1 leading-snug">
                  {sec.sektor}
                </div>
              </div>
              <p className="font-mono text-[11px] text-secondary mt-3 pt-2.5 border-t border-hairline tabular-nums">
                {formatNumberID(sec.total_formasi)} penempatan · {sec.instansi_count} instansi
              </p>
            </Link>
          ))}
        </div>
      </section>

      {/* Editorial 3-Column Feature Strip (Hairline Divided) */}
      <section className="border-y border-hairline bg-surface">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-hairline">
            <Link href="/formasi" className="py-8 md:pr-8 group block">
              <span className="font-mono text-xs font-semibold text-pine">
                01 / EKSPLORASI &amp; KOMPARASI
              </span>
              <h3 className="text-lg font-bold text-ink mt-2 mb-2 group-hover:text-pine transition-colors">
                Cocokkan Prodi per Penempatan
              </h3>
              <p className="text-sm text-secondary leading-relaxed">
                Saring per jenjang, autocomplete 1.541 program studi, rentang gaji, dan
                bandingkan hingga 3 formasi berdampingan.
              </p>
            </Link>

            <Link href="/target" className="py-8 md:px-8 group block">
              <span className="font-mono text-xs font-semibold text-pine">
                02 / CHECKLIST ANTI-TMS
              </span>
              <h3 className="text-lg font-bold text-ink mt-2 mb-2 group-hover:text-pine transition-colors">
                Berkas Otomatis Sesuai Target
              </h3>
              <p className="text-sm text-secondary leading-relaxed">
                Menggabungkan 2 dokumen wajib 2026 dengan syarat khusus tiap formasi
                (SKCK, sertifikat, kesehatan) dan catatan pribadi.
              </p>
            </Link>

            <Link href="/tryout-mini" className="py-8 md:pl-8 group block">
              <span className="font-mono text-xs font-semibold text-pine">
                03 / SIMULASI CAT SKD
              </span>
              <h3 className="text-lg font-bold text-ink mt-2 mb-2 group-hover:text-pine transition-colors">
                Ruang Ujian Tenang &amp; Fokus
              </h3>
              <p className="text-sm text-secondary leading-relaxed">
                Shortcut keyboard (A sampai E, panah, R), autosave lokal tahan sinyal
                putus, penilaian server-side, dan analitik subtopik.
              </p>
            </Link>
          </div>
        </div>
      </section>

      {/* Flat Pine Mini-Tryout + Passing Grade Simulator Strip */}
      <section className="max-w-[1400px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 rounded-xl bg-pine bg-editorial-dots text-white p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="max-w-xl">
            <span className="font-mono text-[11px] uppercase tracking-widest text-pine-tint/90">
              Mode Tamu · Tanpa Perlu Login
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold mt-1.5 leading-snug">
              Uji kecepatanmu di{" "}
              <span className="font-serif italic font-normal text-white">
                Mini Tryout CAT
              </span>{" "}
              sekarang.
            </h2>
            <p className="text-sm text-pine-tint/90 mt-2">
              15 soal (5 TWK, 5 TIU, 5 TKP) dalam 15 menit dengan penilaian bobot resmi
              di server dan pembahasan lengkap di akhir sesi.
            </p>
          </div>
          <Link
            href="/tryout-mini"
            className="px-5 py-3 min-h-[44px] rounded-lg bg-surface text-ink hover:bg-stone font-semibold text-sm transition-colors inline-flex items-center gap-2 shrink-0"
          >
            <span>Mulai Mini Tryout</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="lg:col-span-4 rounded-xl bg-surface border border-hairline p-6 flex flex-col justify-between gap-5">
          <div>
            <span className="font-mono text-[11px] uppercase tracking-wider text-muted">
              Alat Ukur Ambang Batas
            </span>
            <h2 className="text-xl font-bold text-ink mt-1">
              Simulator Passing Grade
            </h2>
            <p className="text-sm text-secondary mt-2 leading-relaxed">
              Geser skor TWK, TIU, dan TKP untuk mengecek status kelulusan pada jalur
              Umum, Cumlaude, Disabilitas, dan Putra/Putri Papua.
            </p>
          </div>
          <Link
            href="/info/simulator-pg"
            className="w-full py-2.5 px-4 min-h-[44px] rounded-lg border border-hairline bg-paper hover:border-pine text-ink text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
          >
            <SlidersHorizontal className="w-4 h-4 text-pine" aria-hidden="true" />
            <span>Buka Simulator PG</span>
          </Link>
        </div>
      </section>
    </div>
  );
}

