"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Flame, RefreshCw } from "lucide-react";
import { EditorialSelect } from "./EditorialSelect";
import { startTopLoader } from "./TopLoadingBar";
import type { KategoriSoal } from "@/lib/types";

interface LatihanLauncherProps {
  subtopics: { kategori: KategoriSoal; subtopik: string; total: number }[];
  wrongCount: number;
  currentStreak: number;
}

export function LatihanLauncher({
  subtopics,
  wrongCount,
  currentStreak,
}: LatihanLauncherProps) {
  const router = useRouter();
  const [kategori, setKategori] = useState<KategoriSoal | "">("TWK");
  const [subtopik, setSubtopik] = useState<string>("");
  const [jumlahSoal, setJumlahSoal] = useState<number>(10);
  const [withTimer, setWithTimer] = useState<boolean>(false);
  const [loading, setLoading] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const filteredSubtopics = kategori
    ? subtopics.filter((s) => s.kategori === kategori)
    : subtopics;

  async function startSession(
    mode: "KUIS_HARIAN" | "DRILL_SALAH" | "LATIHAN",
    extra?: { kategori?: KategoriSoal | null; subtopik?: string | null }
  ) {
    setLoading(mode);
    setError(null);
    try {
      const res = await fetch("/api/exams", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode,
          kategori: extra?.kategori ?? (mode === "LATIHAN" && kategori ? kategori : null),
          subtopik: extra?.subtopik ?? (mode === "LATIHAN" && subtopik ? subtopik : null),
          jumlahSoal,
          withTimer,
        }),
      });
      const data = (await res.json()) as { sessionId?: string; error?: string };
      if (!res.ok || !data.sessionId) {
        setError(data.error ?? "Gagal memulai sesi latihan.");
        return;
      }
      startTopLoader();
      router.push(`/latihan/sesi/${data.sessionId}`);
    } catch {
      setError("Gagal terhubung ke server.");
    } finally {
      setLoading(null);
    }
  }

  return (
    <div className="space-y-6">
      {error && (
        <div
          role="alert"
          className="p-3.5 rounded-lg bg-crimson-tint border border-crimson/30 text-xs text-crimson font-medium"
        >
          {error}
        </div>
      )}

      {/* Top Quick Modes: Kuis 5 Menit & Drill Soal Salah (LAT-3) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-xl bg-pine bg-editorial-dots text-white p-6 flex flex-col justify-between gap-5">
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="font-mono text-[11px] uppercase tracking-widest text-pine-tint/90">
                Pemanasan Harian · LAT-3
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded bg-white/15 font-mono text-xs font-bold tabular-nums">
                <Flame className="w-3.5 h-3.5" aria-hidden="true" />
                {currentStreak} Hari
              </span>
            </div>
            <h2 className="text-xl font-bold">Kuis Mikro 5 Menit</h2>
            <p className="text-xs sm:text-sm text-pine-tint/90 mt-1.5 leading-relaxed">
              5 soal acak (TWK, TIU, TKP) dengan pembahasan langsung untuk menjaga
              konsistensi streak belajar meski jadwal padat.
            </p>
          </div>
          <button
            type="button"
            disabled={loading !== null}
            onClick={() => void startSession("KUIS_HARIAN")}
            className="w-full py-2.5 px-4 min-h-[44px] rounded-lg bg-surface text-ink hover:bg-stone disabled:opacity-50 text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
          >
            <span>
              {loading === "KUIS_HARIAN" ? "Menyiapkan..." : "Mulai Kuis 5 Menit"}
            </span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="rounded-xl bg-surface border border-hairline p-6 flex flex-col justify-between gap-5">
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="font-mono text-[11px] uppercase tracking-wider text-ochre font-semibold">
                Perbaikan Kelemahan
              </span>
              <span className="font-mono text-xs font-bold text-ink tabular-nums">
                {wrongCount} Soal
              </span>
            </div>
            <h2 className="text-xl font-bold text-ink">Drill Soal Salah</h2>
            <p className="text-xs sm:text-sm text-secondary mt-1.5 leading-relaxed">
              Ulangi 1-klik seluruh soal yang pernah kamu jawab salah atau belum mencapai
              skor maksimal (+5) dari sesi sebelumnya.
            </p>
          </div>
          <button
            type="button"
            disabled={loading !== null || wrongCount === 0}
            onClick={() => void startSession("DRILL_SALAH")}
            className="w-full py-2.5 px-4 min-h-[44px] rounded-lg border border-hairline bg-paper hover:border-pine disabled:opacity-45 text-ink text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
          >
            <RefreshCw className="w-4 h-4 text-pine" aria-hidden="true" />
            <span>
              {wrongCount === 0
                ? "Belum Ada Soal Salah"
                : loading === "DRILL_SALAH"
                  ? "Menyiapkan..."
                  : `Latih Ulang ${wrongCount} Soal`}
            </span>
          </button>
        </div>
      </div>

      {/* Custom Subtopic Practice Builder (LAT-2) */}
      <div className="bg-surface rounded-xl border border-hairline p-6 space-y-5">
        <div>
          <span className="font-mono text-[11px] uppercase tracking-wider text-muted font-semibold">
            Mode Latihan Fleksibel · Pembahasan Instan
          </span>
          <h2 className="text-lg font-bold text-ink mt-1">
            Latihan Per Kategori &amp; Subtopik
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label
              htmlFor="lat-kat"
              className="block font-mono text-[11px] uppercase text-secondary mb-1.5"
            >
              Kategori
            </label>
            <EditorialSelect
              id="lat-kat"
              searchable={false}
              value={kategori}
              onChange={(val) => {
                setKategori(val as KategoriSoal | "");
                setSubtopik("");
              }}
              options={[
                { value: "", label: "Campuran (TWK, TIU, TKP)" },
                { value: "TWK", label: "TWK (Wawasan Kebangsaan)" },
                { value: "TIU", label: "TIU (Intelegensia Umum)" },
                { value: "TKP", label: "TKP (Karakteristik Pribadi)" },
              ]}
            />
          </div>

          <div>
            <label
              htmlFor="lat-sub"
              className="block font-mono text-[11px] uppercase text-secondary mb-1.5"
            >
              Subtopik
            </label>
            <EditorialSelect
              id="lat-sub"
              value={subtopik}
              onChange={(val) => setSubtopik(val)}
              options={[
                { value: "", label: "Semua Subtopik" },
                ...filteredSubtopics.map((s) => ({
                  value: s.subtopik,
                  label: s.subtopik,
                  meta: `${s.total} soal`,
                })),
              ]}
            />
          </div>

          <div>
            <label
              htmlFor="lat-jml"
              className="block font-mono text-[11px] uppercase text-secondary mb-1.5"
            >
              Jumlah Soal
            </label>
            <EditorialSelect
              id="lat-jml"
              searchable={false}
              value={String(jumlahSoal)}
              onChange={(val) => setJumlahSoal(Number(val))}
              options={[
                { value: "5", label: "5 Soal", meta: "Cepat" },
                { value: "10", label: "10 Soal", meta: "Standar" },
                { value: "15", label: "15 Soal", meta: "Intensif" },
              ]}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-hairline">
          <label className="inline-flex items-center gap-2 text-sm text-secondary">
            <input
              type="checkbox"
              checked={withTimer}
              onChange={(e) => setWithTimer(e.target.checked)}
              className="w-4 h-4 rounded accent-[#165B45]"
            />
            <span>Aktifkan timer (1 menit per soal)</span>
          </label>

          <button
            type="button"
            disabled={loading !== null}
            onClick={() => void startSession("LATIHAN")}
            className="px-5 py-2.5 min-h-[44px] rounded-lg bg-ink hover:bg-pine disabled:opacity-50 text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors"
          >
            <span>
              {loading === "LATIHAN" ? "Menyiapkan..." : "Mulai Latihan Terarah"}
            </span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Subtopic Directory */}
      <div className="bg-surface rounded-xl border border-hairline p-6">
        <h3 className="font-mono text-xs uppercase tracking-wider text-muted font-semibold mb-4">
          Daftar Subtopik Bank Soal Aktif
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {subtopics.map((s) => (
            <button
              key={`${s.kategori}-${s.subtopik}`}
              type="button"
              disabled={loading !== null}
              onClick={() =>
                void startSession("LATIHAN", {
                  kategori: s.kategori,
                  subtopik: s.subtopik,
                })
              }
              className="p-3.5 rounded-lg border border-hairline bg-paper/60 hover:border-pine text-left transition-colors flex items-center justify-between gap-2"
            >
              <div className="min-w-0">
                <span className="font-mono text-[10px] font-bold text-pine block">
                  {s.kategori}
                </span>
                <span className="text-sm font-semibold text-ink truncate block">
                  {s.subtopik}
                </span>
              </div>
              <span className="font-mono text-xs text-muted shrink-0 tabular-nums">
                {s.total} soal
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

