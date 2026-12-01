import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { query } from "@/lib/db";

const pgSchema = z.object({
  id: z.number().int().positive().optional(),
  tahun: z.number().int().min(2024).max(2030).default(2026),
  jenis_formasi: z.enum([
    "UMUM",
    "PUTRA/PUTRI PAPUA",
    "PENYANDANG DISABILITAS",
    "LULUSAN TERBAIK",
  ]),
  durasi_menit: z.number().int().min(30).max(180).default(100),
  jml_twk: z.number().int().min(10).max(60).default(30),
  jml_tiu: z.number().int().min(10).max(60).default(35),
  jml_tkp: z.number().int().min(10).max(80).default(45),
  twk_min: z.number().int().min(0).max(150),
  tiu_min: z.number().int().min(0).max(175),
  tkp_min: z.number().int().min(0).max(225),
  total_min: z.number().int().min(0).max(550).nullable().optional(),
  sumber: z.string().trim().min(3).max(200),
  is_active: z.boolean().default(true),
});

export async function POST(request: Request) {
  try {
    await requireAdmin();
    const parsed = pgSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Data passing grade tidak valid" },
        { status: 400 }
      );
    }
    const d = parsed.data;
    if (d.id) {
      await query(
        `UPDATE passing_grades
         SET twk_min = $1, tiu_min = $2, tkp_min = $3, total_min = $4,
             sumber = $5, is_active = $6, durasi_menit = $7
         WHERE id = $8`,
        [d.twk_min, d.tiu_min, d.tkp_min, d.total_min ?? null, d.sumber, d.is_active, d.durasi_menit, d.id]
      );
    } else {
      await query(
        `INSERT INTO passing_grades
          (tahun, jenis_formasi, durasi_menit, jml_twk, jml_tiu, jml_tkp, twk_min, tiu_min, tkp_min, total_min, sumber, is_active)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
         ON CONFLICT (tahun, jenis_formasi, sumber) DO UPDATE SET
           twk_min = EXCLUDED.twk_min, tiu_min = EXCLUDED.tiu_min, tkp_min = EXCLUDED.tkp_min,
           total_min = EXCLUDED.total_min, is_active = EXCLUDED.is_active`,
        [
          d.tahun,
          d.jenis_formasi,
          d.durasi_menit,
          d.jml_twk,
          d.jml_tiu,
          d.jml_tkp,
          d.twk_min,
          d.tiu_min,
          d.tkp_min,
          d.total_min ?? null,
          d.sumber,
          d.is_active,
        ]
      );
    }
    revalidateTag("config", "max");
    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof Error && (err.message === "UNAUTHORIZED" || err.message === "FORBIDDEN")) {
      return NextResponse.json({ error: "Akses admin diperlukan" }, { status: 403 });
    }
    return NextResponse.json({ error: "Gagal menyimpan passing grade" }, { status: 500 });
  }
}

