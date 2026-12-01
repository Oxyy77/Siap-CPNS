"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Cloud,
  CloudOff,
  Flag,
} from "lucide-react";
import { formatTimerSeconds } from "@/lib/format";
import type { ExamQuestionClient, ExamSessionSummary } from "@/lib/types";
import { startTopLoader } from "./TopLoadingBar";

interface CatPaperShellProps {
  session: ExamSessionSummary;
  initialQuestions: ExamQuestionClient[];
  resultHref: string;
  exitHref: string;
  allowInstantCheck?: boolean;
}

interface InstantFeedback {
  skor_didapat: number;
  kunci_atau_bobot: Record<string, number>;
  pembahasan: string;
}

const MODE_LABELS: Record<string, string> = {
  MINI: "Simulasi Mini Tryout SKD",
  CAT_PENUH: "Simulasi CAT SKD Penuh",
  LATIHAN: "Latihan Soal SKD",
  KUIS_HARIAN: "Kuis Mikro 5 Menit",
  DRILL_SALAH: "Drill Soal Salah",
};

export function CatPaperShell({
  session,
  initialQuestions,
  resultHref,
  exitHref,
  allowInstantCheck = false,
}: CatPaperShellProps) {
  const router = useRouter();
  const storageKey = `siapcpns:exam:${session.id}`;

  const [questions, setQuestions] = useState<ExamQuestionClient[]>(initialQuestions);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [remainingSec, setRemainingSec] = useState<number | null>(() => {
    if (!session.batas_waktu_detik) return null;
    const elapsed = Math.floor(
      (Date.now() - new Date(session.started_at).getTime()) / 1000
    );
    return Math.max(0, session.batas_waktu_detik - elapsed);
  });
  const [syncState, setSyncState] = useState<"synced" | "saving" | "offline">("synced");
  const [submitting, setSubmitting] = useState(false);
  const [confirmFinish, setConfirmFinish] = useState(false);
  const [feedbackMap, setFeedbackMap] = useState<Record<number, InstantFeedback>>({});
  const [checkingId, setCheckingId] = useState<number | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const questionsRef = useRef(questions);
  questionsRef.current = questions;

  // Restore locally autosaved answers if browser reloaded or connection dropped (SIM-2)
  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (!raw) return;
      const saved = JSON.parse(raw) as Record<
        number,
        { jawaban_user: ExamQuestionClient["jawaban_user"]; is_ragu: boolean; durasi_detik: number }
      >;
      setQuestions((prev) =>
        prev.map((q) => {
          const local = saved[q.soal_id];
          if (!local) return q;
          return {
            ...q,
            jawaban_user: local.jawaban_user ?? q.jawaban_user,
            is_ragu: local.is_ragu ?? q.is_ragu,
            durasi_detik: Math.max(q.durasi_detik, local.durasi_detik ?? 0),
          };
        })
      );
    } catch {
      // Ignore corrupt local cache
    }
  }, [storageKey]);

  // Persist to localStorage on every change
  const persistLocal = useCallback(
    (list: ExamQuestionClient[]) => {
      try {
        const snapshot: Record<
          number,
          { jawaban_user: ExamQuestionClient["jawaban_user"]; is_ragu: boolean; durasi_detik: number }
        > = {};
        for (const q of list) {
          snapshot[q.soal_id] = {
            jawaban_user: q.jawaban_user,
            is_ragu: q.is_ragu,
            durasi_detik: q.durasi_detik,
          };
        }
        localStorage.setItem(storageKey, JSON.stringify(snapshot));
      } catch {
        // Ignore quota errors
      }
    },
    [storageKey]
  );

  // Periodic sync to server
  const syncQuestionToServer = useCallback(
    async (item: ExamQuestionClient) => {
      setSyncState("saving");
      try {
        const res = await fetch(`/api/exams/${session.id}/answer`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            updates: [
              {
                soalId: item.soal_id,
                jawabanUser: item.jawaban_user,
                isRagu: item.is_ragu,
                durasiDetik: item.durasi_detik,
              },
            ],
          }),
        });
        setSyncState(res.ok ? "synced" : "offline");
      } catch {
        setSyncState("offline");
      }
    },
    [session.id]
  );

  const handleFinish = useCallback(async () => {
    if (submitting) return;
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const payload = {
        answers: questionsRef.current.map((q) => ({
          soalId: q.soal_id,
          jawabanUser: q.jawaban_user,
          isRagu: q.is_ragu,
          durasiDetik: q.durasi_detik,
        })),
      };
      const res = await fetch(`/api/exams/${session.id}/finish`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        setErrorMsg(data.error ?? "Gagal mengirim jawaban. Coba lagi.");
        setSubmitting(false);
        return;
      }
      try {
        localStorage.removeItem(storageKey);
      } catch {
        // Ignore
      }
      startTopLoader();
      router.push(resultHref);
      router.refresh();
    } catch {
      setErrorMsg("Koneksi terputus. Jawaban aman tersimpan lokal; coba klik Selesai lagi saat online.");
      setSubmitting(false);
    }
  }, [resultHref, router, session.id, storageKey, submitting]);

  // 1-second timer tick + per-question duration tracker
  useEffect(() => {
    const interval = setInterval(() => {
      setQuestions((prev) => {
        const updated = prev.map((q, idx) =>
          idx === currentIdx ? { ...q, durasi_detik: q.durasi_detik + 1 } : q
        );
        persistLocal(updated);
        return updated;
      });

      setRemainingSec((prev) => {
        if (prev === null) return null;
        if (prev <= 1) {
          clearInterval(interval);
          void handleFinish();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [currentIdx, handleFinish, persistLocal]);

  const currentQuestion = questions[currentIdx];

  const handleSelectOption = useCallback(
    async (kode: "A" | "B" | "C" | "D" | "E") => {
      if (!currentQuestion) return;
      const updatedItem: ExamQuestionClient = {
        ...currentQuestion,
        jawaban_user: kode,
      };
      setQuestions((prev) => {
        const next = prev.map((q, i) => (i === currentIdx ? updatedItem : q));
        persistLocal(next);
        return next;
      });

      if (allowInstantCheck) {
        setCheckingId(updatedItem.soal_id);
        try {
          const res = await fetch(`/api/exams/${session.id}/answer`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              soalId: updatedItem.soal_id,
              jawabanUser: kode,
              durasiDetik: updatedItem.durasi_detik,
            }),
          });
          if (res.ok) {
            const fb = (await res.json()) as InstantFeedback;
            setFeedbackMap((prev) => ({ ...prev, [updatedItem.soal_id]: fb }));
            setSyncState("synced");
          } else {
            setSyncState("offline");
          }
        } catch {
          setSyncState("offline");
        } finally {
          setCheckingId(null);
        }
      } else {
        void syncQuestionToServer(updatedItem);
      }
    },
    [allowInstantCheck, currentIdx, currentQuestion, persistLocal, session.id, syncQuestionToServer]
  );

  const handleToggleRagu = useCallback(() => {
    if (!currentQuestion) return;
    const updatedItem: ExamQuestionClient = {
      ...currentQuestion,
      is_ragu: !currentQuestion.is_ragu,
    };
    setQuestions((prev) => {
      const next = prev.map((q, i) => (i === currentIdx ? updatedItem : q));
      persistLocal(next);
      return next;
    });
    void syncQuestionToServer(updatedItem);
  }, [currentIdx, currentQuestion, persistLocal, syncQuestionToServer]);

  // Keyboard shortcuts: A-E, R, ArrowLeft, ArrowRight (SIM-2)
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (confirmFinish) {
        if (e.key === "Escape") setConfirmFinish(false);
        return;
      }
      const tag = (document.activeElement?.tagName ?? "").toUpperCase();
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;

      const key = e.key.toLowerCase();
      const map: Record<string, "A" | "B" | "C" | "D" | "E"> = {
        a: "A",
        b: "B",
        c: "C",
        d: "D",
        e: "E",
      };
      if (map[key]) {
        e.preventDefault();
        void handleSelectOption(map[key]);
      } else if (key === "r") {
        e.preventDefault();
        handleToggleRagu();
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        setCurrentIdx((i) => Math.min(questions.length - 1, i + 1));
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        setCurrentIdx((i) => Math.max(0, i - 1));
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [confirmFinish, handleSelectOption, handleToggleRagu, questions.length]);

  const answeredCount = questions.filter((q) => q.jawaban_user !== null).length;
  const raguCount = questions.filter((q) => q.is_ragu).length;
  const emptyCount = questions.length - answeredCount;
  const progressPct =
    questions.length > 0 ? Math.round((answeredCount / questions.length) * 100) : 0;

  const timerTone =
    remainingSec !== null && remainingSec < 300
      ? "border-crimson bg-crimson-tint text-crimson"
      : remainingSec !== null && remainingSec < 900
        ? "border-ochre bg-ochre-tint text-ochre"
        : "border-hairline bg-paper text-ink";

  const currentFeedback = currentQuestion
    ? feedbackMap[currentQuestion.soal_id]
    : undefined;

  if (!currentQuestion) {
    return (
      <div className="p-10 text-center text-sm text-secondary">
        Soal tidak tersedia pada sesi ini.
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col min-h-screen bg-paper">
      {/* Slim Sticky Focus Header */}
      <header className="sticky top-0 z-40 bg-surface border-b border-hairline">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => router.push(exitHref)}
              className="p-2 min-w-[36px] min-h-[36px] rounded-lg text-secondary hover:bg-stone hover:text-ink transition-colors flex items-center justify-center"
              aria-label="Keluar dari layar ujian"
              title="Keluar"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            </button>
            <div className="truncate">
              <h1 className="font-bold text-sm text-ink truncate">
                {MODE_LABELS[session.mode] ?? "Simulasi CAT SKD"}
              </h1>
              <p className="font-mono text-[11px] text-muted hidden sm:block">
                {session.filter_kategori
                  ? `${session.filter_kategori}${session.filter_subtopik ? ` · ${session.filter_subtopik}` : ""}`
                  : "TWK · TIU · TKP"}{" "}
                · Mode Fokus Editorial
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {remainingSec !== null && (
              <div
                aria-label="Sisa waktu ujian"
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border font-mono text-sm font-bold tabular-nums ${timerTone}`}
              >
                <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{formatTimerSeconds(remainingSec)}</span>
              </div>
            )}

            <button
              type="button"
              onClick={() => setConfirmFinish(true)}
              className="px-3.5 py-1.5 min-h-[38px] rounded-lg bg-pine hover:bg-pine-hover text-white text-xs sm:text-sm font-semibold transition-colors"
            >
              Selesai
            </button>
          </div>
        </div>
        {/* Thin Progress Bar */}
        <div className="w-full h-[3px] bg-stone">
          <div
            className="h-full bg-pine transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </header>

      {errorMsg && (
        <div className="max-w-[1280px] w-full mx-auto px-4 sm:px-6 pt-4">
          <div
            role="alert"
            className="p-3 rounded-lg bg-crimson-tint border border-crimson/30 text-xs text-crimson font-medium"
          >
            {errorMsg}
          </div>
        </div>
      )}

      {/* Active Workspace */}
      <div className="max-w-[1280px] w-full mx-auto px-4 sm:px-6 py-6 flex-1 grid grid-cols-1 lg:grid-cols-[1fr_300px] gap-6 items-start">
        {/* Left: Paper Question Sheet */}
        <section className="bg-surface rounded-xl border border-hairline p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-hairline mb-6">
            <div className="flex items-center gap-2.5 font-mono text-xs">
              <span className="font-bold text-ink tabular-nums">
                {String(currentIdx + 1).padStart(2, "0")} /{" "}
                {String(questions.length).padStart(2, "0")}
              </span>
              <span className="text-muted">·</span>
              <span className="font-semibold text-pine uppercase">
                {currentQuestion.kategori} · {currentQuestion.subtopik}
              </span>
            </div>

            <span className="font-mono text-[11px] text-muted inline-flex items-center gap-1">
              {syncState === "offline" ? (
                <>
                  <CloudOff className="w-3.5 h-3.5 text-ochre" aria-hidden="true" />
                  <span className="text-ochre">Tersimpan lokal (offline)</span>
                </>
              ) : (
                <>
                  <Cloud className="w-3.5 h-3.5 text-pine" aria-hidden="true" />
                  <span>{syncState === "saving" ? "Menyimpan..." : "Tersimpan"}</span>
                </>
              )}
            </span>
          </div>

          {/* Question Body (~65ch comfortable reading width) */}
          <p className="text-base sm:text-[17px] text-ink leading-[1.7] max-w-[65ch] mb-7 whitespace-pre-line">
            {currentQuestion.pertanyaan}
          </p>

          {/* Options A-E */}
          <div className="space-y-2.5 max-w-[65ch] mb-7">
            {currentQuestion.opsi.map((opt) => {
              const isSelected = currentQuestion.jawaban_user === opt.kode;
              const optWeight = currentFeedback?.kunci_atau_bobot[opt.kode];
              const isBest = currentFeedback && optWeight === 5;

              let optCls = "border-hairline bg-surface hover:bg-paper";
              if (isBest) {
                optCls = "border-pine bg-pine-tint ring-1 ring-pine";
              } else if (isSelected) {
                optCls = "border-pine bg-pine-tint/70 ring-1 ring-pine";
              }

              return (
                <button
                  key={opt.kode}
                  type="button"
                  onClick={() => void handleSelectOption(opt.kode)}
                  className={`w-full text-left p-3.5 min-h-[48px] rounded-lg border transition-colors flex items-start gap-3.5 ${optCls}`}
                >
                  <span
                    className={`w-7 h-7 rounded-md font-mono text-xs font-bold flex items-center justify-center shrink-0 ${
                      isSelected || isBest
                        ? "bg-pine text-white"
                        : "bg-stone text-ink"
                    }`}
                  >
                    {opt.kode}
                  </span>
                  <span className="text-sm sm:text-[15px] text-ink leading-relaxed pt-0.5 flex-1">
                    {opt.teks}
                  </span>
                  {currentFeedback && typeof optWeight === "number" && (
                    <span className="font-mono text-xs font-bold text-pine shrink-0 pt-0.5">
                      +{optWeight}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Instant Pembahasan in LATIHAN / KUIS_HARIAN / DRILL_SALAH */}
          {allowInstantCheck && checkingId === currentQuestion.soal_id && (
            <div
              role="status"
              aria-label="Memeriksa jawaban"
              className="max-w-[65ch] mb-6 p-4 rounded-xl bg-paper border border-hairline space-y-2.5 animate-pulse"
            >
              <div className="flex justify-between">
                <div className="h-3 w-32 rounded bg-stone" />
                <div className="h-4 w-16 rounded bg-stone" />
              </div>
              <div className="h-3.5 w-full rounded bg-stone/75" />
              <div className="h-3.5 w-5/6 rounded bg-stone/60" />
            </div>
          )}

          {allowInstantCheck && currentFeedback && (
            <div className="max-w-[65ch] mb-7 p-4 rounded-xl bg-paper border border-hairline space-y-2">
              <div className="flex items-center justify-between font-mono text-xs">
                <span className="uppercase tracking-wider text-muted font-semibold">
                  Pembahasan Instan
                </span>
                <span
                  className={`px-2 py-0.5 rounded font-bold ${
                    currentFeedback.skor_didapat === 5
                      ? "bg-pine-tint text-pine"
                      : "bg-ochre-tint text-ochre"
                  }`}
                >
                  Skor: +{currentFeedback.skor_didapat}
                </span>
              </div>
              <p className="text-sm text-secondary leading-relaxed">
                {currentFeedback.pembahasan}
              </p>
            </div>
          )}

          {/* Bottom Controls: 2-row ergonomic grid on mobile, 1-row bar on desktop */}
          <div className="grid grid-cols-2 gap-2.5 sm:flex sm:items-center sm:justify-between sm:gap-3 pt-5 border-t border-hairline">
            <button
              type="button"
              onClick={handleToggleRagu}
              className={`col-span-2 sm:order-2 w-full sm:w-auto px-4 py-2.5 min-h-[44px] rounded-lg text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors ${
                currentQuestion.is_ragu
                  ? "bg-ochre text-white"
                  : "border border-ochre/40 bg-ochre-tint text-ochre"
              }`}
            >
              <Flag className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{currentQuestion.is_ragu ? "Ditandai Ragu-ragu" : "Tandai Ragu-ragu"}</span>
              <kbd className="hidden sm:inline-block ml-1 px-1.5 py-0.5 rounded bg-surface/80 text-ink font-mono text-[10px]">
                R
              </kbd>
            </button>

            <button
              type="button"
              disabled={currentIdx === 0}
              onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
              className="sm:order-1 w-full sm:w-auto px-4 py-2.5 min-h-[44px] rounded-lg border border-hairline bg-surface hover:bg-stone disabled:opacity-40 text-ink text-sm font-medium inline-flex items-center justify-center gap-1.5 transition-colors"
            >
              <ChevronLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Sebelumnya</span>
            </button>

            {currentIdx === questions.length - 1 ? (
              <button
                type="button"
                onClick={() => setConfirmFinish(true)}
                className="sm:order-3 w-full sm:w-auto px-5 py-2.5 min-h-[44px] rounded-lg bg-pine hover:bg-pine-hover text-white text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
              >
                <span>Selesai &amp; Nilai</span>
                <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() =>
                  setCurrentIdx((i) => Math.min(questions.length - 1, i + 1))
                }
                className="sm:order-3 w-full sm:w-auto px-5 py-2.5 min-h-[44px] rounded-lg bg-pine hover:bg-pine-hover text-white text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
              >
                <span>Lanjut</span>
                <ChevronRight className="w-4 h-4 shrink-0" aria-hidden="true" />
              </button>
            )}
          </div>
        </section>

        {/* Right: Question Navigation Grid & Keyboard Cheat Sheet */}
        <aside className="bg-surface rounded-xl border border-hairline p-5 space-y-5 lg:sticky lg:top-20">
          <div className="flex items-center justify-between">
            <span className="font-mono text-xs font-semibold uppercase tracking-wider text-ink">
              Navigasi Soal
            </span>
            <span className="font-mono text-xs text-pine font-semibold tabular-nums">
              {answeredCount}/{questions.length}
            </span>
          </div>

          <div className="grid grid-cols-5 gap-1.5 p-2 max-h-72 overflow-y-auto pr-1">
            {questions.map((q, idx) => {
              const isCurrent = idx === currentIdx;
              let style = "bg-paper text-ink border-hairline hover:bg-stone";
              if (q.is_ragu) style = "bg-ochre text-white border-ochre";
              else if (q.jawaban_user) style = "bg-pine text-white border-pine";

              return (
                <button
                  key={q.soal_id}
                  type="button"
                  onClick={() => setCurrentIdx(idx)}
                  aria-label={`Soal nomor ${idx + 1}`}
                  className={`h-10 rounded-lg border font-mono text-xs font-bold transition-colors tabular-nums ${style} ${
                    isCurrent ? "ring-2 ring-ink ring-offset-1" : ""
                  }`}
                >
                  {String(idx + 1).padStart(2, "0")}
                </button>
              );
            })}
          </div>

          {/* Legend */}
          <div className="space-y-2 pt-4 border-t border-hairline text-xs text-secondary">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-2">
                <span className="w-3 h-3 rounded-sm bg-pine inline-block" />
                Terjawab
              </span>
              <span className="font-mono tabular-nums">{answeredCount}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-2">
                <span className="w-3 h-3 rounded-sm bg-ochre inline-block" />
                Ragu-ragu
              </span>
              <span className="font-mono tabular-nums">{raguCount}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-2">
                <span className="w-3 h-3 rounded-sm bg-paper border border-hairline inline-block" />
                Belum dijawab
              </span>
              <span className="font-mono tabular-nums">{emptyCount}</span>
            </div>
          </div>

          {/* Shortcut Cheat Sheet */}
          <div className="pt-4 border-t border-hairline">
            <span className="font-mono text-[10px] uppercase tracking-wider text-muted block mb-2.5">
              Shortcut Keyboard
            </span>
            <div className="space-y-1.5 text-xs text-secondary font-mono">
              <div className="flex justify-between">
                <span>Pilih jawaban</span>
                <span className="px-1.5 py-0.5 rounded bg-stone text-ink">A – E</span>
              </div>
              <div className="flex justify-between">
                <span>Tandai ragu</span>
                <span className="px-1.5 py-0.5 rounded bg-stone text-ink">R</span>
              </div>
              <div className="flex justify-between">
                <span>Pindah soal</span>
                <span className="px-1.5 py-0.5 rounded bg-stone text-ink">← / →</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setConfirmFinish(true)}
            className="w-full py-2.5 min-h-[44px] rounded-lg bg-ink hover:bg-pine text-white text-sm font-semibold transition-colors"
          >
            Selesai &amp; Lihat Pembahasan
          </button>
        </aside>
      </div>

      {/* Finish Confirmation Modal */}
      {confirmFinish && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Konfirmasi selesaikan ujian"
          className="fixed inset-0 z-50 bg-ink/50 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget && !submitting) setConfirmFinish(false);
          }}
        >
          <div className="bg-surface rounded-xl border border-hairline max-w-md w-full p-6 space-y-4 shadow-[0_16px_40px_rgba(22,22,20,0.18)]">
            <h2 className="font-bold text-lg text-ink">Selesaikan Sesi Sekarang?</h2>
            <p className="text-sm text-secondary leading-relaxed">
              Kamu telah menjawab{" "}
              <strong className="text-ink font-mono">
                {answeredCount}/{questions.length}
              </strong>{" "}
              soal ({emptyCount} kosong, {raguCount} ragu-ragu). Setelah diselesaikan,
              skor akan dihitung di server dan pembahasan lengkap akan terbuka.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={submitting}
                onClick={() => setConfirmFinish(false)}
                className="px-4 py-2.5 min-h-[44px] rounded-lg border border-hairline bg-surface hover:bg-stone text-sm font-semibold text-ink"
              >
                Lanjut Mengerjakan
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => void handleFinish()}
                className="px-5 py-2.5 min-h-[44px] rounded-lg bg-pine hover:bg-pine-hover disabled:opacity-50 text-white text-sm font-semibold"
              >
                {submitting ? "Menilai..." : "Ya, Selesai & Nilai"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
