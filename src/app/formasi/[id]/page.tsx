import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CheckCircle2, ExternalLink, Info } from "lucide-react";
import { CoverageBanner } from "@/components/CoverageBanner";
import { OpenAuthButton } from "@/components/OpenAuthButton";
import { ReportModal } from "@/components/ReportModal";
import { SaveTargetButton } from "@/components/SaveTargetButton";
import { getCurrentUserWithProfile } from "@/lib/auth";
import { evaluateEligibility } from "@/lib/eligibility";
import {
  formatGajiRange,
  formatJenisFormasi,
  formatJenjangLabel,
  formatNumberID,
  formatRupiahFull,
  formatTanggalID,
  getMonogram,
  toTitleCaseJabatan,
} from "@/lib/format";
import { getBannerCakupan, getFormasiDetailById } from "@/lib/queries/formasi";
import { getUserSavedFormasiIds } from "@/lib/queries/targets";

export const dynamic = "force-dynamic";

export default async function FormasiDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [item, cakupan, auth] = await Promise.all([
    getFormasiDetailById(id),
    getBannerCakupan(),
    getCurrentUserWithProfile(),
  ]);

  if (!item) {
    notFound();
  }

  const savedIds = auth ? await getUserSavedFormasiIds(auth.user.id) : [];
  const isSaved = savedIds.includes(item.id_bkn);

  const eligibility = evaluateEligibility(
    {
      jenjang_list: item.jenjang_list,
      jenis_formasi: item.jenis_formasi,
      usia_min: item.usia_min,
      usia_max: item.usia_max,
      is_butuh_str: item.is_butuh_str,
      prodi_ids: item.prodi_list.map((p) => p.prodi_id),
    },
    auth?.profile ?? null
  );

  const universalSyarat = item.syarat_list.filter((s) => s.is_universal);
  const specialSyarat = item.syarat_list.filter((s) => !s.is_universal);

  return (
    <div className="max-w-[1180px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/formasi"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-secondary hover:text-pine"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Kembali ke Eksplorasi Formasi</span>
        </Link>
        <ReportModal targetType="FORMASI" formasiId={item.id_bkn} />
      </div>

      <CoverageBanner cakupan={cakupan} compact />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Main Dossier Column */}
        <div className="lg:col-span-8 space-y-6">
          {/* Header Card */}
          <div className="bg-surface rounded-xl border border-hairline p-6">
            <div className="flex items-start gap-4 mb-5">
              <div className="w-12 h-12 rounded-lg bg-stone text-ink font-mono text-sm font-bold flex items-center justify-center shrink-0">
                {getMonogram(item.instansi_nama)}
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-muted mb-1">
                  <span>{item.sektor}</span>
                  <span>·</span>
                  <span>Kode {item.jabatan_kode}</span>
                  <span>·</span>
                  <span>{item.jenis_pengadaan}</span>
                </div>
                <h1 className="text-2xl sm:text-3xl font-bold text-ink leading-tight">
                  {toTitleCaseJabatan(item.jabatan)}
                </h1>
                <p className="text-sm font-semibold text-pine mt-1">
                  {item.instansi_nama}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-px bg-hairline border border-hairline rounded-lg overflow-hidden mb-5">
              <div className="bg-paper p-3.5">
                <span className="font-mono text-[10px] uppercase text-muted block">
                  Rentang Gaji
                </span>
                <span className="font-mono text-sm font-bold text-ink tabular-nums">
                  {formatGajiRange(item.gaji_min, item.gaji_max)}
                </span>
              </div>
              <div className="bg-paper p-3.5">
                <span className="font-mono text-[10px] uppercase text-muted block">
                  Kuota
                </span>
                <span className="font-mono text-sm font-bold text-ink tabular-nums">
                  {formatNumberID(item.kuota)} Orang
                </span>
              </div>
              <div className="bg-paper p-3.5">
                <span className="font-mono text-[10px] uppercase text-muted block">
                  Batas Usia
                </span>
                <span className="font-mono text-sm font-semibold text-ink tabular-nums">
                  {item.usia_min ?? 18}–{item.usia_max ?? 35} Thn
                </span>
              </div>
              <div className="bg-paper p-3.5">
                <span className="font-mono text-[10px] uppercase text-muted block">
                  Jenis Formasi
                </span>
                <span className="text-sm font-semibold text-ink">
                  {formatJenisFormasi(item.jenis_formasi)}
                </span>
              </div>
            </div>

            {item.gaji_min && item.gaji_max && (
              <p className="font-mono text-xs text-secondary mb-5 tabular-nums">
                Nominal penghasilan tercantum BKN: {formatRupiahFull(item.gaji_min)} s.d.{" "}
                {formatRupiahFull(item.gaji_max)} / bulan.
              </p>
            )}

            <div className="flex flex-wrap gap-3">
              <SaveTargetButton
                formasiId={item.id_bkn}
                initialSaved={isSaved}
                isLoggedIn={Boolean(auth)}
              />
              <a
                href={item.sscasn_url || "https://sscasn.bkn.go.id"}
                target="_blank"
                rel="noopener noreferrer"
                className="py-2.5 px-4 min-h-[44px] rounded-lg border border-hairline bg-surface hover:bg-stone text-ink text-sm font-semibold inline-flex items-center gap-2 transition-colors"
              >
                <span>Daftar di Portal SSCASN</span>
                <ExternalLink className="w-4 h-4 text-pine" aria-hidden="true" />
              </a>
            </div>
          </div>

          {/* Unit Penempatan & Jobdesc */}
          <div className="bg-surface rounded-xl border border-hairline p-6 space-y-5">
            <div>
              <h2 className="font-mono text-xs uppercase tracking-wider text-muted font-semibold mb-3">
                Hierarki Unit Penempatan
              </h2>
              <div className="space-y-1.5 text-sm text-secondary">
                {item.hierarki.map((h, i) => (
                  <div key={`${h}-${i}`} className="flex items-start gap-2.5">
                    <span className="font-mono text-muted">
                      {i === item.hierarki.length - 1 ? "└─" : "├─"}
                    </span>
                    <span
                      className={
                        i === item.hierarki.length - 1
                          ? "font-semibold text-ink"
                          : ""
                      }
                    >
                      {h}
                    </span>
                  </div>
                ))}
              </div>
              {item.provinsi && (
                <p className="mt-3 font-mono text-xs text-pine">
                  Pemetaan wilayah usulan: {item.provinsi}
                  {item.kabupaten_kota ? `, ${item.kabupaten_kota}` : ""}
                </p>
              )}
            </div>

            {item.jobdesc && (
              <div className="pt-5 border-t border-hairline">
                <h2 className="font-mono text-xs uppercase tracking-wider text-muted font-semibold mb-2">
                  Uraian Tugas Jabatan
                </h2>
                <p className="text-sm text-secondary leading-relaxed whitespace-pre-line">
                  {item.jobdesc}
                </p>
              </div>
            )}
          </div>

          {/* Program Studi Diterima */}
          <div className="bg-surface rounded-xl border border-hairline p-6">
            <h2 className="font-mono text-xs uppercase tracking-wider text-muted font-semibold mb-3">
              Program Studi yang Diterima pada Penempatan Ini ({item.prodi_list.length})
            </h2>
            <p className="text-xs text-secondary mb-4">
              Jenjang: {item.jenjang_list.map(formatJenjangLabel).join(", ")}. Daftar
              prodi dicocokkan langsung pada baris penempatan ini.
            </p>
            <div className="flex flex-wrap gap-2">
              {item.prodi_list.map((p) => (
                <span
                  key={p.prodi_id}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium ${
                    auth?.profile?.prodi_id === p.prodi_id
                      ? "bg-pine text-white"
                      : "bg-stone text-ink"
                  }`}
                >
                  {p.nama_prodi}
                </span>
              ))}
            </div>
          </div>

          {/* Syarat Dokumen */}
          <div className="bg-surface rounded-xl border border-hairline p-6 space-y-5">
            <div>
              <h2 className="font-mono text-xs uppercase tracking-wider text-ochre font-semibold mb-3">
                Syarat Khusus Formasi ({specialSyarat.length})
              </h2>
              {specialSyarat.length > 0 ? (
                <ul className="space-y-2.5">
                  {specialSyarat.map((s, idx) => (
                    <li
                      key={s.id}
                      className="flex items-start gap-3 p-3.5 rounded-lg bg-ochre-tint/70 border border-ochre/20 text-sm text-ink"
                    >
                      <span className="font-mono text-xs font-bold text-ochre mt-0.5 shrink-0">
                        {String(idx + 1).padStart(2, "0")}
                      </span>
                      <span className="leading-relaxed">{s.nama_syarat}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-pine bg-pine-tint border border-pine/20 rounded-lg p-3.5">
                  Tidak ada syarat khusus tambahan tercantum di API BKN untuk penempatan ini.
                </p>
              )}
            </div>

            {universalSyarat.length > 0 && (
              <div className="pt-5 border-t border-hairline">
                <h2 className="font-mono text-xs uppercase tracking-wider text-pine font-semibold mb-3">
                  Dokumen Wajib Nasional CPNS 2026 ({universalSyarat.length})
                </h2>
                <ul className="space-y-2.5">
                  {universalSyarat.map((s) => (
                    <li
                      key={s.id}
                      className="flex items-start gap-3 p-3.5 rounded-lg bg-paper border border-hairline text-sm text-ink"
                    >
                      <CheckCircle2
                        className="w-4 h-4 text-pine shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <span className="leading-relaxed">{s.nama_syarat}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>

        {/* Right Sidebar: Eligibility & Data Integrity */}
        <aside className="lg:col-span-4 space-y-5 lg:sticky lg:top-20">
          <div className="bg-surface rounded-xl border border-hairline p-5 space-y-4">
            <span className="font-mono text-[11px] uppercase tracking-wider text-muted block">
              Kalkulator Kelayakan (&quot;Cocok Gak Ya?&quot;)
            </span>

            <div
              className={`p-4 rounded-lg border text-sm ${
                eligibility.status === "COCOK"
                  ? "bg-pine-tint border-pine/30 text-pine"
                  : eligibility.status === "TIDAK_COCOK"
                    ? "bg-crimson-tint border-crimson/30 text-crimson"
                    : "bg-paper border-hairline text-ink"
              }`}
            >
              <p className="font-bold">{eligibility.label}</p>
              <ul className="mt-2 space-y-1 text-xs leading-relaxed">
                {eligibility.reasons.map((r, i) => (
                  <li key={i}>• {r}</li>
                ))}
              </ul>
            </div>

            {!auth ? (
              <OpenAuthButton
                mode="login"
                className="block w-full text-center py-2.5 px-4 min-h-[44px] rounded-lg bg-ink hover:bg-pine text-white text-xs font-semibold transition-colors"
              >
                Masuk untuk Cek Kelayakan Otomatis
              </OpenAuthButton>
            ) : (
              <Link
                href="/profil"
                className="block w-full text-center py-2.5 px-4 min-h-[44px] rounded-lg border border-hairline bg-paper hover:border-pine text-ink text-xs font-semibold transition-colors"
              >
                Ubah Profil Kelayakan
              </Link>
            )}
          </div>

          <div className="bg-surface rounded-xl border border-hairline p-5 space-y-3 text-xs text-secondary">
            <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-ink font-semibold">
              <Info className="w-4 h-4 text-pine" aria-hidden="true" />
              <span>Metadata Integritas Data</span>
            </div>
            <div className="space-y-1.5 font-mono text-[11px] tabular-nums">
              <div className="flex justify-between gap-2">
                <span className="text-muted">Pertama terlihat</span>
                <span className="text-ink">{formatTanggalID(item.first_seen_at)}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-muted">Terakhir sync</span>
                <span className="text-ink">{formatTanggalID(item.last_seen_at, true)}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-muted">Status STR</span>
                <span className="text-ink">
                  {item.is_butuh_str === true
                    ? "Wajib"
                    : item.is_butuh_str === false
                      ? "Tidak"
                      : "Tidak tercantum"}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-muted">Ramah Disabilitas</span>
                <span className="text-ink">
                  {item.is_disabilitas === true
                    ? "Ya"
                    : item.is_disabilitas === false
                      ? "Tidak"
                      : "Tidak tercantum"}
                </span>
              </div>
            </div>
            <p className="pt-2 border-t border-hairline leading-relaxed">
              Siap CPNS tidak menampilkan klaim rasio persaingan karena data jumlah
              pelamar resmi belum tersedia dari BKN.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}

