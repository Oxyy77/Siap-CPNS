import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { checkPracticeAnswer, saveExamAnswerProgress } from "@/lib/queries/exams";

const batchAnswerSchema = z.object({
  updates: z
    .array(
      z.object({
        soalId: z.number().int().positive(),
        jawabanUser: z.enum(["A", "B", "C", "D", "E"]).nullable().optional(),
        isRagu: z.boolean().optional(),
        durasiDetik: z.number().int().min(0).max(7200).optional(),
      })
    )
    .min(1)
    .max(120),
});

const instantCheckSchema = z.object({
  soalId: z.number().int().positive(),
  jawabanUser: z.enum(["A", "B", "C", "D", "E"]),
  durasiDetik: z.number().int().min(0).max(7200).default(0),
});

// Autosave progress during CAT / Latihan
export async function PATCH(
  request: Request,
  context: { params: Promise<{ sessionId: string }> }
) {
  try {
    const session = await getSession();
    const { sessionId } = await context.params;
    const body = await request.json();
    const parsed = batchAnswerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Format jawaban tidak valid" }, { status: 400 });
    }
    await saveExamAnswerProgress(sessionId, session?.id ?? null, parsed.data.updates);
    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof Error && err.message === "FORBIDDEN") {
      return NextResponse.json({ error: "Akses ditolak" }, { status: 403 });
    }
    if (err instanceof Error && err.message === "SESSION_ALREADY_FINISHED") {
      return NextResponse.json({ error: "Sesi sudah selesai" }, { status: 409 });
    }
    return NextResponse.json({ error: "Gagal menyimpan jawaban" }, { status: 500 });
  }
}

// Instant check for LATIHAN / KUIS_HARIAN / DRILL_SALAH modes (LAT-2)
export async function POST(
  request: Request,
  context: { params: Promise<{ sessionId: string }> }
) {
  try {
    const session = await getSession();
    const { sessionId } = await context.params;
    const body = await request.json();
    const parsed = instantCheckSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Input tidak valid" }, { status: 400 });
    }
    const result = await checkPracticeAnswer(
      sessionId,
      session?.id ?? null,
      parsed.data.soalId,
      parsed.data.jawabanUser,
      parsed.data.durasiDetik
    );
    return NextResponse.json(result);
  } catch (err) {
    if (err instanceof Error && err.message === "FORBIDDEN") {
      return NextResponse.json({ error: "Akses ditolak" }, { status: 403 });
    }
    if (err instanceof Error && err.message === "INSTANT_CHECK_NOT_ALLOWED") {
      return NextResponse.json(
        { error: "Pembahasan instan tidak tersedia saat simulasi CAT penuh." },
        { status: 403 }
      );
    }
    return NextResponse.json({ error: "Gagal memeriksa jawaban" }, { status: 500 });
  }
}

