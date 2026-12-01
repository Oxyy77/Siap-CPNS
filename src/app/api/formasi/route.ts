import { NextResponse } from "next/server";
import { getCurrentUserWithProfile } from "@/lib/auth";
import { getFormasiDetailById, searchFormasi } from "@/lib/queries/formasi";
import {
  checkRateLimit,
  getClientIp,
  rateLimitExceededResponse,
} from "@/lib/ratelimit";

export async function GET(request: Request) {
  try {
    const rl = await checkRateLimit({
      bucket: "formasi:list",
      key: getClientIp(request),
      limit: 60,
      windowMs: 60_000,
    });
    if (!rl.allowed) {
      return rateLimitExceededResponse(
        rl,
        "Terlalu banyak permintaan pencarian formasi. Tunggu sebentar."
      );
    }

    const { searchParams } = new URL(request.url);
    const ids = searchParams.get("ids");
    if (ids) {
      const list = ids.split(",").filter(Boolean).slice(0, 3);
      const details = (await Promise.all(list.map((id) => getFormasiDetailById(id)))).filter(Boolean);
      return NextResponse.json({ items: details });
    }

    const auth = await getCurrentUserWithProfile();
    const jenjang = searchParams.getAll("jenjang").flatMap((x) => x.split(",")).filter(Boolean);
    const jenis = searchParams.getAll("jenis").flatMap((x) => x.split(",")).filter(Boolean);

    const result = await searchFormasi({
      q: searchParams.get("q") ?? undefined,
      jenjang,
      prodiId: searchParams.get("prodiId") ? Number(searchParams.get("prodiId")) : undefined,
      prodiText: searchParams.get("prodi") ?? undefined,
      instansiId: searchParams.get("instansiId") ? Number(searchParams.get("instansiId")) : undefined,
      sektor: searchParams.get("sektor") ?? undefined,
      jenis,
      gajiMin: searchParams.get("gajiMin") ? Number(searchParams.get("gajiMin")) : undefined,
      usia: searchParams.get("usia") ? Number(searchParams.get("usia")) : undefined,
      provinsi: searchParams.get("provinsi") ?? undefined,
      tanpaSyaratKhusus: searchParams.get("tanpaSyarat") === "1",
      sort: (searchParams.get("sort") as "kuota_desc" | "gaji_desc" | "terbaru" | "jabatan_asc") || "kuota_desc",
      page: searchParams.get("page") ? Number(searchParams.get("page")) : 1,
      limit: searchParams.get("limit") ? Number(searchParams.get("limit")) : 20,
      profileProdiId: auth?.profile?.prodi_id ?? null,
    });

    return NextResponse.json(result);
  } catch (err) {
    console.error("Formasi GET error:", err);
    return NextResponse.json({ error: "Gagal memuat daftar formasi" }, { status: 500 });
  }
}

