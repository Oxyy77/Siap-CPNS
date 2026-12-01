import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { finishExamSession } from "@/lib/queries/exams";

const finishSchema = z.object({
  answers: z
    .array(
      z.object({
        soalId: z.number().int().positive(),
        jawabanUser: z.enum(["A", "B", "C", "D", "E"]).nullable(),
        isRagu: z.boolean().default(false),
        durasiDetik: z.number().int().min(0).max(7200).default(0),
      })
    )
    .optional(),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ sessionId: string }> }
) {
  try {
    const session = await getSession();
    const { sessionId } = await context.params;
    const body = await request.json().catch(() => ({}));
    const parsed = finishSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Format payload tidak valid" }, { status: 400 });
    }

    const result = await finishExamSession(
      sessionId,
      session?.id ?? null,
      parsed.data.answers
    );
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    if (err instanceof Error && err.message === "FORBIDDEN") {
      return NextResponse.json({ error: "Akses ditolak" }, { status: 403 });
    }
    if (err instanceof Error && err.message === "SESSION_NOT_FOUND") {
      return NextResponse.json({ error: "Sesi tidak ditemukan" }, { status: 404 });
    }
    console.error("Finish exam error:", err);
    return NextResponse.json({ error: "Gagal menyelesaikan sesi ujian." }, { status: 500 });
  }
}

