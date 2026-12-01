import { NextResponse } from "next/server";
import { getFormasiDetailById } from "@/lib/queries/formasi";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const detail = await getFormasiDetailById(id);
    if (!detail) {
      return NextResponse.json({ error: "Formasi tidak ditemukan" }, { status: 404 });
    }
    return NextResponse.json({ item: detail });
  } catch (err) {
    console.error("Formasi detail error:", err);
    return NextResponse.json({ error: "Gagal memuat detail formasi" }, { status: 500 });
  }
}

