"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ExternalLink, FileWarning, Plus, Trash2 } from "lucide-react";
import {
  formatGajiRange,
  formatJenjangLabel,
  formatNumberID,
  getMonogram,
  toTitleCaseJabatan,
} from "@/lib/format";
import type { PrioritasTarget, SavedFormasiItem } from "@/lib/types";

interface TargetLedgerClientProps {
  initialTargets: SavedFormasiItem[];
}

export function TargetLedgerClient({ initialTargets }: TargetLedgerClientProps) {
  const router = useRouter();
  const [targets, setTargets] = useState<SavedFormasiItem[]>(initialTargets);
  const [toast, setToast] = useState<string | null>(null);
  const [savingNoteId, setSavingNoteId] = useState<number | null>(null);

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 2500);
  }

  async function handlePriorityChange(savedId: number, prioritas: PrioritasTarget) {
    setTargets((prev) =>
      prev.map((t) => (t.id === savedId ? { ...t, prioritas } : t))
    );
    const res = await fetch(`/api/targets/${savedId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prioritas }),
    });
    if (res.ok) {
      showToast("Prioritas target diperbarui");
    }
  }

  async function handleNoteBlur(savedId: number, catatan: string) {
    setSavingNoteId(savedId);
    try {
      const res = await fetch(`/api/targets/${savedId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ catatan }),
      });
      if (res.ok) showToast("Catatan pribadi tersimpan");
    } finally {
      setSavingNoteId(null);
    }
  }

  async function handleToggleCheck(
    savedId: number,
    checklistId: number,
    nextDone: boolean
  ) {
    setTargets((prev) =>
      prev.map((t) =>
        t.id === savedId
          ? {
              ...t,
              checklist: t.checklist.map((c) =>
                c.id === checklistId ? { ...c, is_done: nextDone } : c
              ),
            }
          : t
      )
    );
    const res = await fetch(`/api/targets/checklist/${checklistId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ is_done: nextDone }),
    });
    if (!res.ok) {
      showToast("Gagal memperbarui checklist");
    }
  }

  async function handleRemoveTarget(formasiId: string) {
    const res = await fetch(`/api/targets?formasiId=${formasiId}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setTargets((prev) => prev.filter((t) => t.formasi_id !== formasiId));
      showToast("Target dihapus");
      router.refresh();
    }
  }

  return (
    <div className="space-y-6">
      {/* Anti-TMS Quick Guide (DOC-2) */}
      <details className="bg-surface rounded-xl border border-hairline overflow-hidden group">
        <summary className="px-5 py-4 flex items-center justify-between gap-3 list-none hover:bg-paper/60 transition-colors">
          <div className="flex items-center gap-2.5">
            <FileWarning className="w-4 h-4 text-ochre shrink-0" aria-hidden="true" />
            <span className="text-sm font-semibold text-ink">
              Panduan Anti-TMS 2026: Format PDF, e-Meterai &amp; Cek Domain Resmi
            </span>
          </div>
          <span className="font-mono text-xs text-pine font-semibold">
            Buka / Tutup
          </span>
        </summary>
        <div className="px-5 pb-5 pt-2 border-t border-hairline grid grid-cols-1 md:grid-cols-3 gap-4 text-xs text-secondary leading-relaxed">
          <div className="p-3.5 rounded-lg bg-paper border border-hairline">
            <strong className="text-ink block mb-1">1. Format &amp; Ukuran File</strong>
            Gunakan scan berwarna (bukan fotokopi hitam putih) berformat PDF yang terbaca
            jelas. Pastikan ukuran sesuai batas tiap kolom unggah SSCASN (umumnya 500KB–2MB).
          </div>
          <div className="p-3.5 rounded-lg bg-paper border border-hairline">
            <strong className="text-ink block mb-1">2. Surat Gabungan &amp; Meterai</strong>
            Unduh templat Surat Lamaran &amp; Pernyataan gabungan dari SSCASN, tanda tangani,
            lalu bubuhi meterai tempel atau e-meterai Rp10.000 tanpa menimpa teks penting.
          </div>
          <div className="p-3.5 rounded-lg bg-paper border border-hairline">
            <strong className="text-ink block mb-1">3. Unggah Hanya di SSCASN</strong>
            Jangan unggah KTP/dokumen identitas ke pihak ketiga. Pendaftaran resmi hanya di{" "}
            <a
              href="https://sscasn.bkn.go.id"
              target="_blank"
              rel="noopener noreferrer"
              className="text-pine underline font-semibold"
            >
              sscasn.bkn.go.id
            </a>
            .
          </div>
        </div>
      </details>

      {targets.length === 0 ? (
        <div className="bg-surface rounded-xl border border-hairline p-12 text-center">
          <p className="font-bold text-ink text-lg mb-1">Belum ada formasi target</p>
          <p className="text-sm text-secondary mb-5 max-w-md mx-auto">
            Simpan formasi dari halaman Eksplorasi agar sistem otomatis menyusun daftar
            berkas wajib 2026 beserta syarat khusus penempatannya.
          </p>
          <Link
            href="/formasi"
            className="px-5 py-2.5 min-h-[44px] rounded-lg bg-pine hover:bg-pine-hover text-white text-sm font-semibold inline-flex items-center gap-2"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Eksplorasi Formasi</span>
          </Link>
        </div>
      ) : (
        <div className="space-y-6">
          {targets.map((target) => {
            const universalDocs = target.checklist.filter((c) => c.is_universal);
            const specialDocs = target.checklist.filter((c) => !c.is_universal);
            const totalDocs = target.checklist.length;
            const doneCount = target.checklist.filter((c) => c.is_done).length;
            const pct = totalDocs > 0 ? Math.round((doneCount / totalDocs) * 100) : 0;

            return (
              <article
                key={target.id}
                className="bg-surface rounded-xl border border-hairline overflow-hidden"
              >
                <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-hairline">
                  {/* Left (5 cols): Formation Info, Priority & Personal Notes */}
                  <div className="lg:col-span-5 p-6 flex flex-col justify-between gap-5">
                    <div>
                      <div className="flex items-start justify-between gap-2 mb-3">
                        <div className="w-10 h-10 rounded-lg bg-stone text-ink font-mono text-xs font-bold flex items-center justify-center shrink-0">
                          {getMonogram(target.instansi_nama)}
                        </div>
                        <div>
                          <label htmlFor={`prio-${target.id}`} className="sr-only">
                            Prioritas target
                          </label>
                          <select
                            id={`prio-${target.id}`}
                            value={target.prioritas}
                            onChange={(e) =>
                              void handlePriorityChange(
                                target.id,
                                e.target.value as PrioritasTarget
                              )
                            }
                            className="px-2.5 py-1.5 rounded-md border border-hairline bg-paper text-xs font-semibold text-ink"
                          >
                            <option value="PILIHAN_UTAMA">Pilihan Utama</option>
                            <option value="CADANGAN">Cadangan</option>
                            <option value="PANTAU">Pantau</option>
                          </select>
                        </div>
                      </div>

                      <p className="text-xs font-medium text-pine">
                        {target.instansi_nama}
                      </p>
                      <Link
                        href={`/formasi/${target.formasi_id}`}
                        className="font-bold text-lg text-ink hover:text-pine leading-snug mt-0.5 block transition-colors"
                      >
                        {toTitleCaseJabatan(target.jabatan)}
                      </Link>
                      {target.unit_penempatan && (
                        <p className="text-xs text-muted mt-1">{target.unit_penempatan}</p>
                      )}
                      <p className="font-mono text-xs text-secondary mt-2 tabular-nums">
                        {formatGajiRange(target.gaji_min, target.gaji_max)} · Kuota{" "}
                        {formatNumberID(target.kuota)} ·{" "}
                        {target.jenjang_list
                          .slice(0, 2)
                          .map(formatJenjangLabel)
                          .join("/")}
                      </p>

                      {/* Personal Notes */}
                      <div className="mt-5">
                        <div className="flex items-center justify-between mb-1.5">
                          <label
                            htmlFor={`note-${target.id}`}
                            className="font-mono text-[10px] uppercase tracking-wider text-muted"
                          >
                            Catatan Pribadi
                          </label>
                          {savingNoteId === target.id && (
                            <span className="font-mono text-[10px] text-pine">
                              Menyimpan...
                            </span>
                          )}
                        </div>
                        <textarea
                          id={`note-${target.id}`}
                          rows={3}
                          value={target.catatan ?? ""}
                          onChange={(e) => {
                            const val = e.target.value;
                            setTargets((prev) =>
                              prev.map((t) =>
                                t.id === target.id ? { ...t, catatan: val } : t
                              )
                            );
                          }}
                          onBlur={(e) =>
                            void handleNoteBlur(target.id, e.target.value)
                          }
                          placeholder="Tulis pengingat jadwal buat SKCK, legalisir akreditasi, atau batas akhir..."
                          className="w-full p-3 rounded-lg border border-hairline bg-paper/60 text-xs text-ink placeholder:text-muted focus:outline-none focus:border-pine resize-none"
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-3 border-t border-hairline text-xs">
                      <a
                        href={target.sscasn_url || "https://sscasn.bkn.go.id"}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-semibold text-pine hover:underline inline-flex items-center gap-1"
                      >
                        <span>Buka SSCASN</span>
                        <ExternalLink className="w-3 h-3" aria-hidden="true" />
                      </a>
                      <button
                        type="button"
                        onClick={() => void handleRemoveTarget(target.formasi_id)}
                        className="text-crimson hover:underline font-medium inline-flex items-center gap-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Hapus Target</span>
                      </button>
                    </div>
                  </div>

                  {/* Right (7 cols): Dynamic Checklist Ledger */}
                  <div className="lg:col-span-7 p-6">
                    <div className="flex items-baseline justify-between mb-2">
                      <span className="font-mono text-[11px] uppercase tracking-wider text-muted font-semibold">
                        Progres Berkas Administrasi
                      </span>
                      <span className="font-mono text-sm font-bold text-pine tabular-nums">
                        {doneCount}/{totalDocs} Siap ({pct}%)
                      </span>
                    </div>
                    <div className="w-full h-1.5 bg-stone rounded-full overflow-hidden mb-6">
                      <div
                        className="h-full bg-pine transition-all duration-300"
                        style={{ width: `${pct}%` }}
                      />
                    </div>

                    {/* Group 1: Wajib Universal 2026 */}
                    <div className="mb-5">
                      <h3 className="font-mono text-[10px] uppercase tracking-widest text-pine font-semibold mb-2">
                        Dokumen Wajib Universal 2026 ({universalDocs.length})
                      </h3>
                      <div className="space-y-2">
                        {universalDocs.map((doc) => (
                          <label
                            key={doc.id}
                            className={`flex items-start gap-3 p-3 rounded-lg border transition-colors ${
                              doc.is_done
                                ? "bg-pine-tint/40 border-pine/30"
                                : "bg-paper/40 border-hairline hover:bg-stone/40"
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={doc.is_done}
                              onChange={(e) =>
                                void handleToggleCheck(
                                  target.id,
                                  doc.id,
                                  e.target.checked
                                )
                              }
                              className="mt-0.5 w-4 h-4 rounded accent-[#165B45] shrink-0"
                            />
                            <span
                              className={`text-xs sm:text-sm leading-relaxed ${
                                doc.is_done
                                  ? "line-through text-muted"
                                  : "text-ink font-medium"
                              }`}
                            >
                              {doc.nama_dokumen}
                            </span>
                          </label>
                        ))}
                      </div>
                    </div>

                    {/* Group 2: Syarat Khusus Formasi */}
                    <div>
                      <h3 className="font-mono text-[10px] uppercase tracking-widest text-ochre font-semibold mb-2">
                        Syarat Khusus Formasi ({specialDocs.length})
                      </h3>
                      {specialDocs.length > 0 ? (
                        <div className="space-y-2">
                          {specialDocs.map((doc) => (
                            <label
                              key={doc.id}
                              className={`flex items-start gap-3 p-3 rounded-lg border transition-colors ${
                                doc.is_done
                                  ? "bg-pine-tint/40 border-pine/30"
                                  : "bg-ochre-tint/40 border-ochre/20 hover:bg-ochre-tint/70"
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={doc.is_done}
                                onChange={(e) =>
                                  void handleToggleCheck(
                                    target.id,
                                    doc.id,
                                    e.target.checked
                                  )
                                }
                                className="mt-0.5 w-4 h-4 rounded accent-[#165B45] shrink-0"
                              />
                              <span
                                className={`text-xs sm:text-sm leading-relaxed ${
                                  doc.is_done
                                    ? "line-through text-muted"
                                    : "text-ink font-medium"
                                }`}
                              >
                                {doc.nama_dokumen}
                              </span>
                            </label>
                          ))}
                        </div>
                      ) : (
                        <p className="text-xs text-secondary bg-paper p-3 rounded-lg border border-hairline">
                          Tidak ada syarat khusus tambahan di API BKN untuk penempatan ini.
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 md:bottom-6 right-5 z-50 bg-ink text-white px-4 py-2.5 rounded-lg border border-white/10 shadow-[0_12px_32px_rgba(22,22,20,0.2)] text-xs sm:text-sm font-medium flex items-center gap-2"
        >
          <span className="w-2 h-2 rounded-full bg-pine" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}

