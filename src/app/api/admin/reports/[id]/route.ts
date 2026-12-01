import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { query } from "@/lib/db";

const schema = z.object({
  status: z.enum(["OPEN", "RESOLVED", "REJECTED"]),
  catatan_adm: z.string().trim().max(500).optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await context.params;
    const reportId = Number(id);
    if (!Number.isInteger(reportId) || reportId <= 0) {
      return NextResponse.json({ error: "ID laporan tidak valid" }, { status: 400 });
    }
    const parsed = schema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "Status tidak valid" }, { status: 400 });
    }
    await query(
      `UPDATE content_reports
       SET status = $1,
           catatan_adm = COALESCE($2, catatan_adm),
           resolved_at = CASE WHEN $1 IN ('RESOLVED', 'REJECTED') THEN now() ELSE NULL END
       WHERE id = $3`,
      [parsed.data.status, parsed.data.catatan_adm ?? null, reportId]
    );
    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof Error && (err.message === "UNAUTHORIZED" || err.message === "FORBIDDEN")) {
      return NextResponse.json({ error: "Akses admin diperlukan" }, { status: 403 });
    }
    return NextResponse.json({ error: "Gagal memperbarui laporan" }, { status: 500 });
  }
}

