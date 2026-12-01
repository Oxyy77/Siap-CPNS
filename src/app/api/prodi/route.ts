import { NextResponse } from "next/server";
import { searchProgramStudi } from "@/lib/queries/formasi";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const q = searchParams.get("q") ?? "";
    const jenjang = searchParams.get("jenjang") ?? undefined;
    const items = await searchProgramStudi(q, jenjang, 20);
    return NextResponse.json({ items });
  } catch (err) {
    console.error("Prodi search error:", err);
    return NextResponse.json({ error: "Gagal mencari program studi" }, { status: 500 });
  }
}

