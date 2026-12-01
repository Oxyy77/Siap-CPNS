import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { query } from "@/lib/db";

const soalSchema = z.object({
  kategori: z.enum(["TWK", "TIU", "TKP"]),
  subtopik: z.string().trim().min(2).max(80),
  kesulitan: z.number().int().min(1).max(3).default(2),
  pertanyaan: z.string().trim().min(10),
  opsi: z
    .array(
      z.object({
        kode: z.enum(["A", "B", "C", "D", "E"]),
        teks: z.string().trim().min(1),
      })
    )
    .length(5),
  bobot: z.record(z.enum(["A", "B", "C", "D", "E"]), z.number().int().min(0).max(5)),
  pembahasan: z.string().trim().min(10),
  lisensi: z.string().trim().min(2).max(60).default("INTERNAL_ORIGINAL"),
  status_review: z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]).default("PUBLISHED"),
});

export async function POST(request: Request) {
  try {
    await requireAdmin();
    const parsed = soalSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Data soal tidak valid" },
        { status: 400 }
      );
    }
    const d = parsed.data;
    const res = await query<{ id: string }>(
      `INSERT INTO soal
        (kategori, subtopik, kesulitan, pertanyaan, opsi_json, kunci_atau_bobot_json, pembahasan, lisensi, status_review)
       VALUES ($1, $2, $3, $4, $5::jsonb, $6::jsonb, $7, $8, $9)
       RETURNING id`,
      [
        d.kategori,
        d.subtopik,
        d.kesulitan,
        d.pertanyaan,
        JSON.stringify(d.opsi),
        JSON.stringify(d.bobot),
        d.pembahasan,
        d.lisensi,
        d.status_review,
      ]
    );
    return NextResponse.json({ ok: true, id: Number(res.rows[0].id) }, { status: 201 });
  } catch (err) {
    if (err instanceof Error && (err.message === "UNAUTHORIZED" || err.message === "FORBIDDEN")) {
      return NextResponse.json({ error: "Akses admin diperlukan" }, { status: 403 });
    }
    console.error("Create soal error:", err);
    return NextResponse.json({ error: "Gagal menambah soal" }, { status: 500 });
  }
}

