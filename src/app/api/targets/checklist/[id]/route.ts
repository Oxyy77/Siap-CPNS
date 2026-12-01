import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { toggleChecklistItem } from "@/lib/queries/targets";

const patchSchema = z.object({
  is_done: z.boolean(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireUser();
    const { id } = await context.params;
    const checklistId = Number(id);
    if (!Number.isInteger(checklistId) || checklistId <= 0) {
      return NextResponse.json({ error: "ID checklist tidak valid" }, { status: 400 });
    }
    const body = await request.json();
    const parsed = patchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Input tidak valid" }, { status: 400 });
    }
    const updated = await toggleChecklistItem(user.id, checklistId, parsed.data.is_done);
    if (!updated) {
      return NextResponse.json({ error: "Item checklist tidak ditemukan" }, { status: 404 });
    }
    return NextResponse.json({ ok: true, item: updated });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Silakan masuk terlebih dahulu." }, { status: 401 });
    }
    return NextResponse.json({ error: "Gagal memperbarui checklist." }, { status: 500 });
  }
}

