import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import {
  getUserSavedFormasiWithChecklist,
  removeSavedFormasi,
  saveFormasiTarget,
} from "@/lib/queries/targets";

const saveSchema = z.object({
  formasiId: z.string().uuid("ID formasi tidak valid"),
  prioritas: z.enum(["PILIHAN_UTAMA", "CADANGAN", "PANTAU"]).optional(),
});

export async function GET() {
  try {
    const user = await requireUser();
    const items = await getUserSavedFormasiWithChecklist(user.id);
    return NextResponse.json({ items });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Silakan masuk terlebih dahulu." }, { status: 401 });
    }
    return NextResponse.json({ error: "Gagal memuat target formasi." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    const body = await request.json();
    const parsed = saveSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Input tidak valid" },
        { status: 400 }
      );
    }
    const savedId = await saveFormasiTarget(
      user.id,
      parsed.data.formasiId,
      parsed.data.prioritas
    );
    return NextResponse.json({ ok: true, id: savedId }, { status: 201 });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Silakan masuk untuk menyimpan target." }, { status: 401 });
    }
    console.error("Save target error:", err);
    return NextResponse.json({ error: "Gagal menyimpan formasi target." }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const user = await requireUser();
    const { searchParams } = new URL(request.url);
    const formasiId = searchParams.get("formasiId");
    if (!formasiId) {
      return NextResponse.json({ error: "formasiId wajib diisi" }, { status: 400 });
    }
    await removeSavedFormasi(user.id, formasiId);
    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Silakan masuk terlebih dahulu." }, { status: 401 });
    }
    return NextResponse.json({ error: "Gagal menghapus formasi target." }, { status: 500 });
  }
}

