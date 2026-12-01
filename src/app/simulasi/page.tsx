import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowUpRight } from "lucide-react";
import { SimulasiLauncher } from "@/components/SimulasiLauncher";
import { getSession } from "@/lib/auth";
import { formatTanggalID } from "@/lib/format";
import { getAvailableSubtopics, getUserExamHistory } from "@/lib/queries/exams";
import { getActivePassingGrades } from "@/lib/queries/info";

export const metadata = {
  title: "Simulasi CAT SKD & Riwayat Nilai",
};

export const dynamic = "force-dynamic";

export default async function SimulasiPage() {
  const session = await getSession();
  if (!session) redirect("/login?next=/simulasi");

  const [passingGrades, subtopics, history] = await Promise.all([
    getActivePassingGrades(),
    getAvailableSubtopics(),
    getUserExamHistory(session.id, 20),
  ]);

  const availableCount = subtopics.reduce((acc, s) => acc + s.total, 0);

  return (
    <div className="max-w-[1140px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="pb-5 border-b border-hairline flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="font-mono text-[11px] uppercase tracking-widest text-pine font-semibold">
            Evaluasi Terukur · CAT BKN
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold text-ink tracking-tight mt-1">
            Simulasi{" "}
            <span className="font-serif italic font-normal text-pine">
              CAT SKD
            </span>{" "}
            &amp; Riwayat Skor
          </h1>
        </div>
        <Link
          href="/latihan"
          className="px-4 py-2.5 min-h-[44px] rounded-lg bg-surface border border-hairline hover:border-pine text-ink text-sm font-semibold inline-flex items-center justify-center shrink-0"
        >
          Mode Latihan Per Subtopik
        </Link>
      </div>

      <SimulasiLauncher
        passingGrades={passingGrades}
        availableCount={availableCount}
      />

      {/* History Ledger */}
      <div className="bg-surface rounded-xl border border-hairline overflow-hidden">
        <div className="px-6 py-4 bg-stone/60 border-b border-hairline flex items-center justify-between">
          <h2 className="font-mono text-xs uppercase tracking-wider font-semibold text-ink">
            Riwayat Sesi Ujian &amp; Latihan ({history.length})
          </h2>
          <Link
            href="/info/simulator-pg"
            className="font-mono text-[11px] text-pine hover:underline"
          >
            Simulator PG
          </Link>
        </div>

        {history.length === 0 ? (
          <div className="p-10 text-center">
            <p className="font-bold text-ink mb-1">Belum ada riwayat simulasi</p>
            <p className="text-sm text-secondary">
              Mulai simulasi pertamamu di atas untuk memantau tren skor TWK, TIU, dan
              TKP.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-hairline bg-paper font-mono text-[11px] uppercase text-muted">
                  <th className="py-3 px-4">Tanggal</th>
                  <th className="py-3 px-4">Mode</th>
                  <th className="py-3 px-4">TWK</th>
                  <th className="py-3 px-4">TIU</th>
                  <th className="py-3 px-4">TKP</th>
                  <th className="py-3 px-4">Total</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Pembahasan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline font-mono tabular-nums">
                {history.map((h) => (
                  <tr key={h.id} className="hover:bg-paper/60">
                    <td className="py-3 px-4 text-secondary">
                      {formatTanggalID(h.finished_at ?? h.started_at, true)}
                    </td>
                    <td className="py-3 px-4 font-sans font-semibold text-ink">
                      {h.mode.replace("_", " ")} ({h.total_soal} soal)
                    </td>
                    <td className="py-3 px-4">{h.skor_twk}</td>
                    <td className="py-3 px-4">{h.skor_tiu}</td>
                    <td className="py-3 px-4">{h.skor_tkp}</td>
                    <td className="py-3 px-4 font-bold text-ink">{h.skor_total}</td>
                    <td className="py-3 px-4">
                      {h.status_lulus === null ? (
                        <span className="text-muted">Latihan</span>
                      ) : h.status_lulus ? (
                        <span className="px-2 py-0.5 rounded bg-pine-tint text-pine font-semibold">
                          LULUS
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded bg-crimson-tint text-crimson font-semibold">
                          BELUM
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <Link
                        href={`/simulasi/${h.id}/hasil`}
                        className="inline-flex items-center gap-1 text-pine font-sans font-semibold hover:underline"
                      >
                        <span>Lihat</span>
                        <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

