import { notFound, redirect } from "next/navigation";
import { CatPaperShell } from "@/components/CatPaperShell";
import { getSession } from "@/lib/auth";
import { getExamSessionForRunner } from "@/lib/queries/exams";

export const dynamic = "force-dynamic";

export default async function SimulasiSessionPage({
  params,
}: {
  params: Promise<{ sessionId: string }>;
}) {
  const { sessionId } = await params;
  const session = await getSession();
  if (!session) redirect(`/login?next=/simulasi/${sessionId}`);

  const data = await getExamSessionForRunner(sessionId, session.id);
  if (!data) notFound();
  if (data.session.finished_at) {
    redirect(`/simulasi/${sessionId}/hasil`);
  }

  return (
    <CatPaperShell
      session={data.session}
      initialQuestions={data.questions}
      resultHref={`/simulasi/${sessionId}/hasil`}
      exitHref="/simulasi"
      allowInstantCheck={false}
    />
  );
}

