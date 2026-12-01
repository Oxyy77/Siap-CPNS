import { notFound, redirect } from "next/navigation";
import { CatPaperShell } from "@/components/CatPaperShell";
import { getSession } from "@/lib/auth";
import { getExamSessionForRunner } from "@/lib/queries/exams";

export const dynamic = "force-dynamic";

export default async function TryoutMiniSessionPage({
  params,
}: {
  params: Promise<{ sessionId: string }>;
}) {
  const { sessionId } = await params;
  const session = await getSession();
  const data = await getExamSessionForRunner(sessionId, session?.id ?? null);

  if (!data) notFound();
  if (data.session.finished_at) {
    redirect(`/tryout-mini/${sessionId}/hasil`);
  }

  return (
    <CatPaperShell
      session={data.session}
      initialQuestions={data.questions}
      resultHref={`/tryout-mini/${sessionId}/hasil`}
      exitHref="/tryout-mini"
      allowInstantCheck={false}
    />
  );
}

