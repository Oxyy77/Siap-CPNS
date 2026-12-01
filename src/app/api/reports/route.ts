import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { query } from "@/lib/db";
import {
  checkRateLimit,
  getClientIp,
  rateLimitExceededResponse,
} from "@/lib/ratelimit";

const reportSchema = z.object({
  targetType: z.enum(["FORMASI", "SOAL"]),
  formasiId: z.string().uuid().optional(),
  soalId: z.number().int().positive().optional(),
  kategori: z.string().trim().min(2).max(50),
  pesan: z.string().trim().min(10, "Jelaskan koreksi minimal 10 karakter").max(1000),
});

export async function POST(request: Request) {
  try {
    const session = await getSession();
    const rl = await checkRateLimit({
      bucket: "reports:create",
      key: session?.id ?? getClientIp(request),
      limit: 5,
      windowMs: 10 * 60_000,
    });
    if (!rl.allowed) {
      return rateLimitExceededResponse(
        rl,
        "Batas pengiriman laporan koreksi tercapai. Coba lagi dalam beberapa menit."
      );
    }

    const body = await request.json();
    const parsed = reportSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Laporan tidak valid" },
        { status: 400 }
      );
    }
    const d = parsed.data;
    if (d.targetType === "FORMASI" && !d.formasiId) {
      return NextResponse.json({ error: "formasiId wajib diisi" }, { status: 400 });
    }
    if (d.targetType === "SOAL" && !d.soalId) {
      return NextResponse.json({ error: "soalId wajib diisi" }, { status: 400 });
    }

    await query(
      `INSERT INTO content_reports (user_id, target_type, formasi_id, soal_id, kategori, pesan)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [
        session?.id ?? null,
        d.targetType,
        d.targetType === "FORMASI" ? d.formasiId : null,
        d.targetType === "SOAL" ? d.soalId : null,
        d.kategori,
        d.pesan,
      ]
    );

    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (err) {
    console.error("Create report error:", err);
    return NextResponse.json({ error: "Gagal mengirim laporan koreksi." }, { status: 500 });
  }
}

