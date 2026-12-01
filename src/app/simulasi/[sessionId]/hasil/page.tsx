import { notFound, redirect } from "next/navigation";
import { ExamResultView } from "@/components/ExamResultView";
import { getSession } from "@/lib/auth";
import { getExamSessionResult } from "@/lib/queries/exams";

export const dynamic = "force-dynamic";

export default async function SimulasiHasilPage({
  params,
}: {
  params: Promise<{ sessionId: string }>;
}) {
  const { sessionId } = await params;
  const session = await getSession();
  if (!session) redirect(`/login?next=/simulasi/${sessionId}/hasil`);

  const result = await getExamSessionResult(sessionId, session.id);
  if (!result) {
    notFound();
  }

  return (
    <ExamResultView
      session={result.session}
      counts={result.counts}
      thresholds={result.thresholds}
      avgSecondsPerQuestion={result.avgSecondsPerQuestion}
      subtopicBreakdown={result.subtopicBreakdown}
      answers={result.answers}
      retryHref={
        ["LATIHAN", "KUIS_HARIAN", "DRILL_SALAH"].includes(result.session.mode)
          ? "/latihan"
          : "/simulasi"
      }
      backHref="/dashboard"
      backLabel="Kembali ke Dashboard"
    />
  );
}

