import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { updateSavedFormasiMeta } from "@/lib/queries/targets";

const updateSchema = z.object({
  prioritas: z.enum(["PILIHAN_UTAMA", "CADANGAN", "PANTAU"]).optional(),
  catatan: z.string().max(1000).optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireUser();
    const { id } = await context.params;
    const savedId = Number(id);
    if (!Number.isInteger(savedId) || savedId <= 0) {
      return NextResponse.json({ error: "ID target tidak valid" }, { status: 400 });
    }
    const body = await request.json();
    const parsed = updateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Input tidak valid" }, { status: 400 });
    }
    await updateSavedFormasiMeta(user.id, savedId, parsed.data);
    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Silakan masuk terlebih dahulu." }, { status: 401 });
    }
    return NextResponse.json({ error: "Gagal memperbarui target." }, { status: 500 });
  }
}

