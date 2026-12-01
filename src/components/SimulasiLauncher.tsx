"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { formatJenisFormasi } from "@/lib/format";
import { startTopLoader } from "./TopLoadingBar";
import type { PassingGradeConfig } from "@/lib/types";

interface SimulasiLauncherProps {
  passingGrades: PassingGradeConfig[];
  availableCount: number;
}

export function SimulasiLauncher({
  passingGrades,
  availableCount,
}: SimulasiLauncherProps) {
  const router = useRouter();
  const [pgId, setPgId] = useState<number>(passingGrades[0]?.id ?? 1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function launch(mode: "CAT_PENUH" | "MINI") {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/exams", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode, passingGradeId: pgId }),
      });
      const data = (await res.json()) as { sessionId?: string; error?: string };
      if (!res.ok || !data.sessionId) {
        setError(data.error ?? "Gagal memulai simulasi.");
        return;
      }
      startTopLoader();
      router.push(`/simulasi/${data.sessionId}`);
    } catch {
      setError("Koneksi terputus saat memulai simulasi.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="bg-surface rounded-xl border border-hairline p-6 space-y-5">
      <div>
        <span className="font-mono text-[11px] uppercase tracking-wider text-pine font-semibold">
          SIM-1 &amp; SIM-2 · Mode Fokus CAT BKN
        </span>
        <h2 className="text-xl font-bold text-ink mt-1">Mulai Paket Simulasi CAT</h2>
        <p className="text-sm text-secondary mt-1">
          Bank soal aktif saat ini berisi{" "}
          <strong className="font-mono text-ink">{availableCount}</strong> soal
          terverifikasi (TWK, TIU, TKP). Durasi otomatis diskalakan proporsional sesuai
          pola CAT BKN (110 soal / 100 menit).
        </p>
      </div>

      <div>
        <label
          htmlFor="pg-select"
          className="block font-mono text-[11px] uppercase tracking-wider text-muted mb-1.5"
        >
          Jalur Passing Grade Evaluasi
        </label>
        <select
          id="pg-select"
          value={pgId}
          onChange={(e) => setPgId(Number(e.target.value))}
          className="w-full sm:max-w-sm px-3 py-2.5 rounded-lg border border-hairline bg-paper text-sm text-ink"
        >
          {passingGrades.map((pg) => (
            <option key={pg.id} value={pg.id}>
              {formatJenisFormasi(pg.jenis_formasi)} (TWK {pg.twk_min} / TIU {pg.tiu_min} / TKP{" "}
              {pg.tkp_min}
              {pg.total_min ? ` · Total ${pg.total_min}` : ""})
            </option>
          ))}
        </select>
      </div>

      {error && (
        <div
          role="alert"
          className="p-3 rounded-lg bg-crimson-tint border border-crimson/30 text-xs text-crimson"
        >
          {error}
        </div>
      )}

      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          disabled={loading}
          onClick={() => void launch("CAT_PENUH")}
          className="px-5 py-2.5 min-h-[44px] rounded-lg bg-pine hover:bg-pine-hover disabled:opacity-50 text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors"
        >
          <span>{loading ? "Menyiapkan..." : "Mulai Simulasi CAT Lengkap"}</span>
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </button>

        <button
          type="button"
          disabled={loading}
          onClick={() => void launch("MINI")}
          className="px-5 py-2.5 min-h-[44px] rounded-lg border border-hairline bg-paper hover:border-pine disabled:opacity-50 text-ink text-sm font-semibold transition-colors"
        >
          Simulasi Mini (15 Soal · 15 Menit)
        </button>
      </div>
    </div>
  );
}

