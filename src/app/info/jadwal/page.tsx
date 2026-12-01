import Link from "next/link";
import { AlertTriangle, CheckCircle2, ExternalLink, FileCheck2, ShieldCheck } from "lucide-react";
import { EditorialStatLedger } from "@/components/EditorialStatLedger";
import { formatTanggalID } from "@/lib/format";
import { getBannerCakupan } from "@/lib/queries/formasi";
import { getTimelineEvents } from "@/lib/queries/info";

export const metadata = {
  title: "Jadwal Seleksi & Panduan Anti-Hoaks 2026",
};

export const revalidate = 300;

export default async function JadwalInfoPage() {
  const [events, cakupan] = await Promise.all([
    getTimelineEvents(),
    getBannerCakupan(),
  ]);

  return (
    <div className="max-w-[1200px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="pb-6 border-b border-hairline flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="font-mono text-[11px] uppercase tracking-widest text-pine font-semibold">
            Rujukan Terverifikasi · INFO-1 &amp; DOC-2
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold text-ink tracking-tight mt-1">
            Jadwal Tahapan &amp;{" "}
            <span className="font-serif italic font-normal text-pine">
              Panduan Anti-Hoaks
            </span>
          </h1>
          <p className="text-sm text-secondary mt-1.5 max-w-2xl">
            Seluruh jadwal di bawah menampilkan status resmi/estimasi, sumber rujukan, dan
            tanggal verifikasi terakhir. Pastikan selalu merujuk ke pengumuman resmi BKN.
          </p>
        </div>
        <Link
          href="/info/simulator-pg"
          className="px-4 py-2.5 min-h-[44px] rounded-lg bg-surface border border-hairline hover:border-pine text-sm font-semibold text-ink inline-flex items-center justify-center shrink-0"
        >
          Simulator Passing Grade
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Timeline Ledger */}
        <div className="lg:col-span-7 space-y-4">
          <h2 className="font-mono text-xs uppercase tracking-wider text-muted font-semibold">
            Lini Masa Seleksi CPNS Prioritas Nasional 2026
          </h2>

          <div className="bg-surface rounded-xl border border-hairline divide-y divide-hairline">
            {events.map((ev, idx) => (
              <div key={ev.id} className="p-5 flex gap-4">
                <div className="w-8 h-8 rounded-lg bg-paper border border-hairline font-mono text-xs font-bold text-ink flex items-center justify-center shrink-0">
                  {String(idx + 1).padStart(2, "0")}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <h3 className="font-bold text-base text-ink">{ev.tahap}</h3>
                    <span
                      className={`px-2 py-0.5 rounded font-mono text-[10px] font-semibold ${
                        ev.is_resmi
                          ? "bg-pine-tint text-pine"
                          : "bg-ochre-tint text-ochre"
                      }`}
                    >
                      {ev.is_resmi ? "RESMI BKN" : "ESTIMASI SEMENTARA"}
                    </span>
                  </div>
                  <p className="font-mono text-xs text-ink tabular-nums mb-1.5">
                    {formatTanggalID(ev.mulai_at)}
                    {ev.selesai_at ? ` sampai ${formatTanggalID(ev.selesai_at)}` : ""}
                  </p>
                  {ev.deskripsi && (
                    <p className="text-sm text-secondary leading-relaxed mb-2">
                      {ev.deskripsi}
                    </p>
                  )}
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[11px] text-muted">
                    <span>Sumber: {ev.sumber_nama}</span>
                    <span>Diverifikasi: {formatTanggalID(ev.verified_at)}</span>
                    {ev.sumber_url && (
                      <a
                        href={ev.sumber_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-pine hover:underline inline-flex items-center gap-1"
                      >
                        Buka Sumber
                        <ExternalLink className="w-3 h-3" aria-hidden="true" />
                      </a>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right Column: Live Countdown Ledger */}
        <div className="lg:col-span-5 space-y-5">
          <EditorialStatLedger events={events} cakupan={cakupan} />
        </div>
      </div>

      {/* Anti-TMS & Anti-Hoaks Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-surface rounded-xl border border-hairline p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <FileCheck2 className="w-5 h-5 text-pine" aria-hidden="true" />
            <h2 className="font-bold text-lg text-ink">
              Ringkasan Penyederhanaan Berkas &amp; Anti-TMS 2026
            </h2>
          </div>
          <ul className="space-y-3 text-sm text-secondary leading-relaxed">
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-pine shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                <strong className="text-ink">Surat Lamaran &amp; Pernyataan Digabung:</strong>{" "}
                Unduh templat resmi dari SSCASN, tanda tangani (basah/elektronik), lalu bubuhi
                meterai tempel atau e-meterai Rp10.000.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-pine shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                <strong className="text-ink">Transkrip Nilai Asli (PDF Berwarna):</strong>{" "}
                Cukup transkrip asli tanpa unggah ijazah terpisah, digabung dengan bukti
                akreditasi PT/Prodi saat tanggal kelulusan dalam 1 berkas PDF.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-pine shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                <strong className="text-ink">Cek Syarat Khusus per Penempatan:</strong>{" "}
                Beberapa formasi mewajibkan SKCK aktif, sertifikat bahasa/kompetensi, atau
                surat keterangan dokter. Gunakan fitur{" "}
                <Link href="/target" className="text-pine font-semibold underline">
                  Target &amp; Checklist
                </Link>{" "}
                agar tidak ada berkas terlewat.
              </span>
            </li>
          </ul>
        </div>

        <div className="bg-surface rounded-xl border border-hairline p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5 text-ochre" aria-hidden="true" />
            <h2 className="font-bold text-lg text-ink">
              Panduan Membedakan Tautan Resmi vs Situs Palsu
            </h2>
          </div>
          <ul className="space-y-3 text-sm text-secondary leading-relaxed">
            <li className="flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-ochre shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                <strong className="text-ink">Domain Resmi Pemerintah Berakhiran .go.id:</strong>{" "}
                Pendaftaran akun dan unggah berkas hanya dilakukan di{" "}
                <code className="font-mono text-xs bg-paper px-1.5 py-0.5 rounded border border-hairline text-ink">
                  https://sscasn.bkn.go.id
                </code>
                .
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-ochre shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                <strong className="text-ink">Waspadai Pengumpulan NIK &amp; Kata Sandi:</strong>{" "}
                Jangan pernah memasukkan NIK, nomor KK, foto KTP, atau password SSCASN di
                situs pihak ketiga, formulir pesan berantai, atau bot Telegram.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-ochre shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                <strong className="text-ink">Seleksi CPNS Gratis &amp; Tanpa Joki:</strong>{" "}
                Tidak ada jalur khusus maupun biaya kelulusan. Seluruh nilai CAT tampil
                real-time dan transparan dari BKN.
              </span>
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}

