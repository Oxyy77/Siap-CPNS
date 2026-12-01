import { NextResponse } from "next/server";
import { searchProgramStudi } from "@/lib/queries/formasi";
import {
  checkRateLimit,
  getClientIp,
  rateLimitExceededResponse,
} from "@/lib/ratelimit";

export async function GET(request: Request) {
  try {
    const rl = await checkRateLimit({
      bucket: "prodi:search",
      key: getClientIp(request),
      limit: 60,
      windowMs: 60_000,
    });
    if (!rl.allowed) {
      return rateLimitExceededResponse(rl);
    }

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

