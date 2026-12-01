"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { formatTanggalID } from "@/lib/format";
import type { KategoriSoal } from "@/lib/types";

interface SoalRow {
  id: number;
  kategori: KategoriSoal;
  subtopik: string;
  kesulitan: number;
  pertanyaan: string;
  status_review: "DRAFT" | "PUBLISHED" | "ARCHIVED";
  lisensi: string;
  updated_at: string;
}

interface ReportRow {
  id: number;
  target_type: "FORMASI" | "SOAL";
  formasi_id: string | null;
  soal_id: number | null;
  kategori: string;
  pesan: string;
  status: "OPEN" | "RESOLVED" | "REJECTED";
  catatan_adm: string | null;
  created_at: string;
  reporter_email: string | null;
  formasi_jabatan: string | null;
  soal_preview: string | null;
}

export function AdminSoalClient({
  soalList,
  reports,
}: {
  soalList: SoalRow[];
  reports: ReportRow[];
}) {
  const router = useRouter();
  const [kategori, setKategori] = useState<KategoriSoal>("TWK");
  const [subtopik, setSubtopik] = useState("");
  const [kesulitan, setKesulitan] = useState(2);
  const [pertanyaan, setPertanyaan] = useState("");
  const [opsiA, setOpsiA] = useState("");
  const [opsiB, setOpsiB] = useState("");
  const [opsiC, setOpsiC] = useState("");
  const [opsiD, setOpsiD] = useState("");
  const [opsiE, setOpsiE] = useState("");
  const [kunci, setKunci] = useState<"A" | "B" | "C" | "D" | "E">("A");
  const [tkpWeights, setTkpWeights] = useState({ A: 5, B: 4, C: 3, D: 2, E: 1 });
  const [pembahasan, setPembahasan] = useState("");
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );

  async function handleCreateSoal(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setNotice(null);
    try {
      const bobot =
        kategori === "TKP"
          ? tkpWeights
          : {
              A: kunci === "A" ? 5 : 0,
              B: kunci === "B" ? 5 : 0,
              C: kunci === "C" ? 5 : 0,
              D: kunci === "D" ? 5 : 0,
              E: kunci === "E" ? 5 : 0,
            };

      const res = await fetch("/api/admin/soal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kategori,
          subtopik,
          kesulitan,
          pertanyaan,
          opsi: [
            { kode: "A", teks: opsiA },
            { kode: "B", teks: opsiB },
            { kode: "C", teks: opsiC },
            { kode: "D", teks: opsiD },
            { kode: "E", teks: opsiE },
          ],
          bobot,
          pembahasan,
          status_review: "PUBLISHED",
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setNotice({ type: "err", text: data.error ?? "Gagal menambah soal." });
        return;
      }
      setNotice({ type: "ok", text: "Soal baru berhasil diterbitkan ke bank soal." });
      setSubtopik("");
      setPertanyaan("");
      setOpsiA("");
      setOpsiB("");
      setOpsiC("");
      setOpsiD("");
      setOpsiE("");
      setPembahasan("");
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  async function handleStatusSoal(id: number, status_review: SoalRow["status_review"]) {
    const res = await fetch(`/api/admin/soal/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status_review }),
    });
    if (res.ok) router.refresh();
  }

  async function handleReportAction(id: number, status: "RESOLVED" | "REJECTED") {
    const res = await fetch(`/api/admin/reports/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      setNotice({ type: "ok", text: `Laporan #${id} ditandai ${status}.` });
      router.refresh();
    }
  }

  return (
    <div className="space-y-6">
      {notice && (
        <div
          role={notice.type === "err" ? "alert" : "status"}
          className={`p-3.5 rounded-lg border text-xs font-medium ${
            notice.type === "ok"
              ? "bg-pine-tint border-pine/30 text-pine"
              : "bg-crimson-tint border-crimson/30 text-crimson"
          }`}
        >
          {notice.text}
        </div>
      )}

      {/* Community Correction Reports Queue (ADM-2) */}
      <section className="bg-surface rounded-xl border border-hairline overflow-hidden">
        <div className="px-5 py-3.5 bg-stone/60 border-b border-hairline flex items-center justify-between">
          <h2 className="font-mono text-xs uppercase tracking-wider font-semibold text-ink">
            Antrean Laporan Koreksi Pengguna ({reports.length})
          </h2>
        </div>
        {reports.length === 0 ? (
          <div className="p-6 text-center text-xs text-secondary">
            Belum ada laporan koreksi dari pengguna.
          </div>
        ) : (
          <div className="divide-y divide-hairline">
            {reports.map((rep) => (
              <div
                key={rep.id}
                className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 text-xs"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 font-mono">
                    <span className="px-2 py-0.5 rounded bg-stone text-ink font-bold">
                      {rep.target_type}
                    </span>
                    <span className="text-ochre font-semibold">{rep.kategori}</span>
                    <span className="text-muted">
                      {formatTanggalID(rep.created_at, true)}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded font-bold ${
                        rep.status === "OPEN"
                          ? "bg-ochre-tint text-ochre"
                          : rep.status === "RESOLVED"
                            ? "bg-pine-tint text-pine"
                            : "bg-stone text-muted"
                      }`}
                    >
                      {rep.status}
                    </span>
                  </div>
                  <p className="font-semibold text-ink">
                    {rep.formasi_jabatan || rep.soal_preview || "Target"}
                  </p>
                  <p className="text-secondary leading-relaxed">{rep.pesan}</p>
                </div>

                {rep.status === "OPEN" && (
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => void handleReportAction(rep.id, "RESOLVED")}
                      className="px-3 py-1.5 rounded-lg bg-pine text-white font-semibold"
                    >
                      Selesaikan
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleReportAction(rep.id, "REJECTED")}
                      className="px-3 py-1.5 rounded-lg border border-hairline bg-paper text-secondary hover:text-ink font-semibold"
                    >
                      Tolak
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Add New Question Form */}
      <form
        onSubmit={handleCreateSoal}
        className="bg-surface rounded-xl border border-hairline p-6 space-y-4"
      >
        <h2 className="font-bold text-base text-ink">Tambah Soal Baru ke Bank Soal</h2>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label htmlFor="adm-kat" className="block font-mono text-[11px] uppercase text-muted mb-1">
              Kategori
            </label>
            <select
              id="adm-kat"
              value={kategori}
              onChange={(e) => setKategori(e.target.value as KategoriSoal)}
              className="w-full px-3 py-2 rounded-lg border border-hairline bg-paper text-xs text-ink"
            >
              <option value="TWK">TWK</option>
              <option value="TIU">TIU</option>
              <option value="TKP">TKP</option>
            </select>
          </div>
          <div>
            <label htmlFor="adm-sub" className="block font-mono text-[11px] uppercase text-muted mb-1">
              Subtopik
            </label>
            <input
              id="adm-sub"
              type="text"
              required
              value={subtopik}
              onChange={(e) => setSubtopik(e.target.value)}
              placeholder="Mis. Silogisme / Pilar Negara"
              className="w-full px-3 py-2 rounded-lg border border-hairline bg-paper text-xs text-ink"
            />
          </div>
          <div>
            <label htmlFor="adm-lvl" className="block font-mono text-[11px] uppercase text-muted mb-1">
              Kesulitan (1-3)
            </label>
            <select
              id="adm-lvl"
              value={kesulitan}
              onChange={(e) => setKesulitan(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-lg border border-hairline bg-paper font-mono text-xs text-ink"
            >
              <option value={1}>1 (Mudah)</option>
              <option value={2}>2 (Sedang)</option>
              <option value={3}>3 (Sulit)</option>
            </select>
          </div>
        </div>

        <div>
          <label htmlFor="adm-q" className="block font-mono text-[11px] uppercase text-muted mb-1">
            Pertanyaan
          </label>
          <textarea
            id="adm-q"
            rows={3}
            required
            minLength={10}
            value={pertanyaan}
            onChange={(e) => setPertanyaan(e.target.value)}
            className="w-full p-3 rounded-lg border border-hairline bg-paper text-xs text-ink"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {[
            { k: "A" as const, v: opsiA, s: setOpsiA },
            { k: "B" as const, v: opsiB, s: setOpsiB },
            { k: "C" as const, v: opsiC, s: setOpsiC },
            { k: "D" as const, v: opsiD, s: setOpsiD },
            { k: "E" as const, v: opsiE, s: setOpsiE },
          ].map((o) => (
            <div key={o.k} className="flex items-center gap-2">
              <span className="w-7 h-7 rounded bg-stone font-mono text-xs font-bold flex items-center justify-center shrink-0">
                {o.k}
              </span>
              <input
                type="text"
                required
                aria-label={`Opsi ${o.k}`}
                placeholder={`Teks opsi ${o.k}`}
                value={o.v}
                onChange={(e) => o.s(e.target.value)}
                className="flex-1 px-3 py-2 rounded-lg border border-hairline bg-paper text-xs text-ink"
              />
              {kategori === "TKP" && (
                <input
                  type="number"
                  min={1}
                  max={5}
                  aria-label={`Bobot opsi ${o.k}`}
                  value={tkpWeights[o.k]}
                  onChange={(e) =>
                    setTkpWeights((prev) => ({
                      ...prev,
                      [o.k]: Number(e.target.value),
                    }))
                  }
                  className="w-14 px-2 py-2 rounded-lg border border-hairline bg-paper font-mono text-xs text-center"
                />
              )}
            </div>
          ))}
        </div>

        {kategori !== "TKP" && (
          <div>
            <label htmlFor="adm-kunci" className="block font-mono text-[11px] uppercase text-muted mb-1">
              Kunci Jawaban (+5)
            </label>
            <select
              id="adm-kunci"
              value={kunci}
              onChange={(e) =>
                setKunci(e.target.value as "A" | "B" | "C" | "D" | "E")
              }
              className="px-3 py-2 rounded-lg border border-hairline bg-paper font-mono text-xs text-ink"
            >
              {(["A", "B", "C", "D", "E"] as const).map((k) => (
                <option key={k} value={k}>
                  Opsi {k}
                </option>
              ))}
            </select>
          </div>
        )}

        <div>
          <label htmlFor="adm-exp" className="block font-mono text-[11px] uppercase text-muted mb-1">
            Pembahasan
          </label>
          <textarea
            id="adm-exp"
            rows={2}
            required
            minLength={10}
            value={pembahasan}
            onChange={(e) => setPembahasan(e.target.value)}
            className="w-full p-3 rounded-lg border border-hairline bg-paper text-xs text-ink"
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          className="px-4 py-2.5 min-h-[44px] rounded-lg bg-pine hover:bg-pine-hover disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>{saving ? "Menyimpan..." : "Terbitkan Soal"}</span>
        </button>
      </form>

      {/* Bank Soal Table */}
      <section className="bg-surface rounded-xl border border-hairline overflow-hidden">
        <div className="px-5 py-3.5 bg-stone/60 border-b border-hairline">
          <h2 className="font-mono text-xs uppercase tracking-wider font-semibold text-ink">
            Daftar Bank Soal ({soalList.length})
          </h2>
        </div>
        <div className="divide-y divide-hairline max-h-[500px] overflow-y-auto">
          {soalList.map((s) => (
            <div
              key={s.id}
              className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2 font-mono mb-1">
                  <span className="font-bold text-pine">{s.kategori}</span>
                  <span className="text-muted">· {s.subtopik}</span>
                  <span className="text-muted">· #{s.id}</span>
                </div>
                <p className="text-ink line-clamp-2">{s.pertanyaan}</p>
              </div>
              <select
                aria-label={`Status review soal #${s.id}`}
                value={s.status_review}
                onChange={(e) =>
                  void handleStatusSoal(
                    s.id,
                    e.target.value as SoalRow["status_review"]
                  )
                }
                className="px-2.5 py-1.5 rounded-lg border border-hairline bg-paper font-mono text-xs shrink-0"
              >
                <option value="PUBLISHED">PUBLISHED</option>
                <option value="DRAFT">DRAFT</option>
                <option value="ARCHIVED">ARCHIVED</option>
              </select>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

