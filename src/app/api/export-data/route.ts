import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { checkRateLimit, rateLimitExceededResponse } from "@/lib/ratelimit";

// UU PDP personal data export (PRD 7.2 AUTH-2 & 8.2)
export async function GET() {
  try {
    const user = await requireUser();
    const rl = await checkRateLimit({
      bucket: "export:data",
      key: user.id,
      limit: 5,
      windowMs: 10 * 60_000,
    });
    if (!rl.allowed) {
      return rateLimitExceededResponse(
        rl,
        "Batas ekspor data pribadi tercapai. Coba lagi dalam beberapa menit."
      );
    }
    const [account, profile, targets, checklists, exams] = await Promise.all([
      query(
        `SELECT id, email, name, role, created_at, updated_at FROM users WHERE id = $1`,
        [user.id]
      ),
      query(`SELECT * FROM user_profiles WHERE user_id = $1`, [user.id]),
      query(
        `SELECT sf.id, sf.formasi_id, f.jabatan, i.nama AS instansi, sf.prioritas, sf.catatan, sf.created_at
         FROM saved_formasi sf
         JOIN formasi f ON f.id_bkn = sf.formasi_id
         JOIN instansi i ON i.id = f.instansi_id
         WHERE sf.user_id = $1`,
        [user.id]
      ),
      query(
        `SELECT uc.saved_formasi_id, uc.nama_dokumen, uc.kategori, uc.is_wajib, uc.is_done, uc.updated_at
         FROM user_checklist uc
         JOIN saved_formasi sf ON sf.id = uc.saved_formasi_id
         WHERE sf.user_id = $1`,
        [user.id]
      ),
      query(
        `SELECT id, mode, filter_kategori, filter_subtopik, started_at, finished_at,
                skor_twk, skor_tiu, skor_tkp, skor_total, status_lulus
         FROM exam_sessions WHERE user_id = $1 ORDER BY started_at DESC`,
        [user.id]
      ),
    ]);

    const payload = {
      exported_at: new Date().toISOString(),
      platform: "Siap CPNS",
      notice: "Ekspor data pribadi sesuai ketentuan UU Pelindungan Data Pribadi (UU PDP).",
      account: account.rows[0] ?? null,
      profile: profile.rows[0] ?? null,
      saved_formasi: targets.rows,
      checklist_berkas: checklists.rows,
      riwayat_simulasi: exams.rows,
    };

    return new NextResponse(JSON.stringify(payload, null, 2), {
      status: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="siap-cpns-data-${user.id.slice(0, 8)}.json"`,
      },
    });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Silakan masuk terlebih dahulu." }, { status: 401 });
    }
    return NextResponse.json({ error: "Gagal mengekspor data." }, { status: 500 });
  }
}

