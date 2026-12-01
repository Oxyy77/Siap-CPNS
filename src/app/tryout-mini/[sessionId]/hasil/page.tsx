import { notFound, redirect } from "next/navigation";
import { ExamResultView } from "@/components/ExamResultView";
import { getSession } from "@/lib/auth";
import { getExamSessionResult } from "@/lib/queries/exams";

export const dynamic = "force-dynamic";

export default async function TryoutMiniResultPage({
  params,
}: {
  params: Promise<{ sessionId: string }>;
}) {
  const { sessionId } = await params;
  const session = await getSession();
  const result = await getExamSessionResult(sessionId, session?.id ?? null);

  if (!result) {
    // Check if unfinished
    redirect(`/tryout-mini/${sessionId}`);
  }
  if (!result.session) notFound();

  return (
    <ExamResultView
      session={result.session}
      counts={result.counts}
      thresholds={result.thresholds}
      avgSecondsPerQuestion={result.avgSecondsPerQuestion}
      subtopicBreakdown={result.subtopicBreakdown}
      answers={result.answers}
      retryHref="/tryout-mini"
      backHref={session ? "/dashboard" : "/"}
      backLabel={session ? "Kembali ke Dashboard" : "Kembali ke Beranda"}
    />
  );
}

