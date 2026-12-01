"use client";

import { useState } from "react";
import { CheckCircle2, Info, XCircle } from "lucide-react";
import { formatJenisFormasi } from "@/lib/format";
import type { PassingGradeConfig } from "@/lib/types";

interface PassingGradeSimulatorProps {
  configs: PassingGradeConfig[];
}

export function PassingGradeSimulator({ configs }: PassingGradeSimulatorProps) {
  const [twk, setTwk] = useState(85);
  const [tiu, setTiu] = useState(105);
  const [tkp, setTkp] = useState(185);
  const [selectedId, setSelectedId] = useState<number>(configs[0]?.id ?? 1);

  const total = twk + tiu + tkp;
  const active = configs.find((c) => c.id === selectedId) ?? configs[0];

  function evaluate(cfg: PassingGradeConfig) {
    const passTwk = twk >= cfg.twk_min;
    const passTiu = tiu >= cfg.tiu_min;
    const passTkp = tkp >= cfg.tkp_min;
    const passTotal = cfg.total_min ? total >= cfg.total_min : true;
    const passed = passTwk && passTiu && passTkp && passTotal;
    return { passTwk, passTiu, passTkp, passTotal, passed };
  }

  const activeEval = active ? evaluate(active) : null;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Sliders */}
        <div className="lg:col-span-7 bg-surface rounded-xl border border-hairline p-6 space-y-6">
          <div>
            <span className="font-mono text-[11px] uppercase tracking-wider text-muted block mb-2">
              Pilih Jalur Formasi
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {configs.map((cfg) => (
                <button
                  key={cfg.id}
                  type="button"
                  onClick={() => setSelectedId(cfg.id)}
                  className={`px-3 py-2.5 min-h-[44px] rounded-lg border text-xs font-semibold transition-colors ${
                    cfg.id === selectedId
                      ? "bg-pine text-white border-pine"
                      : "bg-paper border-hairline text-ink hover:border-pine"
                  }`}
                >
                  {formatJenisFormasi(cfg.jenis_formasi)}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-5 pt-2">
            {/* TWK Slider */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="slider-twk" className="text-sm font-semibold text-ink">
                  TWK (Tes Wawasan Kebangsaan)
                </label>
                <span className="font-mono text-sm font-bold text-ink tabular-nums">
                  {twk} / 150
                  {active && active.twk_min > 0 && (
                    <span className="text-xs font-normal text-muted ml-2">
                      (PG: {active.twk_min})
                    </span>
                  )}
                </span>
              </div>
              <input
                id="slider-twk"
                type="range"
                min={0}
                max={150}
                step={5}
                value={twk}
                onChange={(e) => setTwk(Number(e.target.value))}
                className="w-full accent-[#165B45]"
              />
            </div>

            {/* TIU Slider */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="slider-tiu" className="text-sm font-semibold text-ink">
                  TIU (Tes Intelegensia Umum)
                </label>
                <span className="font-mono text-sm font-bold text-ink tabular-nums">
                  {tiu} / 175
                  {active && active.tiu_min > 0 && (
                    <span className="text-xs font-normal text-muted ml-2">
                      (PG: {active.tiu_min})
                    </span>
                  )}
                </span>
              </div>
              <input
                id="slider-tiu"
                type="range"
                min={0}
                max={175}
                step={5}
                value={tiu}
                onChange={(e) => setTiu(Number(e.target.value))}
                className="w-full accent-[#165B45]"
              />
            </div>

            {/* TKP Slider */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="slider-tkp" className="text-sm font-semibold text-ink">
                  TKP (Tes Karakteristik Pribadi)
                </label>
                <span className="font-mono text-sm font-bold text-ink tabular-nums">
                  {tkp} / 225
                  {active && active.tkp_min > 0 && (
                    <span className="text-xs font-normal text-muted ml-2">
                      (PG: {active.tkp_min})
                    </span>
                  )}
                </span>
              </div>
              <input
                id="slider-tkp"
                type="range"
                min={0}
                max={225}
                step={1}
                value={tkp}
                onChange={(e) => setTkp(Number(e.target.value))}
                className="w-full accent-[#165B45]"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-hairline flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setTwk(65);
                setTiu(80);
                setTkp(166);
              }}
              className="px-3 py-1.5 rounded-md bg-paper border border-hairline hover:border-pine text-xs font-medium text-secondary"
            >
              Pas Batas Umum (311)
            </button>
            <button
              type="button"
              onClick={() => {
                setTwk(105);
                setTiu(130);
                setTkp(195);
              }}
              className="px-3 py-1.5 rounded-md bg-paper border border-hairline hover:border-pine text-xs font-medium text-secondary"
            >
              Target Aman (430)
            </button>
            <button
              type="button"
              onClick={() => {
                setTwk(60);
                setTiu(75);
                setTkp(160);
              }}
              className="px-3 py-1.5 rounded-md bg-paper border border-hairline hover:border-pine text-xs font-medium text-secondary"
            >
              Simulasi Belum Lulus (295)
            </button>
          </div>
        </div>

        {/* Right: Result Dossier */}
        <div className="lg:col-span-5 bg-surface rounded-xl border border-hairline overflow-hidden">
          <div className="px-5 py-4 bg-stone/60 border-b border-hairline flex items-center justify-between">
            <span className="font-mono text-xs font-semibold uppercase tracking-wider text-ink">
              Hasil Simulasi ({active ? formatJenisFormasi(active.jenis_formasi) : "-"})
            </span>
            <span className="font-mono text-xs font-bold text-pine tabular-nums">
              {total} / 550
            </span>
          </div>

          <div className="p-6 space-y-5">
            {active && activeEval && (
              <>
                <div
                  className={`p-4 rounded-xl border flex items-start gap-3 ${
                    activeEval.passed
                      ? "bg-pine-tint border-pine/30 text-pine"
                      : "bg-crimson-tint border-crimson/30 text-crimson"
                  }`}
                >
                  {activeEval.passed ? (
                    <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
                  ) : (
                    <XCircle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
                  )}
                  <div>
                    <p className="font-bold text-sm">
                      {activeEval.passed
                        ? "MEMENUHI AMBANG BATAS SKD"
                        : "BELUM MEMENUHI AMBANG BATAS"}
                    </p>
                    <p className="text-xs mt-1 opacity-90">
                      {activeEval.passed
                        ? "Skor memenuhi syarat minimal untuk jalur ini. Masuk pemeringkatan 3x formasi menuju SKB bergantung pada skor pesaing."
                        : "Perbaiki komponen yang masih di bawah batas minimal di bawah ini."}
                    </p>
                  </div>
                </div>

                <div className="divide-y divide-hairline border border-hairline rounded-lg overflow-hidden text-xs font-mono tabular-nums">
                  <div className="px-4 py-3 bg-paper flex items-center justify-between">
                    <span className="text-secondary">TWK (min {active.twk_min})</span>
                    <span className={activeEval.passTwk ? "text-pine font-bold" : "text-crimson font-bold"}>
                      {twk} {activeEval.passTwk ? "LULUS" : `KURANG ${active.twk_min - twk}`}
                    </span>
                  </div>
                  <div className="px-4 py-3 bg-surface flex items-center justify-between">
                    <span className="text-secondary">TIU (min {active.tiu_min})</span>
                    <span className={activeEval.passTiu ? "text-pine font-bold" : "text-crimson font-bold"}>
                      {tiu} {activeEval.passTiu ? "LULUS" : `KURANG ${active.tiu_min - tiu}`}
                    </span>
                  </div>
                  <div className="px-4 py-3 bg-paper flex items-center justify-between">
                    <span className="text-secondary">TKP (min {active.tkp_min})</span>
                    <span className={activeEval.passTkp ? "text-pine font-bold" : "text-crimson font-bold"}>
                      {tkp} {activeEval.passTkp ? "LULUS" : `KURANG ${active.tkp_min - tkp}`}
                    </span>
                  </div>
                  {active.total_min && (
                    <div className="px-4 py-3 bg-surface flex items-center justify-between">
                      <span className="text-secondary">Kumulatif (min {active.total_min})</span>
                      <span className={activeEval.passTotal ? "text-pine font-bold" : "text-crimson font-bold"}>
                        {total} {activeEval.passTotal ? "LULUS" : `KURANG ${active.total_min - total}`}
                      </span>
                    </div>
                  )}
                </div>

                <div className="p-3.5 rounded-lg bg-ochre-tint/70 border border-ochre/20 text-xs text-ink flex items-start gap-2 leading-relaxed">
                  <Info className="w-4 h-4 text-ochre shrink-0 mt-0.5" aria-hidden="true" />
                  <span>
                    Sumber acuan: <strong>{active.sumber}</strong>. Angka akan diperbarui
                    otomatis begitu KepmenPANRB 2026 resmi diterbitkan.
                  </span>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Comparison Matrix Across All Formation Types */}
      <div className="bg-surface rounded-xl border border-hairline overflow-hidden">
        <div className="px-5 py-3.5 bg-stone/60 border-b border-hairline">
          <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-ink">
            Status Skor ({total}) di Seluruh Jalur Formasi
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-hairline bg-paper font-mono text-[11px] uppercase text-muted">
                <th className="py-3 px-4">Jalur Formasi</th>
                <th className="py-3 px-4">Min TWK</th>
                <th className="py-3 px-4">Min TIU</th>
                <th className="py-3 px-4">Min TKP</th>
                <th className="py-3 px-4">Min Total</th>
                <th className="py-3 px-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline font-mono tabular-nums">
              {configs.map((cfg) => {
                const ev = evaluate(cfg);
                return (
                  <tr key={cfg.id} className="hover:bg-paper/60">
                    <td className="py-3 px-4 font-sans font-semibold text-ink">
                      {formatJenisFormasi(cfg.jenis_formasi)}
                    </td>
                    <td className="py-3 px-4">{cfg.twk_min || "-"}</td>
                    <td className="py-3 px-4">{cfg.tiu_min || "-"}</td>
                    <td className="py-3 px-4">{cfg.tkp_min || "-"}</td>
                    <td className="py-3 px-4">{cfg.total_min ?? "-"}</td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-2 py-0.5 rounded font-semibold ${
                          ev.passed
                            ? "bg-pine-tint text-pine"
                            : "bg-crimson-tint text-crimson"
                        }`}
                      >
                        {ev.passed ? "LULUS PG" : "BELUM"}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

