import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, Bookmark, Flame, MonitorPlay, Target, UserCheck } from "lucide-react";
import { ScoreTrendChart } from "@/components/ScoreTrendChart";
import { getCurrentUserWithProfile } from "@/lib/auth";
import { formatPrioritasLabel, formatTanggalID, toTitleCaseJabatan } from "@/lib/format";
import { getUserExamHistory, getUserSubtopikAnalytics } from "@/lib/queries/exams";
import { getUserSavedFormasiWithChecklist } from "@/lib/queries/targets";

export const metadata = {
  title: "Dashboard Persiapan CPNS",
};

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const auth = await getCurrentUserWithProfile();
  if (!auth) redirect("/login?next=/dashboard");

  const [targets, history, subtopikStats] = await Promise.all([
    getUserSavedFormasiWithChecklist(auth.user.id),
    getUserExamHistory(auth.user.id, 10),
    getUserSubtopikAnalytics(auth.user.id),
  ]);

  const totalChecklist = targets.reduce((acc, t) => acc + t.checklist.length, 0);
  const doneChecklist = targets.reduce(
    (acc, t) => acc + t.checklist.filter((c) => c.is_done).length,
    0
  );
  const berkasPct =
    totalChecklist > 0 ? Math.round((doneChecklist / totalChecklist) * 100) : 0;

  const latestScore = history[0]?.skor_total ?? null;
  const chartData = [...history]
    .reverse()
    .map((h, i) => ({
      label: `#${i + 1}`,
      total: h.skor_total,
      twk: h.skor_twk,
      tiu: h.skor_tiu,
      tkp: h.skor_tkp,
    }));

  const profileIncomplete =
    !auth.profile?.jenjang || !auth.profile?.prodi_id || !auth.profile?.tahun_lahir;

  return (
    <div className="max-w-[1280px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header */}
      <div className="pb-6 border-b border-hairline flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="font-mono text-[11px] uppercase tracking-widest text-pine font-semibold">
            Ringkasan Persiapan · {auth.user.email}
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold text-ink tracking-tight mt-1">
            Halo,{" "}
            <span className="font-serif italic font-normal text-pine">
              {auth.user.name || auth.user.email.split("@")[0]}
            </span>
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/latihan"
            className="px-4 py-2.5 min-h-[44px] rounded-lg bg-pine hover:bg-pine-hover text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5"
          >
            <span>Kuis 5 Menit</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
          <Link
            href="/simulasi"
            className="px-4 py-2.5 min-h-[44px] rounded-lg bg-surface border border-hairline hover:border-pine text-ink text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5"
          >
            <MonitorPlay className="w-4 h-4 text-pine" aria-hidden="true" />
            <span>Simulasi CAT</span>
          </Link>
        </div>
      </div>

      {/* Onboarding reminder if profile incomplete */}
      {profileIncomplete && (
        <div className="rounded-xl bg-ochre-tint border border-ochre/30 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <UserCheck className="w-5 h-5 text-ochre shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="font-bold text-sm text-ink">
                Lengkapi Profil Kelayakan Pelamar
              </p>
              <p className="text-xs text-secondary mt-0.5">
                Isi jenjang, program studi, dan tahun lahir agar Kalkulator Kelayakan
                (&quot;Cocok Gak Ya?&quot;) aktif di setiap kartu formasi.
              </p>
            </div>
          </div>
          <Link
            href="/profil"
            className="px-4 py-2 min-h-[40px] rounded-lg bg-ink hover:bg-pine text-white text-xs font-semibold inline-flex items-center justify-center shrink-0"
          >
            Lengkapi Profil
          </Link>
        </div>
      )}

      {/* 4 KPI Ledger Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 font-mono tabular-nums">
        <div className="bg-surface rounded-xl border border-hairline p-5">
          <span className="text-[11px] uppercase text-muted inline-flex items-center gap-1.5">
            <Bookmark className="w-3.5 h-3.5 text-pine" aria-hidden="true" />
            Formasi Target
          </span>
          <div className="text-2xl font-bold text-ink mt-1.5">{targets.length}</div>
          <div className="text-[11px] text-secondary mt-1">
            Berkas siap: {berkasPct}% ({doneChecklist}/{totalChecklist})
          </div>
        </div>

        <div className="bg-surface rounded-xl border border-hairline p-5">
          <span className="text-[11px] uppercase text-muted inline-flex items-center gap-1.5">
            <Flame className="w-3.5 h-3.5 text-ochre" aria-hidden="true" />
            Streak Harian
          </span>
          <div className="text-2xl font-bold text-ink mt-1.5">
            {auth.profile?.current_streak ?? 0} Hari
          </div>
          <div className="text-[11px] text-secondary mt-1">
            Terpanjang: {auth.profile?.longest_streak ?? 0} hari
          </div>
        </div>

        <div className="bg-surface rounded-xl border border-hairline p-5">
          <span className="text-[11px] uppercase text-muted inline-flex items-center gap-1.5">
            <Target className="w-3.5 h-3.5 text-pine" aria-hidden="true" />
            Skor Terakhir
          </span>
          <div className="text-2xl font-bold text-pine mt-1.5">
            {latestScore !== null ? latestScore : "-"}
          </div>
          <div className="text-[11px] text-secondary mt-1">
            Target SKD: {auth.profile?.target_skor ?? 400}
          </div>
        </div>

        <div className="bg-surface rounded-xl border border-hairline p-5">
          <span className="text-[11px] uppercase text-muted block">Sesi Selesai</span>
          <div className="text-2xl font-bold text-ink mt-1.5">{history.length}</div>
          <div className="text-[11px] text-secondary mt-1">
            {history[0]
              ? `Terakhir ${formatTanggalID(history[0].finished_at)}`
              : "Belum ada sesi"}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Score Trend Chart (7 cols) */}
        <section className="lg:col-span-7 bg-surface rounded-xl border border-hairline p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <span className="font-mono text-[11px] uppercase tracking-wider text-muted">
                Perkembangan Belajar
              </span>
              <h2 className="font-bold text-lg text-ink">Tren Skor SKD</h2>
            </div>
            <Link href="/simulasi" className="text-xs font-semibold text-pine hover:underline">
              Semua Riwayat
            </Link>
          </div>
          <ScoreTrendChart data={chartData} />
        </section>

        {/* Weakest Subtopics (5 cols) */}
        <section className="lg:col-span-5 bg-surface rounded-xl border border-hairline overflow-hidden">
          <div className="px-5 py-4 bg-stone/60 border-b border-hairline flex items-center justify-between">
            <h2 className="font-mono text-xs uppercase tracking-wider font-semibold text-ink">
              Subtopik Prioritas Latihan
            </h2>
            <Link href="/latihan" className="font-mono text-[11px] text-pine hover:underline">
              Latih Sekarang
            </Link>
          </div>

          {subtopikStats.length === 0 ? (
            <div className="p-6 text-center text-xs text-secondary">
              Kerjakan kuis 5 menit atau simulasi CAT agar sistem memetakan kelemahan
              subtopikmu.
            </div>
          ) : (
            <div className="divide-y divide-hairline">
              {subtopikStats.slice(0, 6).map((s) => (
                <div
                  key={`${s.kategori}-${s.subtopik}`}
                  className="px-5 py-3 flex items-center justify-between gap-3 text-xs"
                >
                  <div className="min-w-0">
                    <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-stone text-ink mr-1.5">
                      {s.kategori}
                    </span>
                    <span className="font-semibold text-ink truncate">{s.subtopik}</span>
                  </div>
                  <span className="font-mono tabular-nums font-bold text-ochre shrink-0">
                    {s.rata_rata_skor}/5 ({s.total_dikerjakan} soal)
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Saved Targets Summary */}
      <section className="bg-surface rounded-xl border border-hairline overflow-hidden">
        <div className="px-6 py-4 bg-stone/60 border-b border-hairline flex items-center justify-between">
          <h2 className="font-mono text-xs uppercase tracking-wider font-semibold text-ink">
            Ringkasan Formasi Target &amp; Progres Berkas
          </h2>
          <Link href="/target" className="font-mono text-[11px] text-pine hover:underline">
            Kelola Checklist &rarr;
          </Link>
        </div>

        {targets.length === 0 ? (
          <div className="p-8 text-center text-sm text-secondary">
            Belum ada formasi target tersimpan.{" "}
            <Link href="/formasi" className="text-pine font-semibold underline">
              Cari formasi sekarang
            </Link>
            .
          </div>
        ) : (
          <div className="divide-y divide-hairline">
            {targets.slice(0, 4).map((t) => {
              const done = t.checklist.filter((c) => c.is_done).length;
              const tot = t.checklist.length;
              const pct = tot > 0 ? Math.round((done / tot) * 100) : 0;
              return (
                <div
                  key={t.id}
                  className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <span className="font-mono text-[10px] uppercase px-2 py-0.5 rounded bg-pine-tint text-pine font-semibold mr-2">
                      {formatPrioritasLabel(t.prioritas)}
                    </span>
                    <Link
                      href={`/formasi/${t.formasi_id}`}
                      className="font-semibold text-sm text-ink hover:text-pine"
                    >
                      {toTitleCaseJabatan(t.jabatan)}
                    </Link>
                    <p className="text-xs text-secondary mt-0.5">{t.instansi_nama}</p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0 font-mono text-xs tabular-nums">
                    <div className="w-28 h-1.5 bg-stone rounded-full overflow-hidden">
                      <div className="h-full bg-pine" style={{ width: `${pct}%` }} />
                    </div>
                    <span className="font-bold text-pine">
                      {done}/{tot} ({pct}%)
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

