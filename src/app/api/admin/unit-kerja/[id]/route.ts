import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { withTransaction } from "@/lib/db";

const schema = z.object({
  provinsi: z.string().trim().max(80).nullable(),
  kabupaten_kota: z.string().trim().max(100).nullable().optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await context.params;
    const unitId = Number(id);
    if (!Number.isInteger(unitId) || unitId <= 0) {
      return NextResponse.json({ error: "ID unit kerja tidak valid" }, { status: 400 });
    }
    const parsed = schema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "Data wilayah tidak valid" }, { status: 400 });
    }

    await withTransaction(async (client) => {
      await client.query(
        `UPDATE unit_kerja
         SET provinsi = $1, kabupaten_kota = $2, is_wilayah_verified = true, updated_at = now()
         WHERE id = $3`,
        [parsed.data.provinsi || null, parsed.data.kabupaten_kota || null, unitId]
      );
      await client.query(
        `UPDATE formasi SET wilayah_terpetakan = $1, updated_at = now() WHERE unit_kerja_id = $2`,
        [parsed.data.provinsi || null, unitId]
      );
    });

    revalidateTag("formasi", "max");
    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof Error && (err.message === "UNAUTHORIZED" || err.message === "FORBIDDEN")) {
      return NextResponse.json({ error: "Akses admin diperlukan" }, { status: 403 });
    }
    return NextResponse.json({ error: "Gagal memperbarui pemetaan wilayah" }, { status: 500 });
  }
}

