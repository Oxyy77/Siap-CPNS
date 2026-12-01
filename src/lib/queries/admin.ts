import { query } from "../db";
import type { KategoriSoal, PassingGradeConfig, TimelineEvent } from "../types";

export async function getAdminOverview() {
  const [countsRes, syncRes, openReportsRes, soalStatsRes] = await Promise.all([
    query<{
      total_formasi: string;
      total_kuota: string;
      total_instansi: string;
      total_users: string;
      total_sessions: string;
      total_soal: string;
    }>(`
      SELECT
        (SELECT count(*) FROM formasi WHERE is_active = true) AS total_formasi,
        (SELECT coalesce(sum(kuota), 0) FROM formasi WHERE is_active = true) AS total_kuota,
        (SELECT count(*) FROM instansi) AS total_instansi,
        (SELECT count(*) FROM users) AS total_users,
        (SELECT count(*) FROM exam_sessions WHERE finished_at IS NOT NULL) AS total_sessions,
        (SELECT count(*) FROM soal WHERE status_review = 'PUBLISHED') AS total_soal
    `),
    query<{
      id: string;
      started_at: string;
      finished_at: string | null;
      total_rows: number;
      added_count: number;
      updated_count: number;
      removed_count: number;
      reappeared_count: number;
      status: string;
      error_message: string | null;
    }>(`SELECT * FROM sync_logs ORDER BY id DESC LIMIT 10`),
    query<{ cnt: string }>(
      `SELECT count(*) AS cnt FROM content_reports WHERE status = 'OPEN'`
    ),
    query<{ kategori: KategoriSoal; status_review: string; cnt: string }>(
      `SELECT kategori, status_review, count(*) AS cnt
       FROM soal GROUP BY kategori, status_review ORDER BY kategori, status_review`
    ),
  ]);

  const c = countsRes.rows[0];
  return {
    metrics: {
      totalFormasi: Number(c?.total_formasi ?? 0),
      totalKuota: Number(c?.total_kuota ?? 0),
      totalInstansi: Number(c?.total_instansi ?? 0),
      totalUsers: Number(c?.total_users ?? 0),
      totalSessions: Number(c?.total_sessions ?? 0),
      totalSoal: Number(c?.total_soal ?? 0),
      openReports: Number(openReportsRes.rows[0]?.cnt ?? 0),
    },
    syncLogs: syncRes.rows.map((r) => ({ ...r, id: Number(r.id) })),
    soalBreakdown: soalStatsRes.rows.map((r) => ({
      kategori: r.kategori,
      status_review: r.status_review,
      cnt: Number(r.cnt),
    })),
  };
}

export async function getAdminUnitKerjaSample(q?: string, onlyUnmapped = false) {
  const conds: string[] = [];
  const params: unknown[] = [];
  let idx = 1;
  if (q && q.trim()) {
    conds.push(`uk.lokasi_raw ILIKE $${idx++}`);
    params.push(`%${q.trim()}%`);
  }
  if (onlyUnmapped) {
    conds.push(`(uk.provinsi IS NULL OR uk.provinsi = '')`);
  }
  const where = conds.length > 0 ? `WHERE ${conds.join(" AND ")}` : "";
  const res = await query<{
    id: number;
    instansi_nama: string;
    nama_unit: string;
    lokasi_raw: string;
    provinsi: string | null;
    kabupaten_kota: string | null;
    is_wilayah_verified: boolean;
  }>(
    `SELECT uk.id, i.nama AS instansi_nama, uk.nama_unit, uk.lokasi_raw,
            uk.provinsi, uk.kabupaten_kota, uk.is_wilayah_verified
     FROM unit_kerja uk
     JOIN instansi i ON i.id = uk.instansi_id
     ${where}
     ORDER BY uk.is_wilayah_verified ASC, uk.id ASC
     LIMIT 40`,
    params
  );
  return res.rows;
}

export async function getAdminSoalList(kategori?: string) {
  const params: unknown[] = [];
  let where = "";
  if (kategori && ["TWK", "TIU", "TKP"].includes(kategori)) {
    where = "WHERE kategori = $1";
    params.push(kategori);
  }
  const res = await query<{
    id: string;
    kategori: KategoriSoal;
    subtopik: string;
    kesulitan: number;
    pertanyaan: string;
    opsi_json: { kode: string; teks: string }[];
    kunci_atau_bobot_json: Record<string, number>;
    pembahasan: string;
    lisensi: string;
    status_review: "DRAFT" | "PUBLISHED" | "ARCHIVED";
    updated_at: string;
  }>(
    `SELECT id, kategori, subtopik, kesulitan, pertanyaan, opsi_json,
            kunci_atau_bobot_json, pembahasan, lisensi, status_review, updated_at
     FROM soal ${where}
     ORDER BY id DESC LIMIT 100`,
    params
  );
  return res.rows.map((r) => ({ ...r, id: Number(r.id) }));
}

export async function getAdminContentReports() {
  const res = await query<{
    id: string;
    target_type: "FORMASI" | "SOAL";
    formasi_id: string | null;
    soal_id: string | null;
    kategori: string;
    pesan: string;
    status: "OPEN" | "RESOLVED" | "REJECTED";
    catatan_adm: string | null;
    created_at: string;
    reporter_email: string | null;
    formasi_jabatan: string | null;
    soal_preview: string | null;
  }>(
    `SELECT
      cr.id, cr.target_type, cr.formasi_id, cr.soal_id, cr.kategori,
      cr.pesan, cr.status, cr.catatan_adm, cr.created_at,
      u.email AS reporter_email,
      f.jabatan AS formasi_jabatan,
      left(s.pertanyaan, 100) AS soal_preview
    FROM content_reports cr
    LEFT JOIN users u ON u.id = cr.user_id
    LEFT JOIN formasi f ON f.id_bkn = cr.formasi_id
    LEFT JOIN soal s ON s.id = cr.soal_id
    ORDER BY CASE cr.status WHEN 'OPEN' THEN 0 ELSE 1 END, cr.created_at DESC
    LIMIT 60`
  );
  return res.rows.map((r) => ({
    ...r,
    id: Number(r.id),
    soal_id: r.soal_id ? Number(r.soal_id) : null,
  }));
}

export async function getAllPassingGrades(): Promise<PassingGradeConfig[]> {
  const res = await query<PassingGradeConfig>(
    `SELECT id, tahun, jenis_formasi, durasi_menit, jml_twk, jml_tiu, jml_tkp,
            twk_min, tiu_min, tkp_min, total_min, sumber,
            to_char(berlaku_mulai, 'YYYY-MM-DD') AS berlaku_mulai, is_active
     FROM passing_grades
     ORDER BY is_active DESC, tahun DESC, id ASC`
  );
  return res.rows;
}

export async function getAllTimelineEvents(): Promise<TimelineEvent[]> {
  const res = await query<TimelineEvent>(
    `SELECT DISTINCT ON (urutan, tahap)
            id, tahap, deskripsi, mulai_at, selesai_at, is_resmi,
            sumber_nama, sumber_url, verified_at, urutan
     FROM timeline_events
     ORDER BY urutan ASC, tahap ASC, id ASC`
  );
  return res.rows;
}

