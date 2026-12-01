import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { query } from "@/lib/db";

const timelineSchema = z.object({
  id: z.number().int().positive().optional(),
  tahap: z.string().trim().min(3).max(160),
  deskripsi: z.string().trim().max(400).nullable().optional(),
  mulai_at: z.string().min(10),
  selesai_at: z.string().nullable().optional(),
  is_resmi: z.boolean().default(false),
  sumber_nama: z.string().trim().min(2).max(160),
  sumber_url: z.string().trim().url().nullable().optional(),
  urutan: z.number().int().min(1).max(50).default(1),
});

export async function POST(request: Request) {
  try {
    await requireAdmin();
    const parsed = timelineSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Data jadwal tidak valid" },
        { status: 400 }
      );
    }
    const d = parsed.data;
    if (d.id) {
      await query(
        `UPDATE timeline_events
         SET tahap = $1, deskripsi = $2, mulai_at = $3::timestamptz,
             selesai_at = $4::timestamptz, is_resmi = $5,
             sumber_nama = $6, sumber_url = $7, verified_at = now(), urutan = $8
         WHERE id = $9`,
        [
          d.tahap,
          d.deskripsi ?? null,
          d.mulai_at,
          d.selesai_at || null,
          d.is_resmi,
          d.sumber_nama,
          d.sumber_url || null,
          d.urutan,
          d.id,
        ]
      );
    } else {
      await query(
        `INSERT INTO timeline_events
          (tahap, deskripsi, mulai_at, selesai_at, is_resmi, sumber_nama, sumber_url, urutan)
         VALUES ($1, $2, $3::timestamptz, $4::timestamptz, $5, $6, $7, $8)`,
        [
          d.tahap,
          d.deskripsi ?? null,
          d.mulai_at,
          d.selesai_at || null,
          d.is_resmi,
          d.sumber_nama,
          d.sumber_url || null,
          d.urutan,
        ]
      );
    }
    revalidateTag("config", "max");
    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof Error && (err.message === "UNAUTHORIZED" || err.message === "FORBIDDEN")) {
      return NextResponse.json({ error: "Akses admin diperlukan" }, { status: 403 });
    }
    return NextResponse.json({ error: "Gagal menyimpan jadwal tahapan" }, { status: 500 });
  }
}

