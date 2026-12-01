import { NextResponse } from "next/server";
import { getFormasiDetailById } from "@/lib/queries/formasi";
import {
  checkRateLimit,
  getClientIp,
  rateLimitExceededResponse,
} from "@/lib/ratelimit";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const rl = await checkRateLimit({
      bucket: "formasi:detail",
      key: getClientIp(request),
      limit: 90,
      windowMs: 60_000,
    });
    if (!rl.allowed) {
      return rateLimitExceededResponse(rl);
    }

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

