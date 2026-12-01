import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { createExamSession } from "@/lib/queries/exams";

// Simple per-client sliding-window rate limiter to protect bank soal from scraping (PRD 8.4)
// shortcut: in-memory per-process Map, upgrade to Redis rate-limiter for multi-instance prod
const rateLimitMap = new Map<string, number[]>();
function checkRateLimit(key: string, maxRequests = 12, windowMs = 60_000): boolean {
  const now = Date.now();
  const timestamps = (rateLimitMap.get(key) ?? []).filter((t) => now - t < windowMs);
  if (timestamps.length >= maxRequests) return false;
  timestamps.push(now);
  rateLimitMap.set(key, timestamps);
  return true;
}

const createExamSchema = z.object({
  mode: z.enum(["MINI", "LATIHAN", "KUIS_HARIAN", "DRILL_SALAH", "CAT_PENUH"]),
  kategori: z.enum(["TWK", "TIU", "TKP"]).nullable().optional(),
  subtopik: z.string().trim().max(120).nullable().optional(),
  jumlahSoal: z.number().int().min(5).max(30).optional(),
  withTimer: z.boolean().optional(),
  passingGradeId: z.number().int().positive().nullable().optional(),
});

export async function POST(request: Request) {
  try {
    const session = await getSession();
    const clientIp = request.headers.get("x-forwarded-for") || "local";
    const limitKey = session?.id ?? `guest:${clientIp}`;
    if (!checkRateLimit(limitKey)) {
      return NextResponse.json(
        { error: "Terlalu banyak permintaan sesi dalam 1 menit. Tunggu sebentar." },
        { status: 429 }
      );
    }

    const body = await request.json();
    const parsed = createExamSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Konfigurasi sesi tidak valid" },
        { status: 400 }
      );
    }

    // Only MINI mode is allowed for guests (PRD AUTH-1)
    if (parsed.data.mode !== "MINI" && !session) {
      return NextResponse.json(
        { error: "Silakan masuk untuk memulai mode latihan atau simulasi penuh." },
        { status: 401 }
      );
    }

    const created = await createExamSession({
      userId: session?.id ?? null,
      mode: parsed.data.mode,
      kategori: parsed.data.kategori ?? null,
      subtopik: parsed.data.subtopik ?? null,
      jumlahSoal: parsed.data.jumlahSoal,
      withTimer: parsed.data.withTimer,
      passingGradeId: parsed.data.passingGradeId ?? null,
    });

    return NextResponse.json(created, { status: 201 });
  } catch (err) {
    if (err instanceof Error && err.message === "NO_WRONG_QUESTIONS") {
      return NextResponse.json(
        { error: "Belum ada soal yang salah pada riwayatmu. Kerjakan latihan terlebih dahulu." },
        { status: 400 }
      );
    }
    if (err instanceof Error && err.message === "NO_QUESTIONS_AVAILABLE") {
      return NextResponse.json(
        { error: "Belum ada soal tersedia untuk filter yang dipilih." },
        { status: 400 }
      );
    }
    console.error("Create exam session error:", err);
    return NextResponse.json({ error: "Gagal memulai sesi ujian." }, { status: 500 });
  }
}

