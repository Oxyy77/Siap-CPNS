import { query, withTransaction } from "../db";
import type { ChecklistItem, PrioritasTarget, SavedFormasiItem } from "../types";

export async function getUserSavedFormasiIds(userId: string): Promise<string[]> {
  const res = await query<{ formasi_id: string }>(
    `SELECT formasi_id FROM saved_formasi WHERE user_id = $1`,
    [userId]
  );
  return res.rows.map((r) => r.formasi_id);
}

export async function getUserSavedFormasiWithChecklist(
  userId: string
): Promise<SavedFormasiItem[]> {
  const savedRes = await query<{
    id: number;
    formasi_id: string;
    prioritas: PrioritasTarget;
    catatan: string | null;
    created_at: string;
    jabatan: string;
    instansi_nama: string;
    sektor: string;
    jenis_formasi: string;
    jenjang_list: string[];
    kuota: number;
    gaji_min: string | null;
    gaji_max: string | null;
    usia_max: number | null;
    unit_penempatan: string | null;
    provinsi: string | null;
    sscasn_url: string;
  }>(
    `SELECT
      sf.id, sf.formasi_id, sf.prioritas, sf.catatan, sf.created_at,
      f.jabatan, i.nama AS instansi_nama, i.sektor_usulan AS sektor,
      f.jenis_formasi, f.jenjang_list, f.kuota, f.gaji_min, f.gaji_max,
      f.usia_max, uk.nama_unit AS unit_penempatan,
      coalesce(uk.provinsi, f.wilayah_terpetakan) AS provinsi,
      i.sscasn_url
    FROM saved_formasi sf
    JOIN formasi f ON f.id_bkn = sf.formasi_id
    JOIN instansi i ON i.id = f.instansi_id
    LEFT JOIN unit_kerja uk ON uk.id = f.unit_kerja_id
    WHERE sf.user_id = $1
    ORDER BY
      CASE sf.prioritas
        WHEN 'PILIHAN_UTAMA' THEN 1
        WHEN 'CADANGAN' THEN 2
        ELSE 3
      END,
      sf.created_at DESC`,
    [userId]
  );

  if (savedRes.rowCount === 0) return [];

  const savedIds = savedRes.rows.map((r) => Number(r.id));
  const checkRes = await query<{
    id: string | number;
    saved_formasi_id: string | number;
    syarat_id: number | null;
    nama_dokumen: string;
    kategori: string;
    is_wajib: boolean;
    is_done: boolean;
    is_universal: boolean | null;
    catatan: string | null;
  }>(
    `SELECT
      uc.id, uc.saved_formasi_id, uc.syarat_id, uc.nama_dokumen,
      uc.kategori, uc.is_wajib, uc.is_done,
      coalesce(sm.is_universal, false) AS is_universal, uc.catatan
    FROM user_checklist uc
    LEFT JOIN syarat_master sm ON sm.id = uc.syarat_id
    WHERE uc.saved_formasi_id = ANY($1::bigint[])
    ORDER BY coalesce(sm.is_universal, false) DESC, uc.id ASC`,
    [savedIds]
  );

  const bySavedId = new Map<number, ChecklistItem[]>();
  for (const row of checkRes.rows) {
    const savedId = Number(row.saved_formasi_id);
    const arr = bySavedId.get(savedId) ?? [];
    arr.push({
      id: Number(row.id),
      saved_formasi_id: savedId,
      syarat_id: row.syarat_id,
      nama_dokumen: row.nama_dokumen,
      kategori: row.kategori,
      is_wajib: row.is_wajib,
      is_done: row.is_done,
      is_universal: Boolean(row.is_universal),
      catatan: row.catatan,
    });
    bySavedId.set(savedId, arr);
  }

  return savedRes.rows.map((r) => ({
    id: Number(r.id),
    formasi_id: r.formasi_id,
    prioritas: r.prioritas,
    catatan: r.catatan,
    created_at: r.created_at,
    jabatan: r.jabatan,
    instansi_nama: r.instansi_nama,
    sektor: r.sektor,
    jenis_formasi: r.jenis_formasi,
    jenjang_list: r.jenjang_list,
    kuota: r.kuota,
    gaji_min: r.gaji_min !== null ? Number(r.gaji_min) : null,
    gaji_max: r.gaji_max !== null ? Number(r.gaji_max) : null,
    usia_max: r.usia_max,
    unit_penempatan: r.unit_penempatan,
    provinsi: r.provinsi,
    sscasn_url: r.sscasn_url,
    checklist: bySavedId.get(Number(r.id)) ?? [],
  }));
}

export async function saveFormasiTarget(
  userId: string,
  formasiId: string,
  prioritas?: PrioritasTarget
) {
  return withTransaction(async (client) => {
    const countRes = await client.query<{ cnt: string }>(
      `SELECT count(*) AS cnt FROM saved_formasi WHERE user_id = $1`,
      [userId]
    );
    const defaultPrio: PrioritasTarget =
      prioritas ?? (Number(countRes.rows[0].cnt) === 0 ? "PILIHAN_UTAMA" : "CADANGAN");

    // DB trigger trg_auto_create_user_checklist automatically populates user_checklist
    const res = await client.query<{ id: number }>(
      `INSERT INTO saved_formasi (user_id, formasi_id, prioritas)
       VALUES ($1, $2, $3)
       ON CONFLICT (user_id, formasi_id) DO UPDATE SET updated_at = now()
       RETURNING id`,
      [userId, formasiId, defaultPrio]
    );
    return Number(res.rows[0].id);
  });
}

export async function removeSavedFormasi(userId: string, formasiId: string) {
  await query(
    `DELETE FROM saved_formasi WHERE user_id = $1 AND formasi_id = $2`,
    [userId, formasiId]
  );
}

export async function updateSavedFormasiMeta(
  userId: string,
  savedId: number,
  data: { prioritas?: PrioritasTarget; catatan?: string }
) {
  const fields: string[] = [];
  const params: unknown[] = [];
  let idx = 1;

  if (data.prioritas) {
    fields.push(`prioritas = $${idx++}`);
    params.push(data.prioritas);
  }
  if (data.catatan !== undefined) {
    fields.push(`catatan = $${idx++}`);
    params.push(data.catatan);
  }
  if (fields.length === 0) return;

  fields.push("updated_at = now()");
  params.push(savedId, userId);

  await query(
    `UPDATE saved_formasi SET ${fields.join(", ")}
     WHERE id = $${idx++} AND user_id = $${idx++}`,
    params
  );
}

export async function toggleChecklistItem(
  userId: string,
  checklistId: number,
  isDone: boolean
) {
  const res = await query<{ id: number; is_done: boolean }>(
    `UPDATE user_checklist uc
     SET is_done = $1, updated_at = now()
     FROM saved_formasi sf
     WHERE uc.saved_formasi_id = sf.id
       AND uc.id = $2
       AND sf.user_id = $3
     RETURNING uc.id, uc.is_done`,
    [isDone, checklistId, userId]
  );
  return res.rows[0] ?? null;
}

