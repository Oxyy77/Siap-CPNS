import { redirect } from "next/navigation";
import { AdminNav } from "@/components/AdminNav";
import { AdminOverviewClient } from "@/components/AdminOverviewClient";
import { getSession } from "@/lib/auth";
import { formatNumberID } from "@/lib/format";
import { getAdminOverview, getAdminUnitKerjaSample } from "@/lib/queries/admin";
import { getInstansiList } from "@/lib/queries/formasi";

export const metadata = {
  title: "Panel Admin · Siap CPNS",
};

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const session = await getSession();
  if (!session) redirect("/login?next=/admin");
  if (session.role !== "ADMIN") redirect("/dashboard");

  const [overview, instansiList, unitKerjaList] = await Promise.all([
    getAdminOverview(),
    getInstansiList(),
    getAdminUnitKerjaSample(undefined, false),
  ]);

  return (
    <div className="max-w-[1280px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div>
        <span className="font-mono text-[11px] uppercase tracking-widest text-pine font-semibold">
          ADM-1 · Role ADMIN ({session.email})
        </span>
        <h1 className="text-2xl sm:text-3xl font-bold text-ink tracking-tight mt-1">
          Panel Operasional{" "}
          <span className="font-serif italic font-normal text-pine">Siap CPNS</span>
        </h1>
      </div>

      <AdminNav openReports={overview.metrics.openReports} />

      {/* Top Metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 font-mono tabular-nums">
        <div className="bg-surface rounded-xl border border-hairline p-4">
          <span className="text-[10px] uppercase text-muted block">Formasi Aktif</span>
          <span className="text-xl font-bold text-ink">
            {formatNumberID(overview.metrics.totalFormasi)}
          </span>
        </div>
        <div className="bg-surface rounded-xl border border-hairline p-4">
          <span className="text-[10px] uppercase text-muted block">Total Kuota</span>
          <span className="text-xl font-bold text-pine">
            {formatNumberID(overview.metrics.totalKuota)}
          </span>
        </div>
        <div className="bg-surface rounded-xl border border-hairline p-4">
          <span className="text-[10px] uppercase text-muted block">Bank Soal</span>
          <span className="text-xl font-bold text-ink">{overview.metrics.totalSoal}</span>
        </div>
        <div className="bg-surface rounded-xl border border-hairline p-4">
          <span className="text-[10px] uppercase text-muted block">Pengguna</span>
          <span className="text-xl font-bold text-ink">{overview.metrics.totalUsers}</span>
        </div>
        <div className="bg-surface rounded-xl border border-hairline p-4">
          <span className="text-[10px] uppercase text-muted block">Sesi Selesai</span>
          <span className="text-xl font-bold text-ink">
            {overview.metrics.totalSessions}
          </span>
        </div>
        <div className="bg-surface rounded-xl border border-hairline p-4">
          <span className="text-[10px] uppercase text-muted block">Laporan Terbuka</span>
          <span className="text-xl font-bold text-ochre">
            {overview.metrics.openReports}
          </span>
        </div>
      </div>

      <AdminOverviewClient
        syncLogs={overview.syncLogs}
        instansiList={instansiList}
        unitKerjaList={unitKerjaList}
      />
    </div>
  );
}

