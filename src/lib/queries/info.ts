import { unstable_cache } from "next/cache";
import { query } from "../db";
import type { PassingGradeConfig, TimelineEvent } from "../types";

export const getActivePassingGrades = unstable_cache(
  async (): Promise<PassingGradeConfig[]> => {
    const res = await query<PassingGradeConfig>(
      `SELECT id, tahun, jenis_formasi, durasi_menit, jml_twk, jml_tiu, jml_tkp,
              twk_min, tiu_min, tkp_min, total_min, sumber,
              to_char(berlaku_mulai, 'YYYY-MM-DD') AS berlaku_mulai, is_active
       FROM passing_grades
       WHERE is_active = true
       ORDER BY id ASC`
    );
    return res.rows;
  },
  ["active-passing-grades"],
  { tags: ["config"], revalidate: 300 }
);

export const getTimelineEvents = unstable_cache(
  async (): Promise<TimelineEvent[]> => {
    // Deduplicate by tahap+urutan in case initial seed ran more than once (never deletes existing rows)
    const res = await query<TimelineEvent>(
      `SELECT DISTINCT ON (urutan, tahap)
              id, tahap, deskripsi, mulai_at, selesai_at, is_resmi,
              sumber_nama, sumber_url, verified_at, urutan
       FROM timeline_events
       ORDER BY urutan ASC, tahap ASC, id ASC`
    );
    return res.rows;
  },
  ["timeline-events"],
  { tags: ["config"], revalidate: 300 }
);

