"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Upload } from "lucide-react";
import { formatNumberID, formatTanggalID } from "@/lib/format";
import type { InstansiItem } from "@/lib/types";

interface SyncLogItem {
  id: number;
  started_at: string;
  finished_at: string | null;
  total_rows: number;
  added_count: number;
  updated_count: number;
  removed_count: number;
  status: string;
  error_message: string | null;
}

interface UnitKerjaRow {
  id: number;
  instansi_nama: string;
  nama_unit: string;
  lokasi_raw: string;
  provinsi: string | null;
  kabupaten_kota: string | null;
  is_wilayah_verified: boolean;
}

interface AdminOverviewClientProps {
  syncLogs: SyncLogItem[];
  instansiList: InstansiItem[];
  unitKerjaList: UnitKerjaRow[];
}

export function AdminOverviewClient({
  syncLogs,
  instansiList,
  unitKerjaList,
}: AdminOverviewClientProps) {
  const router = useRouter();
  const [sektorDrafts, setSektorDrafts] = useState<Record<number, string>>(() =>
    Object.fromEntries(instansiList.map((i) => [i.id, i.sektor_usulan]))
  );
  const [wilayahDrafts, setWilayahDrafts] = useState<
    Record<number, { provinsi: string; kab: string }>
  >(() =>
    Object.fromEntries(
      unitKerjaList.map((u) => [
        u.id,
        { provinsi: u.provinsi ?? "", kab: u.kabupaten_kota ?? "" },
      ])
    )
  );
  const [csvText, setCsvText] = useState("");
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );

  async function saveSektor(instansiId: number) {
    setBusyKey(`inst-${instansiId}`);
    setNotice(null);
    try {
      const res = await fetch(`/api/admin/instansi/${instansiId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sektor_usulan: sektorDrafts[instansiId] }),
      });
      if (!res.ok) {
        setNotice({ type: "err", text: "Gagal menyimpan pemetaan sektor instansi." });
        return;
      }
      setNotice({ type: "ok", text: "Sektor instansi diverifikasi & cache diperbarui." });
      router.refresh();
    } finally {
      setBusyKey(null);
    }
  }

  async function saveWilayah(unitId: number) {
    setBusyKey(`uk-${unitId}`);
    setNotice(null);
    try {
      const d = wilayahDrafts[unitId];
      const res = await fetch(`/api/admin/unit-kerja/${unitId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          provinsi: d?.provinsi || null,
          kabupaten_kota: d?.kab || null,
        }),
      });
      if (!res.ok) {
        setNotice({ type: "err", text: "Gagal memperbarui pemetaan wilayah." });
        return;
      }
      setNotice({ type: "ok", text: "Pemetaan wilayah unit kerja tersimpan." });
      router.refresh();
    } finally {
      setBusyKey(null);
    }
  }

  async function handleCsvImport(e: React.FormEvent) {
    e.preventDefault();
    setBusyKey("csv");
    setNotice(null);
    try {
      const res = await fetch("/api/admin/import-csv", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ csvText }),
      });
      const data = (await res.json()) as { added?: number; error?: string };
      if (!res.ok) {
        setNotice({ type: "err", text: data.error ?? "Impor CSV gagal." });
        return;
      }
      setNotice({
        type: "ok",
        text: `Berhasil mengimpor ${data.added ?? 0} baris formasi cadangan ke PostgreSQL.`,
      });
      setCsvText("");
      router.refresh();
    } finally {
      setBusyKey(null);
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

      {/* Sync Logs */}
      <section className="bg-surface rounded-xl border border-hairline overflow-hidden">
        <div className="px-5 py-3.5 bg-stone/60 border-b border-hairline">
          <h2 className="font-mono text-xs uppercase tracking-wider font-semibold text-ink">
            Log Sinkronisasi API BKN &amp; Impor Cadangan
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-hairline bg-paper font-mono text-[11px] uppercase text-muted">
                <th className="py-3 px-4">ID</th>
                <th className="py-3 px-4">Waktu Selesai</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Total</th>
                <th className="py-3 px-4">Baru</th>
                <th className="py-3 px-4">Ubah</th>
                <th className="py-3 px-4">Hilang</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline font-mono tabular-nums">
              {syncLogs.map((log) => (
                <tr key={log.id}>
                  <td className="py-3 px-4">#{log.id}</td>
                  <td className="py-3 px-4 text-secondary">
                    {formatTanggalID(log.finished_at ?? log.started_at, true)}
                  </td>
                  <td className="py-3 px-4">
                    <span
                      className={`px-2 py-0.5 rounded font-semibold ${
                        log.status === "SUCCESS"
                          ? "bg-pine-tint text-pine"
                          : "bg-ochre-tint text-ochre"
                      }`}
                    >
                      {log.status}
                    </span>
                  </td>
                  <td className="py-3 px-4">{formatNumberID(log.total_rows)}</td>
                  <td className="py-3 px-4 text-pine">+{formatNumberID(log.added_count)}</td>
                  <td className="py-3 px-4">{formatNumberID(log.updated_count)}</td>
                  <td className="py-3 px-4">{formatNumberID(log.removed_count)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Instansi Sector Editor */}
      <section className="bg-surface rounded-xl border border-hairline overflow-hidden">
        <div className="px-5 py-3.5 bg-stone/60 border-b border-hairline">
          <h2 className="font-mono text-xs uppercase tracking-wider font-semibold text-ink">
            Pemetaan Sektor Instansi (15 Instansi Aktif)
          </h2>
        </div>
        <div className="divide-y divide-hairline">
          {instansiList.map((inst) => (
            <div
              key={inst.id}
              className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <p className="font-semibold text-sm text-ink">{inst.nama}</p>
                <p className="font-mono text-[11px] text-muted tabular-nums">
                  {formatNumberID(inst.total_formasi)} formasi ·{" "}
                  {formatNumberID(inst.total_kuota)} kuota ·{" "}
                  {inst.is_sektor_verified ? "Terverifikasi Admin" : "Usulan Sistem"}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <input
                  type="text"
                  aria-label={`Sektor untuk ${inst.nama}`}
                  value={sektorDrafts[inst.id] ?? ""}
                  onChange={(e) =>
                    setSektorDrafts((prev) => ({
                      ...prev,
                      [inst.id]: e.target.value,
                    }))
                  }
                  className="px-3 py-1.5 rounded-lg border border-hairline bg-paper text-xs text-ink w-56"
                />
                <button
                  type="button"
                  disabled={busyKey === `inst-${inst.id}`}
                  onClick={() => void saveSektor(inst.id)}
                  className="px-3 py-1.5 min-h-[36px] rounded-lg bg-pine hover:bg-pine-hover disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center gap-1"
                >
                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Simpan</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Unit Kerja Wilayah Mapper (Sample 40 Unverified First) */}
      <section className="bg-surface rounded-xl border border-hairline overflow-hidden">
        <div className="px-5 py-3.5 bg-stone/60 border-b border-hairline">
          <h2 className="font-mono text-xs uppercase tracking-wider font-semibold text-ink">
            Pemetaan Wilayah Unit Kerja (Prioritas Belum Terverifikasi)
          </h2>
        </div>
        <div className="divide-y divide-hairline max-h-96 overflow-y-auto">
          {unitKerjaList.map((u) => (
            <div
              key={u.id}
              className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 text-xs"
            >
              <div className="min-w-0">
                <p className="font-semibold text-ink">{u.nama_unit}</p>
                <p className="text-muted truncate">{u.lokasi_raw}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <input
                  type="text"
                  placeholder="Provinsi (mis. Jawa Barat)"
                  aria-label={`Provinsi untuk ${u.nama_unit}`}
                  value={wilayahDrafts[u.id]?.provinsi ?? ""}
                  onChange={(e) =>
                    setWilayahDrafts((prev) => ({
                      ...prev,
                      [u.id]: {
                        provinsi: e.target.value,
                        kab: prev[u.id]?.kab ?? "",
                      },
                    }))
                  }
                  className="px-2.5 py-1.5 rounded-lg border border-hairline bg-paper text-xs text-ink w-40"
                />
                <input
                  type="text"
                  placeholder="Kab/Kota"
                  aria-label={`Kabupaten/Kota untuk ${u.nama_unit}`}
                  value={wilayahDrafts[u.id]?.kab ?? ""}
                  onChange={(e) =>
                    setWilayahDrafts((prev) => ({
                      ...prev,
                      [u.id]: {
                        provinsi: prev[u.id]?.provinsi ?? "",
                        kab: e.target.value,
                      },
                    }))
                  }
                  className="px-2.5 py-1.5 rounded-lg border border-hairline bg-paper text-xs text-ink w-36"
                />
                <button
                  type="button"
                  disabled={busyKey === `uk-${u.id}`}
                  onClick={() => void saveWilayah(u.id)}
                  className="px-3 py-1.5 rounded-lg bg-ink hover:bg-pine disabled:opacity-50 text-white text-xs font-semibold"
                >
                  Simpan
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Fallback CSV Import (ADM-1) */}
      <form
        onSubmit={handleCsvImport}
        className="bg-surface rounded-xl border border-hairline p-6 space-y-4"
      >
        <div>
          <span className="font-mono text-[11px] uppercase tracking-wider text-ochre font-semibold">
            Fallback Impor CSV (ADM-1)
          </span>
          <h2 className="font-bold text-base text-ink mt-1">
            Impor Baris Formasi Cadangan
          </h2>
          <p className="text-xs text-secondary mt-1">
            Format kolom:{" "}
            <code className="font-mono bg-paper px-1.5 py-0.5 rounded border border-hairline">
              instansi,jabatan,jenis_formasi,jenjang,kuota,gaji_min,gaji_max,usia_max,unit_kerja
            </code>
          </p>
        </div>

        <textarea
          rows={4}
          value={csvText}
          onChange={(e) => setCsvText(e.target.value)}
          placeholder={
            "instansi,jabatan,jenis_formasi,jenjang,kuota,gaji_min,gaji_max,usia_max,unit_kerja\nKementerian Kehutanan,Analis Data Kehutanan,UMUM,S1,10,6500000,8500000,35,Sekretariat Jenderal"
          }
          className="w-full p-3 rounded-lg border border-hairline bg-paper font-mono text-xs text-ink"
        />

        <button
          type="submit"
          disabled={busyKey === "csv" || !csvText.trim()}
          className="px-4 py-2.5 min-h-[44px] rounded-lg bg-pine hover:bg-pine-hover disabled:opacity-45 text-white text-xs font-semibold inline-flex items-center gap-2"
        >
          <Upload className="w-4 h-4" aria-hidden="true" />
          <span>{busyKey === "csv" ? "Mengimpor..." : "Jalankan Impor CSV"}</span>
        </button>
      </form>
    </div>
  );
}

