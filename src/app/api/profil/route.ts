import { NextResponse } from "next/server";
import { z } from "zod";
import { clearSessionCookie, requireUser, setSessionCookie } from "@/lib/auth";
import { query, withTransaction } from "@/lib/db";

const profileSchema = z.object({
  name: z.string().trim().min(2, "Nama minimal 2 karakter").max(80),
  jenjang: z
    .enum([
      "SLTA",
      "D1",
      "D2",
      "D3",
      "D4",
      "S1",
      "PROFESI",
      "S2",
      "S3",
      "SPESIALIS",
    ])
    .nullable()
    .optional(),
  prodi_id: z.number().int().positive().nullable().optional(),
  prodi: z.string().trim().max(200).nullable().optional(),
  tahun_lahir: z.number().int().min(1960).max(2015).nullable().optional(),
  tanggal_lahir: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal YYYY-MM-DD")
    .nullable()
    .optional(),
  domisili: z.string().trim().max(120).nullable().optional(),
  status_khusus: z
    .enum([
      "UMUM",
      "PUTRA/PUTRI PAPUA",
      "PENYANDANG DISABILITAS",
      "LULUSAN TERBAIK",
    ])
    .default("UMUM"),
  is_pppk: z.boolean().default(false),
  punya_str: z.boolean().default(false),
  target_skor: z.number().int().min(0).max(550).default(400),
});

export async function PUT(request: Request) {
  try {
    const user = await requireUser();
    const body = await request.json();
    const parsed = profileSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Data profil tidak valid" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const derivedTahun =
      d.tanggal_lahir ? Number(d.tanggal_lahir.slice(0, 4)) : d.tahun_lahir ?? null;

    await withTransaction(async (client) => {
      await client.query(
        `UPDATE users SET name = $1, updated_at = now() WHERE id = $2`,
        [d.name, user.id]
      );

      await client.query(
        `INSERT INTO user_profiles
          (user_id, jenjang, prodi_id, prodi, tahun_lahir, tanggal_lahir, domisili,
           status_khusus, is_pppk, punya_str, target_skor, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6::date, $7, $8, $9, $10, $11, now())
         ON CONFLICT (user_id) DO UPDATE SET
           jenjang = EXCLUDED.jenjang,
           prodi_id = EXCLUDED.prodi_id,
           prodi = EXCLUDED.prodi,
           tahun_lahir = EXCLUDED.tahun_lahir,
           tanggal_lahir = EXCLUDED.tanggal_lahir,
           domisili = EXCLUDED.domisili,
           status_khusus = EXCLUDED.status_khusus,
           is_pppk = EXCLUDED.is_pppk,
           punya_str = EXCLUDED.punya_str,
           target_skor = EXCLUDED.target_skor,
           updated_at = now()`,
        [
          user.id,
          d.jenjang ?? null,
          d.prodi_id ?? null,
          d.prodi ?? null,
          derivedTahun,
          d.tanggal_lahir ?? null,
          d.domisili ?? null,
          d.status_khusus,
          d.is_pppk,
          d.punya_str,
          d.target_skor,
        ]
      );
    });

    await setSessionCookie({ ...user, name: d.name });
    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Silakan masuk terlebih dahulu." }, { status: 401 });
    }
    console.error("Update profile error:", err);
    return NextResponse.json({ error: "Gagal menyimpan profil." }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const user = await requireUser();
    const body = (await request.json().catch(() => ({}))) as { confirmText?: string };
    if (body.confirmText !== "HAPUS AKUN") {
      return NextResponse.json(
        { error: 'Ketik "HAPUS AKUN" untuk mengonfirmasi penghapusan permanen.' },
        { status: 400 }
      );
    }

    // Cascade deletes user_profiles, saved_formasi, user_checklist, exam_sessions, exam_answers
    await query(`DELETE FROM users WHERE id = $1`, [user.id]);
    await clearSessionCookie();
    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Silakan masuk terlebih dahulu." }, { status: 401 });
    }
    console.error("Delete account error:", err);
    return NextResponse.json({ error: "Gagal menghapus akun." }, { status: 500 });
  }
}

