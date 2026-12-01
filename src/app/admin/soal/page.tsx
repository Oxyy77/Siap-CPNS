import { redirect } from "next/navigation";
import { AdminNav } from "@/components/AdminNav";
import { AdminSoalClient } from "@/components/AdminSoalClient";
import { getSession } from "@/lib/auth";
import {
  getAdminContentReports,
  getAdminOverview,
  getAdminSoalList,
} from "@/lib/queries/admin";

export const metadata = {
  title: "Admin Bank Soal & Laporan Koreksi",
};

export const dynamic = "force-dynamic";

export default async function AdminSoalPage() {
  const session = await getSession();
  if (!session) redirect("/login?next=/admin/soal");
  if (session.role !== "ADMIN") redirect("/dashboard");

  const [overview, soalList, reports] = await Promise.all([
    getAdminOverview(),
    getAdminSoalList(),
    getAdminContentReports(),
  ]);

  return (
    <div className="max-w-[1280px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div>
        <span className="font-mono text-[11px] uppercase tracking-widest text-pine font-semibold">
          ADM-1 &amp; ADM-2 · Konten &amp; Moderasi
        </span>
        <h1 className="text-2xl sm:text-3xl font-bold text-ink tracking-tight mt-1">
          Bank Soal &amp;{" "}
          <span className="font-serif italic font-normal text-pine">
            Laporan Koreksi
          </span>
        </h1>
      </div>

      <AdminNav openReports={overview.metrics.openReports} />
      <AdminSoalClient soalList={soalList} reports={reports} />
    </div>
  );
}

