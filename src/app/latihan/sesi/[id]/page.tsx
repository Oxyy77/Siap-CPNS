import { notFound, redirect } from "next/navigation";
import { CatPaperShell } from "@/components/CatPaperShell";
import { getSession } from "@/lib/auth";
import { getExamSessionForRunner } from "@/lib/queries/exams";

export const dynamic = "force-dynamic";

export default async function LatihanSesiPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await getSession();
  if (!session) redirect(`/login?next=/latihan/sesi/${id}`);

  const data = await getExamSessionForRunner(id, session.id);
  if (!data) notFound();
  if (data.session.finished_at) {
    redirect(`/simulasi/${id}/hasil`);
  }

  return (
    <CatPaperShell
      session={data.session}
      initialQuestions={data.questions}
      resultHref={`/simulasi/${id}/hasil`}
      exitHref="/latihan"
      allowInstantCheck={true}
    />
  );
}

