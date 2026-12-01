import { redirect } from "next/navigation";
import { AdminConfigClient } from "@/components/AdminConfigClient";
import { AdminNav } from "@/components/AdminNav";
import { getSession } from "@/lib/auth";
import {
  getAdminOverview,
  getAllPassingGrades,
  getAllTimelineEvents,
} from "@/lib/queries/admin";

export const metadata = {
  title: "Admin Konfigurasi Passing Grade & Jadwal",
};

export const dynamic = "force-dynamic";

export default async function AdminKonfigurasiPage() {
  const session = await getSession();
  if (!session) redirect("/login?next=/admin/konfigurasi");
  if (session.role !== "ADMIN") redirect("/dashboard");

  const [overview, passingGrades, timelineEvents] = await Promise.all([
    getAdminOverview(),
    getAllPassingGrades(),
    getAllTimelineEvents(),
  ]);

  return (
    <div className="max-w-[1280px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div>
        <span className="font-mono text-[11px] uppercase tracking-widest text-pine font-semibold">
          ADM-1 · Konfigurasi Sistem Berversi
        </span>
        <h1 className="text-2xl sm:text-3xl font-bold text-ink tracking-tight mt-1">
          Passing Grade &amp;{" "}
          <span className="font-serif italic font-normal text-pine">
            Jadwal Seleksi
          </span>
        </h1>
      </div>

      <AdminNav openReports={overview.metrics.openReports} />
      <AdminConfigClient
        passingGrades={passingGrades}
        timelineEvents={timelineEvents}
      />
    </div>
  );
}

