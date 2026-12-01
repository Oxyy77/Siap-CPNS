"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, ExternalLink } from "lucide-react";
import { formatNumberID, formatTanggalID } from "@/lib/format";
import type { BannerCakupan, TimelineEvent } from "@/lib/types";

interface EditorialStatLedgerProps {
  events: TimelineEvent[];
  cakupan: BannerCakupan;
}

export function EditorialStatLedger({
  events,
  cakupan,
}: EditorialStatLedgerProps) {
  // Choose next upcoming milestone (or deadline of active registration)
  const targetEvent =
    events.find((e) => new Date(e.mulai_at).getTime() > Date.now()) ??
    events.find((e) => e.selesai_at && new Date(e.selesai_at).getTime() > Date.now()) ??
    events[0];

  const targetTimestamp = targetEvent
    ? new Date(
        new Date(targetEvent.mulai_at).getTime() > Date.now()
          ? targetEvent.mulai_at
          : targetEvent.selesai_at ?? targetEvent.mulai_at
      ).getTime()
    : new Date("2026-12-15T23:59:59+07:00").getTime();

  const [countdown, setCountdown] = useState({ d: "00", h: "00", m: "00", s: "00" });

  useEffect(() => {
    function tick() {
      const diff = Math.max(0, targetTimestamp - Date.now());
      const d = Math.floor(diff / 86_400_000);
      const h = Math.floor((diff / 3_600_000) % 24);
      const m = Math.floor((diff / 60_000) % 60);
      const s = Math.floor((diff / 1000) % 60);
      setCountdown({
        d: String(d).padStart(2, "0"),
        h: String(h).padStart(2, "0"),
        m: String(m).padStart(2, "0"),
        s: String(s).padStart(2, "0"),
      });
    }
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [targetTimestamp]);

  return (
    <div className="bg-surface rounded-xl border border-hairline overflow-hidden">
      <div className="px-5 py-3.5 bg-stone/60 border-b border-hairline flex items-center justify-between gap-2">
        <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-ink">
          Papan Jadwal &amp; Data BKN 2026
        </span>
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-pine-tint text-pine font-mono text-[10px] font-semibold">
          <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
          Terverifikasi
        </span>
      </div>

      {/* Live Countdown */}
      <div className="p-5 border-b border-hairline">
        <p className="text-xs font-semibold text-ochre uppercase tracking-wider font-mono mb-1">
          {targetEvent ? `Menuju ${targetEvent.tahap}` : "Menuju Seleksi CPNS 2026"}
        </p>
        <p className="text-sm text-secondary mb-4">
          Siapkan berkas gabungan dan syarat khusus formasi sebelum batas unggah SSCASN.
        </p>

        <div className="grid grid-cols-4 gap-2 font-mono tabular-nums text-center">
          <div className="py-3 px-2 rounded-lg bg-paper border border-hairline">
            <div className="text-2xl font-bold text-ink">{countdown.d}</div>
            <div className="text-[10px] uppercase text-muted mt-0.5">Hari</div>
          </div>
          <div className="py-3 px-2 rounded-lg bg-paper border border-hairline">
            <div className="text-2xl font-bold text-ink">{countdown.h}</div>
            <div className="text-[10px] uppercase text-muted mt-0.5">Jam</div>
          </div>
          <div className="py-3 px-2 rounded-lg bg-paper border border-hairline">
            <div className="text-2xl font-bold text-ink">{countdown.m}</div>
            <div className="text-[10px] uppercase text-muted mt-0.5">Menit</div>
          </div>
          <div className="py-3 px-2 rounded-lg bg-paper border border-hairline">
            <div className="text-2xl font-bold text-ochre">{countdown.s}</div>
            <div className="text-[10px] uppercase text-muted mt-0.5">Detik</div>
          </div>
        </div>
      </div>

      {/* Sync Data Ledger */}
      <div className="px-5 py-3.5 bg-paper/50 border-b border-hairline grid grid-cols-3 gap-2 font-mono tabular-nums text-xs">
        <div>
          <span className="text-[10px] uppercase text-muted block">Formasi</span>
          <span className="font-bold text-ink">
            {formatNumberID(cakupan.total_baris_formasi)}
          </span>
        </div>
        <div>
          <span className="text-[10px] uppercase text-muted block">Kuota Tayang</span>
          <span className="font-bold text-pine">
            {formatNumberID(cakupan.total_kuota)}
          </span>
        </div>
        <div>
          <span className="text-[10px] uppercase text-muted block">Instansi</span>
          <span className="font-bold text-ink">{cakupan.total_instansi} Aktif</span>
        </div>
      </div>

      {/* Timeline Ledger */}
      <div className="divide-y divide-hairline text-xs">
        {events.slice(0, 4).map((ev) => (
          <div
            key={ev.id}
            className="px-5 py-3 flex items-center justify-between gap-3"
          >
            <span className="font-medium text-ink truncate">{ev.tahap}</span>
            <span
              className={`font-mono shrink-0 ${
                ev.is_resmi ? "text-pine font-semibold" : "text-secondary"
              }`}
            >
              {formatTanggalID(ev.mulai_at)}
            </span>
          </div>
        ))}
      </div>

      <div className="px-5 py-3 bg-paper/70 border-t border-hairline flex items-center justify-between text-[11px] font-mono">
        <Link href="/info/jadwal" className="text-secondary hover:text-pine underline">
          Detail Jadwal &amp; Anti-Hoaks
        </Link>
        <a
          href="https://sscasn.bkn.go.id"
          target="_blank"
          rel="noopener noreferrer"
          className="text-pine hover:underline inline-flex items-center gap-1 font-semibold"
        >
          sscasn.bkn.go.id
          <ExternalLink className="w-3 h-3" aria-hidden="true" />
        </a>
      </div>
    </div>
  );
}

