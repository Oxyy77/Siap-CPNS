import { unstable_cache } from "next/cache";
import { query } from "../db";
import type {
  BannerCakupan,
  ChangelogItem,
  FormasiCardItem,
  FormasiDetail,
  InstansiItem,
  SektorSummary,
} from "../types";

export const getBannerCakupan = unstable_cache(
  async (): Promise<BannerCakupan> => {
    const res = await query<{
      jenis_pengadaan: string;
      total_baris_formasi: string;
      total_kuota: string;
      total_instansi: string;
      last_synced_at: string | null;
    }>(`SELECT * FROM v_banner_cakupan WHERE jenis_pengadaan = 'CPNS' LIMIT 1`);

    const row = res.rows[0];
    if (!row) {
      return {
        jenis_pengadaan: "CPNS",
        total_baris_formasi: 0,
        total_kuota: 0,
        total_instansi: 0,
        last_synced_at: null,
      };
    }
    return {
      jenis_pengadaan: row.jenis_pengadaan,
      total_baris_formasi: Number(row.total_baris_formasi),
      total_kuota: Number(row.total_kuota),
      total_instansi: Number(row.total_instansi),
      last_synced_at: row.last_synced_at,
    };
  },
  ["banner-cakupan"],
  { tags: ["formasi"], revalidate: 300 }
);

export const getSektorSummary = unstable_cache(
  async (): Promise<SektorSummary[]> => {
    const res = await query<{
      sektor: string;
      total_formasi: string;
      total_kuota: string;
      instansi_count: string;
    }>(`
      SELECT
        i.sektor_usulan AS sektor,
        count(f.id_bkn) AS total_formasi,
        coalesce(sum(f.kuota), 0) AS total_kuota,
        count(DISTINCT i.id) AS instansi_count
      FROM instansi i
      JOIN formasi f ON f.instansi_id = i.id AND f.is_active = true
      GROUP BY i.sektor_usulan
      ORDER BY total_kuota DESC
    `);
    return res.rows.map((r) => ({
      sektor: r.sektor,
      total_formasi: Number(r.total_formasi),
      total_kuota: Number(r.total_kuota),
      instansi_count: Number(r.instansi_count),
    }));
  },
  ["sektor-summary"],
  { tags: ["formasi"], revalidate: 300 }
);

export const getInstansiList = unstable_cache(
  async (): Promise<InstansiItem[]> => {
    const res = await query<{
      id: number;
      nama: string;
      slug: string;
      sektor_usulan: string;
      is_sektor_verified: boolean;
      sscasn_url: string;
      total_formasi: string;
      total_kuota: string;
    }>(`
      SELECT
        i.id, i.nama, i.slug, i.sektor_usulan, i.is_sektor_verified, i.sscasn_url,
        count(f.id_bkn) AS total_formasi,
        coalesce(sum(f.kuota), 0) AS total_kuota
      FROM instansi i
      LEFT JOIN formasi f ON f.instansi_id = i.id AND f.is_active = true
      GROUP BY i.id
      ORDER BY total_kuota DESC, i.nama ASC
    `);
    return res.rows.map((r) => ({
      id: r.id,
      nama: r.nama,
      slug: r.slug,
      sektor_usulan: r.sektor_usulan,
      is_sektor_verified: r.is_sektor_verified,
      sscasn_url: r.sscasn_url,
      total_formasi: Number(r.total_formasi),
      total_kuota: Number(r.total_kuota),
    }));
  },
  ["instansi-list"],
  { tags: ["formasi"], revalidate: 300 }
);

export interface FormasiSearchFilters {
  q?: string;
  jenjang?: string[];
  prodiId?: number;
  prodiText?: string;
  instansiId?: number;
  sektor?: string;
  jenis?: string[];
  gajiMin?: number;
  usia?: number;
  provinsi?: string;
  tanpaSyaratKhusus?: boolean;
  sort?: "kuota_desc" | "gaji_desc" | "terbaru" | "jabatan_asc";
  page?: number;
  limit?: number;
  profileProdiId?: number | null;
}

export interface FormasiSearchResult {
  items: FormasiCardItem[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export async function searchFormasi(
  filters: FormasiSearchFilters
): Promise<FormasiSearchResult> {
  const page = Math.max(1, filters.page ?? 1);
  const limit = Math.min(48, Math.max(6, filters.limit ?? 20));
  const offset = (page - 1) * limit;

  const conditions: string[] = [];
  const params: unknown[] = [];
  let idx = 1;

  if (filters.q && filters.q.trim()) {
    const pattern = `%${filters.q.trim()}%`;
    conditions.push(`(
      fk.jabatan ILIKE $${idx}
      OR fk.instansi_nama ILIKE $${idx}
      OR coalesce(fk.unit_penempatan, '') ILIKE $${idx}
      OR coalesce(fk.unit_eselon, '') ILIKE $${idx}
      OR fk.sektor ILIKE $${idx}
      OR EXISTS (
        SELECT 1 FROM formasi_prodi fp
        WHERE fp.formasi_id = fk.id_bkn AND fp.nama_prodi ILIKE $${idx}
      )
    )`);
    params.push(pattern);
    idx++;
  }

  if (filters.jenjang && filters.jenjang.length > 0) {
    conditions.push(`fk.jenjang_list && $${idx}::text[]`);
    params.push(filters.jenjang);
    idx++;
  }

  if (filters.prodiId) {
    conditions.push(`EXISTS (
      SELECT 1 FROM formasi_prodi fp
      WHERE fp.formasi_id = fk.id_bkn AND fp.prodi_id = $${idx}
    )`);
    params.push(filters.prodiId);
    idx++;
  } else if (filters.prodiText && filters.prodiText.trim()) {
    conditions.push(`EXISTS (
      SELECT 1 FROM formasi_prodi fp
      WHERE fp.formasi_id = fk.id_bkn AND fp.nama_prodi ILIKE $${idx}
    )`);
    params.push(`%${filters.prodiText.trim()}%`);
    idx++;
  }

  if (filters.instansiId) {
    conditions.push(`fk.instansi_id = $${idx}`);
    params.push(filters.instansiId);
    idx++;
  }

  if (filters.sektor && filters.sektor.trim()) {
    conditions.push(`fk.sektor = $${idx}`);
    params.push(filters.sektor.trim());
    idx++;
  }

  if (filters.jenis && filters.jenis.length > 0) {
    conditions.push(`fk.jenis_formasi = ANY($${idx}::text[])`);
    params.push(filters.jenis);
    idx++;
  }

  if (filters.gajiMin && filters.gajiMin > 0) {
    conditions.push(`coalesce(fk.gaji_max, fk.gaji_min, 0) >= $${idx}`);
    params.push(filters.gajiMin);
    idx++;
  }

  if (filters.usia && filters.usia >= 17 && filters.usia <= 65) {
    conditions.push(
      `(fk.usia_min IS NULL OR fk.usia_min <= $${idx}) AND (fk.usia_max IS NULL OR fk.usia_max >= $${idx})`
    );
    params.push(filters.usia);
    idx++;
  }

  if (filters.provinsi && filters.provinsi.trim()) {
    conditions.push(`fk.provinsi = $${idx}`);
    params.push(filters.provinsi.trim());
    idx++;
  }

  if (filters.tanpaSyaratKhusus) {
    conditions.push(`NOT EXISTS (
      SELECT 1 FROM formasi_syarat fs
      JOIN syarat_master sm ON sm.id = fs.syarat_id
      WHERE fs.formasi_id = fk.id_bkn AND sm.is_universal = false
    )`);
  }

  const whereClause =
    conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

  let orderBy = "fk.kuota DESC, fk.gaji_max DESC NULLS LAST, fk.jabatan ASC";
  if (filters.sort === "gaji_desc") {
    orderBy = "fk.gaji_max DESC NULLS LAST, fk.gaji_min DESC NULLS LAST, fk.kuota DESC";
  } else if (filters.sort === "terbaru") {
    orderBy = "fk.first_seen_at DESC, fk.kuota DESC";
  } else if (filters.sort === "jabatan_asc") {
    orderBy = "fk.jabatan ASC, fk.instansi_nama ASC";
  }

  const countRes = await query<{ cnt: string }>(
    `SELECT count(*) AS cnt FROM v_formasi_katalog fk ${whereClause}`,
    params
  );
  const total = Number(countRes.rows[0]?.cnt ?? 0);

  let prodiMatchExpr = "NULL::boolean AS prodi_match";
  const selectParams = [...params];
  if (filters.profileProdiId) {
    prodiMatchExpr = `EXISTS (
      SELECT 1 FROM formasi_prodi fp_m
      WHERE fp_m.formasi_id = fk.id_bkn AND fp_m.prodi_id = $${idx}
    ) AS prodi_match`;
    selectParams.push(filters.profileProdiId);
    idx++;
  }

  const limitParam = idx++;
  const offsetParam = idx++;
  selectParams.push(limit, offset);

  const listRes = await query<{
    id_bkn: string;
    jenis_pengadaan: string;
    jenis_formasi: string;
    instansi_id: number;
    instansi_nama: string;
    instansi_slug: string;
    sektor: string;
    unit_penempatan: string | null;
    unit_eselon: string | null;
    provinsi: string | null;
    kabupaten_kota: string | null;
    jabatan_kode: string;
    jabatan: string;
    jenjang_list: string[];
    kuota: number;
    gaji_min: string | null;
    gaji_max: string | null;
    usia_min: number | null;
    usia_max: number | null;
    is_disabilitas: boolean | null;
    is_butuh_str: boolean | null;
    first_seen_at: string;
    last_seen_at: string;
    syarat_khusus_count: string;
    prodi_match: boolean | null;
  }>(
    `SELECT
      fk.id_bkn, fk.jenis_pengadaan, fk.jenis_formasi, fk.instansi_id,
      fk.instansi_nama, fk.instansi_slug, fk.sektor, fk.unit_penempatan,
      fk.unit_eselon, fk.provinsi, fk.kabupaten_kota, fk.jabatan_kode,
      fk.jabatan, fk.jenjang_list, fk.kuota, fk.gaji_min, fk.gaji_max,
      fk.usia_min, fk.usia_max, fk.is_disabilitas, fk.is_butuh_str,
      fk.first_seen_at, fk.last_seen_at,
      (
        SELECT count(*) FROM formasi_syarat fs
        JOIN syarat_master sm ON sm.id = fs.syarat_id
        WHERE fs.formasi_id = fk.id_bkn AND sm.is_universal = false
      ) AS syarat_khusus_count,
      ${prodiMatchExpr}
    FROM v_formasi_katalog fk
    ${whereClause}
    ORDER BY ${orderBy}
    LIMIT $${limitParam} OFFSET $${offsetParam}`,
    selectParams
  );

  const items: FormasiCardItem[] = listRes.rows.map((r) => ({
    ...r,
    gaji_min: r.gaji_min !== null ? Number(r.gaji_min) : null,
    gaji_max: r.gaji_max !== null ? Number(r.gaji_max) : null,
    syarat_khusus_count: Number(r.syarat_khusus_count),
    prodi_match: r.prodi_match === null ? undefined : r.prodi_match,
  }));

  return {
    items,
    total,
    page,
    limit,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  };
}

export async function getFormasiDetailById(
  idBkn: string
): Promise<FormasiDetail | null> {
  // Validate UUID format before querying PostgreSQL uuid column
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(idBkn)) {
    return null;
  }

  const res = await query<{
    id_bkn: string;
    nama_event: string;
    jenis_pengadaan: string;
    jenis_formasi: string;
    instansi_id: number;
    instansi_nama: string;
    instansi_slug: string;
    sektor: string;
    sscasn_url: string;
    unit_kerja: string | null;
    unit_penempatan: string | null;
    unit_eselon: string | null;
    hierarki: string[] | null;
    provinsi: string | null;
    kabupaten_kota: string | null;
    jabatan_kode: string;
    jabatan: string;
    jenjang_list: string[];
    kuota: number;
    gaji_min: string | null;
    gaji_max: string | null;
    usia_min: number | null;
    usia_max: number | null;
    jobdesc: string | null;
    is_disabilitas: boolean | null;
    is_butuh_str: boolean | null;
    first_seen_at: string;
    last_seen_at: string;
  }>(
    `SELECT
      f.id_bkn, f.nama_event, f.jenis_pengadaan, f.jenis_formasi,
      f.instansi_id, i.nama AS instansi_nama, i.slug AS instansi_slug,
      i.sektor_usulan AS sektor, i.sscasn_url,
      f.unit_kerja, uk.nama_unit AS unit_penempatan, uk.unit_eselon,
      uk.hierarki, coalesce(uk.provinsi, f.wilayah_terpetakan) AS provinsi,
      uk.kabupaten_kota, f.jabatan_kode, f.jabatan, f.jenjang_list,
      f.kuota, f.gaji_min, f.gaji_max, f.usia_min, f.usia_max,
      f.jobdesc, f.is_disabilitas, f.is_butuh_str,
      f.first_seen_at, f.last_seen_at
    FROM formasi f
    JOIN instansi i ON i.id = f.instansi_id
    LEFT JOIN unit_kerja uk ON uk.id = f.unit_kerja_id
    WHERE f.id_bkn = $1 AND f.is_active = true
    LIMIT 1`,
    [idBkn]
  );

  if (res.rowCount === 0) return null;
  const r = res.rows[0];

  const [prodiRes, syaratRes] = await Promise.all([
    query<{ prodi_id: number; jenjang: string; nama_prodi: string }>(
      `SELECT prodi_id, jenjang, nama_prodi
       FROM formasi_prodi
       WHERE formasi_id = $1
       ORDER BY jenjang ASC, nama_prodi ASC`,
      [idBkn]
    ),
    query<{
      id: number;
      syarat_id: number;
      nama_syarat: string;
      kategori: string;
      is_wajib: boolean;
      is_universal: boolean;
    }>(
      `SELECT fs.id, fs.syarat_id, fs.nama_syarat, fs.kategori, fs.is_wajib, sm.is_universal
       FROM formasi_syarat fs
       JOIN syarat_master sm ON sm.id = fs.syarat_id
       WHERE fs.formasi_id = $1
       ORDER BY sm.is_universal DESC, fs.id ASC`,
      [idBkn]
    ),
  ]);

  const syaratKhususCount = syaratRes.rows.filter((s) => !s.is_universal).length;

  return {
    id_bkn: r.id_bkn,
    nama_event: r.nama_event,
    jenis_pengadaan: r.jenis_pengadaan,
    jenis_formasi: r.jenis_formasi,
    instansi_id: r.instansi_id,
    instansi_nama: r.instansi_nama,
    instansi_slug: r.instansi_slug,
    sektor: r.sektor,
    sscasn_url: r.sscasn_url,
    unit_kerja: r.unit_kerja,
    unit_penempatan: r.unit_penempatan,
    unit_eselon: r.unit_eselon,
    hierarki:
      r.hierarki && r.hierarki.length > 0
        ? r.hierarki
        : r.unit_kerja
          ? r.unit_kerja.split("|").map((x) => x.trim()).filter(Boolean)
          : [r.instansi_nama],
    provinsi: r.provinsi,
    kabupaten_kota: r.kabupaten_kota,
    jabatan_kode: r.jabatan_kode,
    jabatan: r.jabatan,
    jenjang_list: r.jenjang_list,
    kuota: r.kuota,
    gaji_min: r.gaji_min !== null ? Number(r.gaji_min) : null,
    gaji_max: r.gaji_max !== null ? Number(r.gaji_max) : null,
    usia_min: r.usia_min,
    usia_max: r.usia_max,
    jobdesc: r.jobdesc,
    is_disabilitas: r.is_disabilitas,
    is_butuh_str: r.is_butuh_str,
    first_seen_at: r.first_seen_at,
    last_seen_at: r.last_seen_at,
    syarat_khusus_count: syaratKhususCount,
    prodi_list: prodiRes.rows,
    syarat_list: syaratRes.rows,
  };
}

export async function getFormasiByIds(ids: string[]): Promise<FormasiDetail[]> {
  const validIds = ids
    .filter((id) =>
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)
    )
    .slice(0, 3);
  const details = await Promise.all(validIds.map((id) => getFormasiDetailById(id)));
  return details.filter((d): d is FormasiDetail => d !== null);
}

export async function searchProgramStudi(q: string, jenjang?: string, limit = 15) {
  const params: unknown[] = [];
  const conds: string[] = [];
  let idx = 1;

  if (q.trim()) {
    conds.push(`label_bkn ILIKE $${idx++}`);
    params.push(`%${q.trim()}%`);
  }
  if (jenjang && jenjang.trim()) {
    conds.push(`jenjang_kode = $${idx++}`);
    params.push(jenjang.trim());
  }
  const where = conds.length > 0 ? `WHERE ${conds.join(" AND ")}` : "";
  params.push(Math.min(30, limit));

  const res = await query<{
    id: number;
    label_bkn: string;
    jenjang_kode: string;
    nama_prodi: string;
  }>(
    `SELECT id, label_bkn, jenjang_kode, nama_prodi
     FROM program_studi
     ${where}
     ORDER BY label_bkn ASC
     LIMIT $${idx}`,
    params
  );
  return res.rows;
}

export async function getProvinsiOptions(): Promise<string[]> {
  const res = await query<{ provinsi: string }>(
    `SELECT DISTINCT provinsi FROM v_formasi_katalog
     WHERE provinsi IS NOT NULL AND provinsi <> ''
     ORDER BY provinsi ASC`
  );
  return res.rows.map((r) => r.provinsi);
}

export async function getRadarChangelogs(options?: {
  changeType?: string;
  instansiId?: number;
  prodiId?: number;
  page?: number;
  limit?: number;
}) {
  const page = Math.max(1, options?.page ?? 1);
  const limit = Math.min(40, Math.max(10, options?.limit ?? 20));
  const offset = (page - 1) * limit;

  const conds: string[] = [];
  const params: unknown[] = [];
  let idx = 1;

  if (options?.changeType && ["ADDED", "UPDATED", "REMOVED", "REAPPEARED"].includes(options.changeType)) {
    conds.push(`fc.change_type = $${idx++}`);
    params.push(options.changeType);
  }
  if (options?.instansiId) {
    conds.push(`f.instansi_id = $${idx++}`);
    params.push(options.instansiId);
  }
  if (options?.prodiId) {
    conds.push(`EXISTS (
      SELECT 1 FROM formasi_prodi fp WHERE fp.formasi_id = f.id_bkn AND fp.prodi_id = $${idx++}
    )`);
    params.push(options.prodiId);
  }

  const where = conds.length > 0 ? `WHERE ${conds.join(" AND ")}` : "";

  const countRes = await query<{ cnt: string }>(
    `SELECT count(*) AS cnt
     FROM formasi_changelogs fc
     JOIN formasi f ON f.id_bkn = fc.formasi_id
     ${where}`,
    params
  );
  const total = Number(countRes.rows[0]?.cnt ?? 0);

  const listRes = await query<{
    id: number;
    change_type: "ADDED" | "UPDATED" | "REMOVED" | "REAPPEARED";
    kuota_lama: number | null;
    kuota_baru: number | null;
    detected_at: string;
    formasi_id: string;
    jabatan: string;
    instansi_nama: string;
    sektor: string;
    jenis_formasi: string;
    jenjang_list: string[];
    kuota: number;
    gaji_min: string | null;
    gaji_max: string | null;
  }>(
    `SELECT
      fc.id, fc.change_type, fc.kuota_lama, fc.kuota_baru, fc.detected_at,
      fc.formasi_id, f.jabatan, i.nama AS instansi_nama, i.sektor_usulan AS sektor,
      f.jenis_formasi, f.jenjang_list, f.kuota, f.gaji_min, f.gaji_max
    FROM formasi_changelogs fc
    JOIN formasi f ON f.id_bkn = fc.formasi_id
    JOIN instansi i ON i.id = f.instansi_id
    ${where}
    ORDER BY fc.detected_at DESC, f.kuota DESC, fc.id DESC
    LIMIT $${idx++} OFFSET $${idx++}`,
    [...params, limit, offset]
  );

  const items: ChangelogItem[] = listRes.rows.map((r) => ({
    ...r,
    gaji_min: r.gaji_min !== null ? Number(r.gaji_min) : null,
    gaji_max: r.gaji_max !== null ? Number(r.gaji_max) : null,
  }));

  return {
    items,
    total,
    page,
    limit,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  };
}

