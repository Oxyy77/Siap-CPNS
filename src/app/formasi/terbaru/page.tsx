import Link from "next/link";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import { CoverageBanner } from "@/components/CoverageBanner";
import { InstansiLogo } from "@/components/InstansiLogo";
import { getCurrentUserWithProfile } from "@/lib/auth";
import {
  formatGajiRange,
  formatJenisFormasi,
  formatJenjangLabel,
  formatNumberID,
  formatTanggalID,
  toTitleCaseJabatan,
} from "@/lib/format";
import {
  getBannerCakupan,
  getInstansiList,
  getRadarChangelogs,
} from "@/lib/queries/formasi";

export const metadata = {
  title: "Radar Formasi Baru (Live Changelog)",
};

export const dynamic = "force-dynamic";

const CHANGE_BADGE: Record<string, { label: string; cls: string }> = {
  ADDED: { label: "BARU DIRILIS", cls: "bg-pine-tint text-pine" },
  UPDATED: { label: "DIPERBARUI", cls: "bg-ochre-tint text-ochre" },
  REAPPEARED: { label: "MUNCUL LAGI", cls: "bg-pine-tint text-pine" },
  REMOVED: { label: "DITARIK", cls: "bg-crimson-tint text-crimson" },
};

export default async function RadarFormasiTerbaruPage({
  searchParams,
}: {
  searchParams: Promise<{
    type?: string;
    instansiId?: string;
    cocokProdi?: string;
    page?: string;
  }>;
}) {
  const sp = await searchParams;
  const auth = await getCurrentUserWithProfile();
  const page = Number(sp.page) || 1;
  const instansiId = sp.instansiId ? Number(sp.instansiId) : undefined;
  const cocokProdi = sp.cocokProdi === "1" && Boolean(auth?.profile?.prodi_id);

  const [cakupan, instansiList, radar] = await Promise.all([
    getBannerCakupan(),
    getInstansiList(),
    getRadarChangelogs({
      changeType: sp.type || undefined,
      instansiId,
      prodiId: cocokProdi ? auth?.profile?.prodi_id ?? undefined : undefined,
      page,
      limit: 20,
    }),
  ]);

  function buildUrl(overrides: Record<string, string | undefined>) {
    const p = new URLSearchParams();
    const merged = {
      type: sp.type,
      instansiId: sp.instansiId,
      cocokProdi: sp.cocokProdi,
      page: "1",
      ...overrides,
    };
    for (const [k, v] of Object.entries(merged)) {
      if (v) p.set(k, v);
    }
    const qs = p.toString();
    return qs ? `/formasi/terbaru?${qs}` : "/formasi/terbaru";
  }

  return (
    <div className="max-w-[1200px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="pb-5 border-b border-hairline flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="font-mono text-[11px] uppercase tracking-widest text-pine font-semibold">
            FRM-7 · Live Changelog Sinkronisasi BKN
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold text-ink tracking-tight mt-1">
            Radar{" "}
            <span className="font-serif italic font-normal text-pine">
              Formasi Baru
            </span>
          </h1>
          <p className="text-sm text-secondary mt-1.5 max-w-2xl">
            Pantau setiap formasi yang baru dirilis atau berubah kuotanya dari pipeline
            sinkronisasi SSCASN BKN.
          </p>
        </div>
        {auth?.profile?.prodi_id && (
          <Link
            href={buildUrl({ cocokProdi: cocokProdi ? undefined : "1", page: "1" })}
            className={`px-4 py-2.5 min-h-[44px] rounded-lg border text-xs font-semibold inline-flex items-center justify-center shrink-0 transition-colors ${
              cocokProdi
                ? "bg-pine text-white border-pine"
                : "bg-surface border-hairline text-ink hover:border-pine"
            }`}
          >
            {cocokProdi
              ? `Menampilkan Prodi: ${auth.profile.prodi}`
              : `Filter Sesuai Prodiku (${auth.profile.prodi})`}
          </Link>
        )}
      </div>

      <CoverageBanner cakupan={cakupan} compact />

      {/* Filter Bar */}
      <div className="bg-surface rounded-xl border border-hairline p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {[
            { value: "", label: "Semua Perubahan" },
            { value: "ADDED", label: "Baru Dirilis" },
            { value: "UPDATED", label: "Diperbarui" },
            { value: "REMOVED", label: "Ditarik" },
          ].map((tab) => {
            const active = (sp.type || "") === tab.value;
            return (
              <Link
                key={tab.value || "all"}
                href={buildUrl({ type: tab.value || undefined, page: "1" })}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                  active
                    ? "bg-pine text-white border-pine"
                    : "bg-paper border-hairline text-secondary hover:text-ink"
                }`}
              >
                {tab.label}
              </Link>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-xs text-secondary tabular-nums">
            {formatNumberID(radar.total)} catatan perubahan
          </span>
          {sp.instansiId && (
            <Link
              href={buildUrl({ instansiId: undefined, page: "1" })}
              className="px-2 py-1 rounded bg-stone text-ink text-xs font-medium"
            >
              Reset Instansi &times;
            </Link>
          )}
        </div>
      </div>

      {/* Instansi quick chips */}
      <div className="flex flex-wrap gap-1.5">
        {instansiList.slice(0, 8).map((inst) => {
          const active = String(inst.id) === sp.instansiId;
          return (
            <Link
              key={inst.id}
              href={buildUrl({
                instansiId: active ? undefined : String(inst.id),
                page: "1",
              })}
              className={`px-2.5 py-1 rounded-md text-xs border transition-colors ${
                active
                  ? "bg-pine text-white border-pine font-semibold"
                  : "bg-surface border-hairline text-secondary hover:border-pine"
              }`}
            >
              {inst.nama}
            </Link>
          );
        })}
      </div>

      {/* Feed List */}
      {radar.items.length === 0 ? (
        <div className="bg-surface rounded-xl border border-hairline p-10 text-center">
          <p className="font-bold text-ink mb-1">Belum ada catatan perubahan</p>
          <p className="text-sm text-secondary">
            Coba ubah filter perubahan atau instansi di atas.
          </p>
        </div>
      ) : (
        <div className="bg-surface rounded-xl border border-hairline divide-y divide-hairline">
          {radar.items.map((item) => {
            const badge = CHANGE_BADGE[item.change_type] ?? CHANGE_BADGE.ADDED;
            return (
              <div
                key={item.id}
                className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-paper/60 transition-colors"
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  <InstansiLogo instansiNama={item.instansi_nama} size="sm" className="mt-0.5" />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 mb-1.5">
                      <span
                        className={`px-2 py-0.5 rounded font-mono text-[10px] font-bold ${badge.cls}`}
                      >
                        {badge.label}
                      </span>
                      <span className="font-mono text-[11px] text-muted tabular-nums">
                        {formatTanggalID(item.detected_at, true)}
                      </span>
                      <span className="font-mono text-[11px] text-secondary">
                        · {formatJenisFormasi(item.jenis_formasi)}
                      </span>
                    </div>
                    <Link
                      href={`/formasi/${item.formasi_id}`}
                      className="font-bold text-base text-ink hover:text-pine transition-colors block"
                    >
                      {toTitleCaseJabatan(item.jabatan)}
                    </Link>
                    <p className="text-xs text-secondary mt-0.5">{item.instansi_nama}</p>
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
                  <div className="text-left sm:text-right font-mono text-xs tabular-nums">
                    <div className="font-bold text-ink">
                      Kuota {formatNumberID(item.kuota)}
                    </div>
                    <div className="text-secondary">
                      {formatGajiRange(item.gaji_min, item.gaji_max)} ·{" "}
                      {item.jenjang_list.slice(0, 2).map(formatJenjangLabel).join("/")}
                    </div>
                  </div>
                  <Link
                    href={`/formasi/${item.formasi_id}`}
                    className="p-2.5 rounded-lg border border-hairline bg-surface hover:border-pine text-ink hover:text-pine transition-colors"
                    aria-label={`Lihat detail ${item.jabatan}`}
                  >
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {radar.totalPages > 1 && (
        <div className="flex items-center justify-between pt-2">
          <Link
            href={buildUrl({ page: String(Math.max(1, radar.page - 1)) })}
            aria-disabled={radar.page <= 1}
            className={`px-4 py-2 min-h-[44px] rounded-lg border border-hairline bg-surface text-xs font-semibold inline-flex items-center gap-1 ${
              radar.page <= 1 ? "pointer-events-none opacity-40" : "hover:bg-stone"
            }`}
          >
            <ChevronLeft className="w-4 h-4" aria-hidden="true" />
            <span>Sebelumnya</span>
          </Link>
          <span className="font-mono text-xs text-secondary tabular-nums">
            Halaman {radar.page} dari {radar.totalPages}
          </span>
          <Link
            href={buildUrl({ page: String(Math.min(radar.totalPages, radar.page + 1)) })}
            aria-disabled={radar.page >= radar.totalPages}
            className={`px-4 py-2 min-h-[44px] rounded-lg border border-hairline bg-surface text-xs font-semibold inline-flex items-center gap-1 ${
              radar.page >= radar.totalPages
                ? "pointer-events-none opacity-40"
                : "hover:bg-stone"
            }`}
          >
            <span>Berikutnya</span>
            <ChevronRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </div>
      )}
    </div>
  );
}

