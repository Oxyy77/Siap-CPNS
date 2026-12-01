"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check } from "lucide-react";
import type { PassingGradeConfig, TimelineEvent } from "@/lib/types";

export function AdminConfigClient({
  passingGrades,
  timelineEvents,
}: {
  passingGrades: PassingGradeConfig[];
  timelineEvents: TimelineEvent[];
}) {
  const router = useRouter();
  const [pgDrafts, setPgDrafts] = useState(passingGrades);
  const [tlDrafts, setTlDrafts] = useState(timelineEvents);
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );

  async function savePg(cfg: PassingGradeConfig) {
    setBusy(`pg-${cfg.id}`);
    setNotice(null);
    try {
      const res = await fetch("/api/admin/config/passing-grades", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(cfg),
      });
      if (!res.ok) {
        setNotice({ type: "err", text: "Gagal memperbarui ambang batas." });
        return;
      }
      setNotice({
        type: "ok",
        text: `Passing grade ${cfg.jenis_formasi} diperbarui & cache di-refresh.`,
      });
      router.refresh();
    } finally {
      setBusy(null);
    }
  }

  async function saveTimeline(ev: TimelineEvent) {
    setBusy(`tl-${ev.id}`);
    setNotice(null);
    try {
      const res = await fetch("/api/admin/config/timeline", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(ev),
      });
      if (!res.ok) {
        setNotice({ type: "err", text: "Gagal memperbarui jadwal tahapan." });
        return;
      }
      setNotice({ type: "ok", text: `Jadwal "${ev.tahap}" diperbarui.` });
      router.refresh();
    } finally {
      setBusy(null);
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

      {/* Passing Grades */}
      <section className="bg-surface rounded-xl border border-hairline overflow-hidden">
        <div className="px-5 py-3.5 bg-stone/60 border-b border-hairline">
          <h2 className="font-mono text-xs uppercase tracking-wider font-semibold text-ink">
            Konfigurasi Passing Grade Berversi (PRD 2.1)
          </h2>
        </div>
        <div className="divide-y divide-hairline">
          {pgDrafts.map((pg, idx) => (
            <div key={pg.id} className="p-5 space-y-3 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <strong className="text-sm text-ink">
                  {pg.jenis_formasi} ({pg.tahun})
                </strong>
                <button
                  type="button"
                  disabled={busy === `pg-${pg.id}`}
                  onClick={() => void savePg(pg)}
                  className="px-3.5 py-1.5 rounded-lg bg-pine hover:bg-pine-hover disabled:opacity-50 text-white font-semibold inline-flex items-center gap-1"
                >
                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Simpan</span>
                </button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 font-mono">
                <label className="space-y-1">
                  <span className="text-[10px] uppercase text-muted block">TWK Min</span>
                  <input
                    type="number"
                    value={pg.twk_min}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setPgDrafts((prev) =>
                        prev.map((x, i) => (i === idx ? { ...x, twk_min: val } : x))
                      );
                    }}
                    className="w-full px-2.5 py-1.5 rounded border border-hairline bg-paper"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[10px] uppercase text-muted block">TIU Min</span>
                  <input
                    type="number"
                    value={pg.tiu_min}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setPgDrafts((prev) =>
                        prev.map((x, i) => (i === idx ? { ...x, tiu_min: val } : x))
                      );
                    }}
                    className="w-full px-2.5 py-1.5 rounded border border-hairline bg-paper"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[10px] uppercase text-muted block">TKP Min</span>
                  <input
                    type="number"
                    value={pg.tkp_min}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setPgDrafts((prev) =>
                        prev.map((x, i) => (i === idx ? { ...x, tkp_min: val } : x))
                      );
                    }}
                    className="w-full px-2.5 py-1.5 rounded border border-hairline bg-paper"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[10px] uppercase text-muted block">Total Min</span>
                  <input
                    type="number"
                    value={pg.total_min ?? ""}
                    onChange={(e) => {
                      const val = e.target.value ? Number(e.target.value) : null;
                      setPgDrafts((prev) =>
                        prev.map((x, i) => (i === idx ? { ...x, total_min: val } : x))
                      );
                    }}
                    className="w-full px-2.5 py-1.5 rounded border border-hairline bg-paper"
                  />
                </label>
                <label className="space-y-1 col-span-2 sm:col-span-1">
                  <span className="text-[10px] uppercase text-muted block">Sumber</span>
                  <input
                    type="text"
                    value={pg.sumber}
                    onChange={(e) => {
                      const val = e.target.value;
                      setPgDrafts((prev) =>
                        prev.map((x, i) => (i === idx ? { ...x, sumber: val } : x))
                      );
                    }}
                    className="w-full px-2.5 py-1.5 rounded border border-hairline bg-paper font-sans"
                  />
                </label>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Timeline Events */}
      <section className="bg-surface rounded-xl border border-hairline overflow-hidden">
        <div className="px-5 py-3.5 bg-stone/60 border-b border-hairline">
          <h2 className="font-mono text-xs uppercase tracking-wider font-semibold text-ink">
            Jadwal Tahapan &amp; Countdown (INFO-1)
          </h2>
        </div>
        <div className="divide-y divide-hairline">
          {tlDrafts.map((ev, idx) => (
            <div key={ev.id} className="p-5 space-y-3 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <input
                  type="text"
                  aria-label={`Nama tahap ${ev.id}`}
                  value={ev.tahap}
                  onChange={(e) => {
                    const val = e.target.value;
                    setTlDrafts((prev) =>
                      prev.map((x, i) => (i === idx ? { ...x, tahap: val } : x))
                    );
                  }}
                  className="font-bold text-sm text-ink bg-paper px-3 py-1.5 rounded border border-hairline flex-1 min-w-[240px]"
                />
                <label className="inline-flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={ev.is_resmi}
                    onChange={(e) => {
                      const val = e.target.checked;
                      setTlDrafts((prev) =>
                        prev.map((x, i) => (i === idx ? { ...x, is_resmi: val } : x))
                      );
                    }}
                    className="w-4 h-4 accent-[#165B45]"
                  />
                  <span>Resmi BKN</span>
                </label>
                <button
                  type="button"
                  disabled={busy === `tl-${ev.id}`}
                  onClick={() => void saveTimeline(ev)}
                  className="px-3.5 py-1.5 rounded-lg bg-ink hover:bg-pine disabled:opacity-50 text-white font-semibold"
                >
                  Simpan
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  type="text"
                  aria-label={`Sumber jadwal ${ev.id}`}
                  value={ev.sumber_nama}
                  onChange={(e) => {
                    const val = e.target.value;
                    setTlDrafts((prev) =>
                      prev.map((x, i) => (i === idx ? { ...x, sumber_nama: val } : x))
                    );
                  }}
                  placeholder="Sumber pengumuman"
                  className="px-3 py-1.5 rounded border border-hairline bg-paper"
                />
                <input
                  type="text"
                  aria-label={`Deskripsi jadwal ${ev.id}`}
                  value={ev.deskripsi ?? ""}
                  onChange={(e) => {
                    const val = e.target.value;
                    setTlDrafts((prev) =>
                      prev.map((x, i) => (i === idx ? { ...x, deskripsi: val } : x))
                    );
                  }}
                  placeholder="Deskripsi singkat"
                  className="px-3 py-1.5 rounded border border-hairline bg-paper"
                />
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

