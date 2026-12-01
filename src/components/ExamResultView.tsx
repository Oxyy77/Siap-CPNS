import Link from "next/link";
import { Clock, RotateCcw } from "lucide-react";
import type { ExamAnswerReview, ExamSessionSummary, KategoriSoal } from "@/lib/types";
import { ReportModal } from "./ReportModal";

interface ExamResultViewProps {
  session: ExamSessionSummary;
  counts: { twk: number; tiu: number; tkp: number };
  thresholds: { twk: number; tiu: number; tkp: number; sumber: string };
  avgSecondsPerQuestion: number;
  subtopicBreakdown: {
    kategori: KategoriSoal;
    subtopik: string;
    total: number;
    maxScoreCount: number;
    avgScore: number;
    avgSeconds: number;
  }[];
  answers: ExamAnswerReview[];
  retryHref: string;
  backHref: string;
  backLabel: string;
}

export function ExamResultView({
  session,
  counts,
  thresholds,
  avgSecondsPerQuestion,
  subtopicBreakdown,
  answers,
  retryHref,
  backHref,
  backLabel,
}: ExamResultViewProps) {
  const maxTotal = (counts.twk + counts.tiu + counts.tkp) * 5;

  return (
    <div className="max-w-[1000px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Score Summary Ledger */}
      <div className="bg-surface rounded-xl border border-hairline p-6 sm:p-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-hairline">
          <div>
            <span className="font-mono text-[11px] uppercase tracking-widest text-muted">
              Laporan Hasil · {session.mode.replace("_", " ")}
            </span>
            <h1 className="text-2xl sm:text-3xl font-bold text-ink mt-1">
              Evaluasi &amp;{" "}
              <span className="font-serif italic font-normal text-pine">
                Pembahasan
              </span>
            </h1>
          </div>

          {session.status_lulus !== null && (
            <span
              className={`px-3.5 py-1.5 rounded-lg font-mono text-xs font-bold border self-start sm:self-center ${
                session.status_lulus
                  ? "bg-pine-tint text-pine border-pine/30"
                  : "bg-crimson-tint text-crimson border-crimson/30"
              }`}
            >
              {session.status_lulus
                ? "LULUS AMBANG BATAS"
                : "BELUM MEMENUHI AMBANG BATAS"}
            </span>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 my-6 font-mono tabular-nums">
          <div className="p-4 rounded-lg bg-paper border border-hairline">
            <div className="text-[11px] uppercase text-muted">
              TWK {counts.twk > 0 ? `(PG: ${thresholds.twk})` : ""}
            </div>
            <div className="text-2xl font-bold text-ink mt-1">{session.skor_twk}</div>
            <div className="text-[11px] text-secondary mt-0.5">
              Maks {counts.twk * 5}
            </div>
          </div>
          <div className="p-4 rounded-lg bg-paper border border-hairline">
            <div className="text-[11px] uppercase text-muted">
              TIU {counts.tiu > 0 ? `(PG: ${thresholds.tiu})` : ""}
            </div>
            <div className="text-2xl font-bold text-ink mt-1">{session.skor_tiu}</div>
            <div className="text-[11px] text-secondary mt-0.5">
              Maks {counts.tiu * 5}
            </div>
          </div>
          <div className="p-4 rounded-lg bg-paper border border-hairline">
            <div className="text-[11px] uppercase text-muted">
              TKP {counts.tkp > 0 ? `(PG: ${thresholds.tkp})` : ""}
            </div>
            <div className="text-2xl font-bold text-ink mt-1">{session.skor_tkp}</div>
            <div className="text-[11px] text-secondary mt-0.5">
              Maks {counts.tkp * 5}
            </div>
          </div>
          <div className="p-4 rounded-lg bg-pine-tint border border-pine/30">
            <div className="text-[11px] uppercase text-pine font-semibold">
              Total Skor
            </div>
            <div className="text-2xl font-bold text-pine mt-1">
              {session.skor_total}
            </div>
            <div className="text-[11px] text-pine/80 mt-0.5">Maks {maxTotal}</div>
          </div>
          <div className="p-4 rounded-lg bg-paper border border-hairline col-span-2 sm:col-span-1">
            <div className="text-[11px] uppercase text-muted inline-flex items-center gap-1">
              <Clock className="w-3 h-3" aria-hidden="true" />
              Rata Waktu
            </div>
            <div className="text-2xl font-bold text-ink mt-1">
              {avgSecondsPerQuestion}d
            </div>
            <div className="text-[11px] text-secondary mt-0.5">per soal</div>
          </div>
        </div>

        <p className="text-xs text-muted font-mono mb-5">
          Acuan ambang batas proporsional: {thresholds.sumber}.
        </p>

        <div className="flex flex-wrap gap-3">
          <Link
            href={retryHref}
            className="px-4 py-2.5 min-h-[44px] rounded-lg bg-pine hover:bg-pine-hover text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            <span>Latihan / Simulasi Lagi</span>
          </Link>
          <Link
            href={backHref}
            className="px-4 py-2.5 min-h-[44px] rounded-lg border border-hairline bg-surface hover:bg-stone text-ink text-sm font-semibold inline-flex items-center transition-colors"
          >
            {backLabel}
          </Link>
        </div>
      </div>

      {/* Subtopic Strength & Weakness Map (SIM-3) */}
      <div className="bg-surface rounded-xl border border-hairline overflow-hidden">
        <div className="px-6 py-4 bg-stone/60 border-b border-hairline flex items-center justify-between">
          <h2 className="font-mono text-xs uppercase tracking-wider font-semibold text-ink">
            Peta Kekuatan &amp; Kelemahan Per Subtopik (Terlemah di Atas)
          </h2>
          <span className="font-mono text-[11px] text-muted">
            {subtopicBreakdown.length} subtopik
          </span>
        </div>
        <div className="divide-y divide-hairline">
          {subtopicBreakdown.map((sub) => {
            const pct = Math.round((sub.avgScore / 5) * 100);
            return (
              <div
                key={`${sub.kategori}-${sub.subtopik}`}
                className="px-6 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-stone text-ink mr-2">
                    {sub.kategori}
                  </span>
                  <span className="text-sm font-semibold text-ink">{sub.subtopik}</span>
                </div>
                <div className="flex items-center gap-4 font-mono text-xs tabular-nums">
                  <span className="text-secondary">
                    Skor maks: {sub.maxScoreCount}/{sub.total}
                  </span>
                  <span className="text-muted">{sub.avgSeconds} dtk/soal</span>
                  <span
                    className={`font-bold ${
                      pct >= 80
                        ? "text-pine"
                        : pct >= 50
                          ? "text-ochre"
                          : "text-crimson"
                    }`}
                  >
                    {sub.avgScore}/5 ({pct}%)
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Detailed Pembahasan Per Soal */}
      <div className="space-y-4">
        <h2 className="font-mono text-xs uppercase tracking-widest text-muted font-semibold px-1">
          Pembahasan Lengkap ({answers.length} Soal)
        </h2>

        {answers.map((ans) => {
          const isOptimal = ans.skor_didapat === 5;
          const bestEntry = Object.entries(ans.kunci_atau_bobot).sort(
            (a, b) => b[1] - a[1]
          )[0];
          const bestKode = bestEntry?.[0] ?? "A";
          const bestOpt = ans.opsi.find((o) => o.kode === bestKode);
          const userOpt = ans.opsi.find((o) => o.kode === ans.jawaban_user);

          return (
            <article
              key={ans.soal_id}
              className="bg-surface rounded-xl border border-hairline p-5 sm:p-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-hairline mb-4">
                <div className="font-mono text-xs">
                  <span className="font-bold text-ink">
                    Soal {String(ans.urutan).padStart(2, "0")}
                  </span>
                  <span className="mx-1.5 text-muted">·</span>
                  <span className="text-pine font-semibold">
                    {ans.kategori} · {ans.subtopik}
                  </span>
                  <span className="mx-1.5 text-muted">·</span>
                  <span className="text-muted tabular-nums">{ans.durasi_detik} dtk</span>
                </div>
                <div className="flex items-center gap-3">
                  <ReportModal
                    targetType="SOAL"
                    soalId={ans.soal_id}
                    label="Laporkan Soal"
                  />
                  <span
                    className={`px-2.5 py-0.5 rounded font-mono text-xs font-bold tabular-nums ${
                      isOptimal
                        ? "bg-pine-tint text-pine"
                        : "bg-crimson-tint text-crimson"
                    }`}
                  >
                    Skor: +{ans.skor_didapat}
                  </span>
                </div>
              </div>

              <p className="text-sm sm:text-base text-ink leading-relaxed mb-4 whitespace-pre-line">
                {ans.pertanyaan}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs mb-4">
                <div className="p-3 rounded-lg bg-paper border border-hairline">
                  <span className="font-mono text-[10px] uppercase text-muted block mb-0.5">
                    Jawaban Kamu
                  </span>
                  <span
                    className={`font-semibold ${
                      !ans.jawaban_user
                        ? "text-muted"
                        : isOptimal
                          ? "text-pine"
                          : "text-crimson"
                    }`}
                  >
                    {ans.jawaban_user && userOpt
                      ? `[${ans.jawaban_user}] ${userOpt.teks}`
                      : "Tidak dijawab"}
                  </span>
                </div>

                <div className="p-3 rounded-lg bg-pine-tint/60 border border-pine/20">
                  <span className="font-mono text-[10px] uppercase text-pine block mb-0.5">
                    {ans.kategori === "TKP"
                      ? "Opsi Bobot Tertinggi (5)"
                      : "Kunci Jawaban (+5)"}
                  </span>
                  <span className="font-semibold text-ink">
                    [{bestKode}] {bestOpt?.teks}
                  </span>
                </div>
              </div>

              <div className="p-3.5 rounded-lg bg-paper border border-hairline text-xs sm:text-sm text-secondary leading-relaxed">
                <strong className="text-ink">Pembahasan:</strong> {ans.pembahasan}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}

