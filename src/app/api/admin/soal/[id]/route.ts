import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { query } from "@/lib/db";

const patchSchema = z.object({
  status_review: z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]).optional(),
  subtopik: z.string().trim().min(2).max(80).optional(),
  pertanyaan: z.string().trim().min(10).optional(),
  pembahasan: z.string().trim().min(10).optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await context.params;
    const soalId = Number(id);
    if (!Number.isInteger(soalId) || soalId <= 0) {
      return NextResponse.json({ error: "ID soal tidak valid" }, { status: 400 });
    }
    const parsed = patchSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "Data soal tidak valid" }, { status: 400 });
    }

    const d = parsed.data;
    const fields: string[] = [];
    const params: unknown[] = [];
    let idx = 1;
    if (d.status_review) {
      fields.push(`status_review = $${idx++}`);
      params.push(d.status_review);
    }
    if (d.subtopik) {
      fields.push(`subtopik = $${idx++}`);
      params.push(d.subtopik);
    }
    if (d.pertanyaan) {
      fields.push(`pertanyaan = $${idx++}`);
      params.push(d.pertanyaan);
    }
    if (d.pembahasan) {
      fields.push(`pembahasan = $${idx++}`);
      params.push(d.pembahasan);
    }
    if (fields.length === 0) return NextResponse.json({ ok: true });

    fields.push("updated_at = now()");
    params.push(soalId);
    await query(`UPDATE soal SET ${fields.join(", ")} WHERE id = $${idx}`, params);
    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof Error && (err.message === "UNAUTHORIZED" || err.message === "FORBIDDEN")) {
      return NextResponse.json({ error: "Akses admin diperlukan" }, { status: 403 });
    }
    return NextResponse.json({ error: "Gagal memperbarui soal" }, { status: 500 });
  }
}

