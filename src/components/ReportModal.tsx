"use client";

import { useEffect, useState } from "react";
import { Flag, X } from "lucide-react";

interface ReportModalProps {
  targetType: "FORMASI" | "SOAL";
  formasiId?: string;
  soalId?: number;
  label?: string;
  buttonClassName?: string;
}

const KATEGORI_OPTIONS: Record<"FORMASI" | "SOAL", { value: string; label: string }[]> = {
  FORMASI: [
    { value: "SALAH_PRODI", label: "Program studi tidak sesuai pengumuman" },
    { value: "SALAH_LOKASI", label: "Pemetaan wilayah / unit kerja keliru" },
    { value: "SYARAT_TIDAK_LENGKAP", label: "Syarat khusus berbeda / kurang" },
    { value: "LAINNYA", label: "Koreksi lainnya" },
  ],
  SOAL: [
    { value: "KUNCI_SOAL_KELIRU", label: "Kunci jawaban / bobot TKP keliru" },
    { value: "PEMBAHASAN_KURANG_JELAS", label: "Pembahasan kurang tepat" },
    { value: "TYPO", label: "Kesalahan ketik (typo)" },
    { value: "LAINNYA", label: "Masukan lainnya" },
  ],
};

export function ReportModal({
  targetType,
  formasiId,
  soalId,
  label = "Laporkan Kesalahan",
  buttonClassName,
}: ReportModalProps) {
  const [open, setOpen] = useState(false);
  const [kategori, setKategori] = useState(KATEGORI_OPTIONS[targetType][0].value);
  const [pesan, setPesan] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState<{ type: "ok" | "err"; msg: string } | null>(null);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    document.body.style.overflow = "hidden";
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    window.addEventListener("keydown", onKey);
    return () => {
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setStatus(null);
    try {
      const res = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetType,
          formasiId,
          soalId,
          kategori,
          pesan,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setStatus({ type: "err", msg: data.error ?? "Gagal mengirim laporan." });
        return;
      }
      setStatus({
        type: "ok",
        msg: "Terima kasih. Laporan koreksimu sudah masuk antrean tinjau admin.",
      });
      setPesan("");
    } catch {
      setStatus({ type: "err", msg: "Koneksi terputus saat mengirim laporan." });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setOpen(true);
          setStatus(null);
        }}
        className={
          buttonClassName ||
          "inline-flex items-center gap-1.5 text-xs font-medium text-secondary hover:text-ochre transition-colors"
        }
      >
        <Flag className="w-3.5 h-3.5" aria-hidden="true" />
        <span>{label}</span>
      </button>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Laporkan kesalahan data"
          className="fixed inset-0 z-50 bg-ink/50 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setOpen(false);
          }}
        >
          <div className="bg-surface rounded-xl border border-hairline max-w-md w-full overflow-hidden shadow-[0_16px_40px_rgba(22,22,20,0.16)]">
            <div className="px-5 py-4 bg-paper border-b border-hairline flex items-center justify-between">
              <div>
                <span className="font-mono text-[10px] uppercase tracking-wider text-muted">
                  Koreksi Komunitas
                </span>
                <h2 className="font-bold text-base text-ink">
                  Laporkan Kesalahan {targetType === "FORMASI" ? "Formasi" : "Soal"}
                </h2>
              </div>
              <button
                type="button"
                aria-label="Tutup modal laporan"
                onClick={() => setOpen(false)}
                className="p-1.5 rounded-lg text-secondary hover:bg-stone"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-5 space-y-4">
              <div>
                <label
                  htmlFor="report-kategori"
                  className="block font-mono text-[11px] uppercase tracking-wider text-secondary mb-1.5"
                >
                  Jenis Koreksi
                </label>
                <select
                  id="report-kategori"
                  value={kategori}
                  onChange={(e) => setKategori(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-lg border border-hairline bg-paper text-sm text-ink"
                >
                  {KATEGORI_OPTIONS[targetType].map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="report-pesan"
                  className="block font-mono text-[11px] uppercase tracking-wider text-secondary mb-1.5"
                >
                  Detail Koreksi (sertakan sumber jika ada)
                </label>
                <textarea
                  id="report-pesan"
                  rows={4}
                  required
                  minLength={10}
                  value={pesan}
                  onChange={(e) => setPesan(e.target.value)}
                  placeholder="Contoh: Pada PDF pengumuman resmi instansi halaman 12, batas usia formasi ini 30 tahun..."
                  className="w-full p-3 rounded-lg border border-hairline bg-paper text-sm text-ink placeholder:text-muted resize-none"
                />
              </div>

              {status && (
                <div
                  role={status.type === "err" ? "alert" : "status"}
                  className={`p-3 rounded-lg text-xs border ${
                    status.type === "ok"
                      ? "bg-pine-tint border-pine/30 text-pine"
                      : "bg-crimson-tint border-crimson/30 text-crimson"
                  }`}
                >
                  {status.msg}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="px-4 py-2 rounded-lg border border-hairline bg-surface hover:bg-stone text-ink text-sm font-medium"
                >
                  Tutup
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 rounded-lg bg-pine hover:bg-pine-hover disabled:opacity-50 text-white text-sm font-semibold"
                >
                  {submitting ? "Mengirim..." : "Kirim Laporan"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

