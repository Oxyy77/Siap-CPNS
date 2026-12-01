"use client";

import Link from "next/link";
import {
  ArrowUpRight,
  BookmarkCheck,
  BookmarkPlus,
  ExternalLink,
  Info,
} from "lucide-react";
import { evaluateEligibility } from "@/lib/eligibility";
import {
  formatGajiRange,
  formatJenisFormasi,
  formatJenjangLabel,
  formatNumberID,
  getMonogram,
  toTitleCaseJabatan,
} from "@/lib/format";
import type { FormasiDetail, UserProfile } from "@/lib/types";
import { ReportModal } from "./ReportModal";

interface FormasiDossierPanelProps {
  item: FormasiDetail | null;
  loading?: boolean;
  isSaved: boolean;
  saving?: boolean;
  profile: UserProfile | null;
  onToggleSave: (formasiId: string) => void;
}

export function FormasiDossierPanel({
  item,
  loading = false,
  isSaved,
  saving = false,
  profile,
  onToggleSave,
}: FormasiDossierPanelProps) {
  if (loading) {
    return (
      <div
        role="status"
        aria-live="polite"
        aria-label="Memuat detail formasi"
        className="animate-pulse"
      >
        <div className="p-5 border-b border-hairline space-y-4">
          <div className="flex items-start gap-3">
            <div className="w-11 h-11 rounded-lg bg-stone shrink-0" />
            <div className="space-y-2 flex-1">
              <div className="h-2.5 w-24 rounded bg-stone/70" />
              <div className="h-5 w-5/6 rounded bg-stone" />
              <div className="h-3.5 w-40 rounded bg-stone/80" />
            </div>
          </div>
          <div className="h-14 w-full rounded-lg bg-paper border border-hairline" />
          <div className="grid grid-cols-2 gap-px bg-hairline border border-hairline rounded-lg overflow-hidden">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="bg-paper p-3 space-y-2">
                <div className="h-2.5 w-16 rounded bg-stone/70" />
                <div className="h-4 w-24 rounded bg-stone" />
              </div>
            ))}
          </div>
          <div className="flex gap-2">
            <div className="h-11 flex-1 rounded-lg bg-stone" />
            <div className="h-11 w-24 rounded-lg bg-paper border border-hairline" />
          </div>
        </div>
        <div className="p-5 border-b border-hairline space-y-2.5">
          <div className="h-3 w-36 rounded bg-stone" />
          <div className="h-3.5 w-full rounded bg-stone/70" />
          <div className="h-3.5 w-4/5 rounded bg-stone/60" />
        </div>
        <div className="p-5 space-y-2.5">
          <div className="h-3 w-40 rounded bg-stone" />
          <div className="flex flex-wrap gap-1.5">
            {[1, 2, 3, 4, 5].map((c) => (
              <div key={c} className="h-6 w-24 rounded-md bg-stone/80" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (!item) {
    return (
      <div className="p-8 text-center text-sm text-secondary">
        Pilih salah satu kartu formasi di sebelah kiri untuk membaca rincian berkas dan
        penempatannya.
      </div>
    );
  }

  const eligibility = evaluateEligibility(
    {
      jenjang_list: item.jenjang_list,
      jenis_formasi: item.jenis_formasi,
      usia_min: item.usia_min,
      usia_max: item.usia_max,
      is_butuh_str: item.is_butuh_str,
      prodi_ids: item.prodi_list.map((p) => p.prodi_id),
    },
    profile
  );

  const syaratKhusus = item.syarat_list.filter((s) => !s.is_universal);

  const badgeTone =
    eligibility.status === "COCOK"
      ? "bg-pine-tint border-pine/30 text-pine"
      : eligibility.status === "TIDAK_COCOK"
        ? "bg-crimson-tint border-crimson/30 text-crimson"
        : "bg-paper border-hairline text-secondary";

  return (
    <div>
      {/* Top Header */}
      <div className="p-5 border-b border-hairline">
        <div className="flex items-start gap-3 mb-4">
          <div className="w-11 h-11 rounded-lg bg-stone text-ink font-mono text-sm font-bold flex items-center justify-center shrink-0">
            {getMonogram(item.instansi_nama)}
          </div>
          <div className="min-w-0">
            <span className="font-mono text-[10px] uppercase tracking-wider text-muted block truncate">
              {item.sektor}
            </span>
            <h2 className="font-bold text-lg text-ink leading-snug">
              {toTitleCaseJabatan(item.jabatan)}
            </h2>
            <p className="text-xs font-medium text-pine mt-0.5">{item.instansi_nama}</p>
          </div>
        </div>

        {/* Eligibility Stamp (FRM-5) */}
        <div className={`p-3 rounded-lg border text-xs mb-4 ${badgeTone}`}>
          <div className="font-semibold flex items-center gap-1.5">
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                eligibility.status === "COCOK"
                  ? "bg-pine"
                  : eligibility.status === "TIDAK_COCOK"
                    ? "bg-crimson"
                    : "bg-muted"
              }`}
            />
            <span>{eligibility.label}</span>
          </div>
          <p className="mt-1 text-[11px] opacity-90 leading-relaxed">
            {eligibility.reasons[0]}
          </p>
          {eligibility.status === "BELUM_LENGKAP" && (
            <Link
              href="/profil"
              className="inline-block mt-1.5 font-semibold text-pine underline text-[11px]"
            >
              Atur Profil Kelayakan
            </Link>
          )}
        </div>

        {/* 2x2 Editorial Metadata Grid */}
        <div className="grid grid-cols-2 gap-px bg-hairline border border-hairline rounded-lg overflow-hidden mb-4">
          <div className="bg-paper p-3">
            <span className="font-mono text-[10px] uppercase text-muted block">
              Rentang Gaji
            </span>
            <span className="font-mono text-sm font-bold text-ink tabular-nums">
              {formatGajiRange(item.gaji_min, item.gaji_max)}
            </span>
          </div>
          <div className="bg-paper p-3">
            <span className="font-mono text-[10px] uppercase text-muted block">
              Kuota Formasi
            </span>
            <span className="font-mono text-sm font-bold text-ink tabular-nums">
              {formatNumberID(item.kuota)} Orang
            </span>
          </div>
          <div className="bg-paper p-3">
            <span className="font-mono text-[10px] uppercase text-muted block">
              Batas Usia
            </span>
            <span className="font-mono text-sm font-semibold text-ink tabular-nums">
              {item.usia_min ?? 18}–{item.usia_max ?? 35} Tahun
            </span>
          </div>
          <div className="bg-paper p-3">
            <span className="font-mono text-[10px] uppercase text-muted block">
              Jenis Formasi
            </span>
            <span className="text-sm font-semibold text-ink">
              {formatJenisFormasi(item.jenis_formasi)}
            </span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-2">
          <button
            type="button"
            disabled={saving}
            onClick={() => onToggleSave(item.id_bkn)}
            className={`flex-1 py-2.5 px-3.5 min-h-[44px] rounded-lg text-sm font-semibold transition-colors inline-flex items-center justify-center gap-1.5 ${
              isSaved
                ? "bg-pine-tint text-pine border border-pine"
                : "bg-pine hover:bg-pine-hover text-white"
            }`}
          >
            {isSaved ? (
              <BookmarkCheck className="w-4 h-4" aria-hidden="true" />
            ) : (
              <BookmarkPlus className="w-4 h-4" aria-hidden="true" />
            )}
            <span>{isSaved ? "Tersimpan di Target" : "Simpan Target"}</span>
          </button>

          <a
            href={item.sscasn_url || "https://sscasn.bkn.go.id"}
            target="_blank"
            rel="noopener noreferrer"
            className="py-2.5 px-3.5 min-h-[44px] rounded-lg border border-hairline hover:bg-stone text-ink text-sm font-semibold inline-flex items-center gap-1 transition-colors"
          >
            <span>SSCASN</span>
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
          </a>
        </div>

        <div className="mt-3 flex items-center justify-between text-xs">
          <Link
            href={`/formasi/${item.id_bkn}`}
            className="font-semibold text-pine hover:underline inline-flex items-center gap-1"
          >
            <span>Buka Halaman Detail Lengkap</span>
            <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
          </Link>
          <ReportModal targetType="FORMASI" formasiId={item.id_bkn} label="Laporkan" />
        </div>
      </div>

      {/* Hierarki Unit Penempatan */}
      <div className="p-5 border-b border-hairline">
        <div className="flex items-center justify-between gap-2 mb-2">
          <h3 className="font-mono text-[11px] uppercase tracking-wider text-muted">
            Hierarki Unit Penempatan
          </h3>
          {item.provinsi && (
            <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-stone text-ink">
              {item.provinsi}
            </span>
          )}
        </div>
        <div className="text-xs text-secondary space-y-1">
          {item.hierarki.map((h, i) => (
            <div key={`${h}-${i}`} className="flex items-start gap-2">
              <span className="font-mono text-muted shrink-0">
                {i === item.hierarki.length - 1 ? "└─" : "├─"}
              </span>
              <span
                className={
                  i === item.hierarki.length - 1 ? "font-semibold text-ink" : ""
                }
              >
                {h}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Program Studi */}
      <div className="p-5 border-b border-hairline">
        <h3 className="font-mono text-[11px] uppercase tracking-wider text-muted mb-2.5">
          Kualifikasi Pendidikan ({item.jenjang_list.map(formatJenjangLabel).join(", ")}) ·{" "}
          {item.prodi_list.length} Prodi
        </h3>
        <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto pr-1">
          {item.prodi_list.slice(0, 24).map((p) => (
            <span
              key={p.prodi_id}
              className={`px-2 py-1 rounded-md text-[11px] font-medium ${
                profile?.prodi_id === p.prodi_id
                  ? "bg-pine text-white"
                  : "bg-stone text-ink"
              }`}
            >
              {p.nama_prodi}
            </span>
          ))}
          {item.prodi_list.length > 24 && (
            <Link
              href={`/formasi/${item.id_bkn}`}
              className="px-2 py-1 rounded-md bg-paper border border-hairline text-[11px] font-mono text-pine hover:underline"
            >
              +{item.prodi_list.length - 24} prodi lainnya
            </Link>
          )}
        </div>
      </div>

      {/* Syarat Khusus */}
      <div className="p-5">
        <h3 className="font-mono text-[11px] uppercase tracking-wider text-muted mb-2.5">
          Syarat Khusus Formasi ({syaratKhusus.length})
        </h3>
        {syaratKhusus.length > 0 ? (
          <ul className="space-y-2 text-xs text-ink">
            {syaratKhusus.map((s, idx) => (
              <li
                key={s.id}
                className="flex items-start gap-2.5 p-2.5 rounded-lg bg-ochre-tint/70 border border-ochre/20"
              >
                <span className="font-mono font-bold text-ochre shrink-0">
                  {String(idx + 1).padStart(2, "0")}
                </span>
                <span className="leading-relaxed">{s.nama_syarat}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-xs text-pine bg-pine-tint border border-pine/20 rounded-lg p-3">
            Tidak ada syarat khusus tambahan di API BKN. Cukup 2 dokumen wajib nasional
            CPNS 2026 (tetap cek PDF pengumuman instansi).
          </p>
        )}

        {/* Careful handling of nullable BKN fields (PRD 2.2) */}
        <div className="mt-4 pt-3 border-t border-hairline flex items-start gap-2 text-[11px] text-secondary">
          <Info className="w-3.5 h-3.5 text-muted shrink-0 mt-0.5" aria-hidden="true" />
          <span>
            Status STR:{" "}
            <strong className="text-ink">
              {item.is_butuh_str === true
                ? "Wajib STR"
                : item.is_butuh_str === false
                  ? "Tidak wajib STR"
                  : "Tidak dicantumkan di API BKN"}
            </strong>
            . Data pelamar belum dirilis resmi oleh BKN sehingga rasio persaingan tidak
            ditampilkan.
          </span>
        </div>
      </div>
    </div>
  );
}

