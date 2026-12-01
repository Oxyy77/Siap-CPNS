import { formatNumberID, formatTanggalID } from "@/lib/format";
import type { BannerCakupan } from "@/lib/types";

interface CoverageBannerProps {
  cakupan: BannerCakupan;
  compact?: boolean;
}

export function CoverageBanner({ cakupan, compact = false }: CoverageBannerProps) {
  return (
    <div
      className={`rounded-xl bg-surface border border-hairline ${
        compact ? "px-4 py-3" : "px-5 py-4"
      }`}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 font-mono tabular-nums">
          <span className="inline-flex items-center gap-1.5 font-semibold text-ink">
            <span className="w-2 h-2 rounded-full bg-pine shrink-0" />
            Sync BKN: {formatTanggalID(cakupan.last_synced_at, true)}
          </span>
          <span className="text-secondary">
            <strong className="text-ink">
              {formatNumberID(cakupan.total_baris_formasi)}
            </strong>{" "}
            formasi aktif
          </span>
          <span className="text-secondary">
            <strong className="text-ink">
              {formatNumberID(cakupan.total_kuota)}
            </strong>{" "}
            kuota tayang
          </span>
          <span className="text-secondary">
            <strong className="text-ink">{cakupan.total_instansi}</strong> instansi
          </span>
        </div>
        <span className="text-[11px] text-secondary">
          Instansi merilis formasi secara bertahap dari total target 154.052 kuota nasional.
        </span>
      </div>
    </div>
  );
}

