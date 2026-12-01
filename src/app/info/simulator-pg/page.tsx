import Link from "next/link";
import { PassingGradeSimulator } from "@/components/PassingGradeSimulator";
import { getActivePassingGrades } from "@/lib/queries/info";

export const metadata = {
  title: "Simulator Passing Grade SKD 2026",
};

export const revalidate = 300;

export default async function SimulatorPgPage() {
  const configs = await getActivePassingGrades();

  return (
    <div className="max-w-[1200px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="pb-6 border-b border-hairline flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="font-mono text-[11px] uppercase tracking-widest text-pine font-semibold">
            SIM-4 · Konfigurasi Berversi dari Database
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold text-ink tracking-tight mt-1">
            Simulator{" "}
            <span className="font-serif italic font-normal text-pine">
              Passing Grade
            </span>{" "}
            SKD
          </h1>
          <p className="text-sm text-secondary mt-1.5 max-w-2xl">
            Uji kombinasi skor TWK, TIU, dan TKP terhadap ambang batas setiap jalur
            formasi CPNS. Data ambang batas diambil langsung dari tabel konfigurasi sistem.
          </p>
        </div>
        <Link
          href="/tryout-mini"
          className="px-4 py-2.5 min-h-[44px] rounded-lg bg-pine hover:bg-pine-hover text-white text-sm font-semibold inline-flex items-center justify-center shrink-0"
        >
          Coba Mini Tryout Gratis
        </Link>
      </div>

      <PassingGradeSimulator configs={configs} />
    </div>
  );
}

