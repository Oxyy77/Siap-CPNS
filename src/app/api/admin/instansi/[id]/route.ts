import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { query } from "@/lib/db";

const schema = z.object({
  sektor_usulan: z.string().trim().min(2).max(120),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await context.params;
    const instansiId = Number(id);
    if (!Number.isInteger(instansiId) || instansiId <= 0) {
      return NextResponse.json({ error: "ID instansi tidak valid" }, { status: 400 });
    }
    const parsed = schema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "Nama sektor tidak valid" }, { status: 400 });
    }

    await query(
      `UPDATE instansi
       SET sektor_usulan = $1, is_sektor_verified = true, updated_at = now()
       WHERE id = $2`,
      [parsed.data.sektor_usulan, instansiId]
    );
    revalidateTag("formasi", "max");
    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof Error && (err.message === "UNAUTHORIZED" || err.message === "FORBIDDEN")) {
      return NextResponse.json({ error: "Akses admin diperlukan" }, { status: 403 });
    }
    return NextResponse.json({ error: "Gagal memperbarui sektor instansi" }, { status: 500 });
  }
}

