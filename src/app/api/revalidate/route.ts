import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";

// Internal post-sync cache revalidation webhook (PRD 8.2 & 8.3)
export async function POST(request: Request) {
  const secret = process.env.REVALIDATE_SECRET;
  const authHeader = request.headers.get("x-revalidate-secret");

  if (!secret || authHeader !== secret) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json().catch(() => ({}))) as { tag?: string };
  const tag = body.tag || "formasi";
  revalidateTag(tag, "max");
  return NextResponse.json({ revalidated: true, tag, at: new Date().toISOString() });
}

