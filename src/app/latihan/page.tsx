import Link from "next/link";
import { redirect } from "next/navigation";
import { LatihanLauncher } from "@/components/LatihanLauncher";
import { getCurrentUserWithProfile } from "@/lib/auth";
import { getAvailableSubtopics, getWrongQuestionCount } from "@/lib/queries/exams";

export const metadata = {
  title: "Latihan Soal SKD & Kuis 5 Menit",
};

export const dynamic = "force-dynamic";

export default async function LatihanPage() {
  const auth = await getCurrentUserWithProfile();
  if (!auth) redirect("/login?next=/latihan");

  const [subtopics, wrongCount] = await Promise.all([
    getAvailableSubtopics(),
    getWrongQuestionCount(auth.user.id),
  ]);

  return (
    <div className="max-w-[1140px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="pb-5 border-b border-hairline flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="font-mono text-[11px] uppercase tracking-widest text-pine font-semibold">
            LAT-1 · LAT-2 · LAT-3 · Pembahasan Instan
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold text-ink tracking-tight mt-1">
            Latihan{" "}
            <span className="font-serif italic font-normal text-pine">
              Subtopik &amp; Kuis Harian
            </span>
          </h1>
        </div>
        <Link
          href="/simulasi"
          className="px-4 py-2.5 min-h-[44px] rounded-lg bg-surface border border-hairline hover:border-pine text-ink text-sm font-semibold inline-flex items-center justify-center shrink-0"
        >
          Ke Simulasi CAT Penuh
        </Link>
      </div>

      <LatihanLauncher
        subtopics={subtopics}
        wrongCount={wrongCount}
        currentStreak={auth.profile?.current_streak ?? 0}
      />
    </div>
  );
}

