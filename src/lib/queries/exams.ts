import type { PoolClient } from "pg";
import { query, withTransaction } from "../db";
import type {
  ExamAnswerReview,
  ExamMode,
  ExamQuestionClient,
  ExamSessionSummary,
  KategoriSoal,
  SoalOption,
  SubtopikAnalytics,
} from "../types";

export interface CreateExamSessionInput {
  userId: string | null;
  mode: ExamMode;
  kategori?: KategoriSoal | null;
  subtopik?: string | null;
  jumlahSoal?: number;
  withTimer?: boolean;
  passingGradeId?: number | null;
}

export async function getAvailableSubtopics() {
  const res = await query<{
    kategori: KategoriSoal;
    subtopik: string;
    total: string;
  }>(
    `SELECT kategori, subtopik, count(*) AS total
     FROM soal
     WHERE status_review = 'PUBLISHED'
     GROUP BY kategori, subtopik
     ORDER BY kategori ASC, subtopik ASC`
  );
  return res.rows.map((r) => ({
    kategori: r.kategori,
    subtopik: r.subtopik,
    total: Number(r.total),
  }));
}

export async function getWrongQuestionCount(userId: string): Promise<number> {
  const res = await query<{ cnt: string }>(
    `SELECT count(DISTINCT ea.soal_id) AS cnt
     FROM exam_answers ea
     JOIN exam_sessions es ON es.id = ea.session_id
     WHERE es.user_id = $1
       AND es.finished_at IS NOT NULL
       AND coalesce(ea.skor_didapat, 0) < 5`,
    [userId]
  );
  return Number(res.rows[0]?.cnt ?? 0);
}

/**
 * Selects published questions with per-user anti-repeat rotation:
 * unseen questions come first (randomized), then oldest-seen questions.
 */
async function pickRotatedSoalIds(
  client: PoolClient,
  opts: {
    userId: string | null;
    kategori?: KategoriSoal | null;
    subtopik?: string | null;
    limit: number;
  }
): Promise<number[]> {
  const conds = [`s.status_review = 'PUBLISHED'`];
  const params: unknown[] = [];
  let idx = 1;

  if (opts.userId) {
    params.push(opts.userId);
    idx++;
  }
  if (opts.kategori) {
    conds.push(`s.kategori = $${idx++}`);
    params.push(opts.kategori);
  }
  if (opts.subtopik) {
    conds.push(`s.subtopik = $${idx++}`);
    params.push(opts.subtopik);
  }
  params.push(opts.limit);

  const sql = opts.userId
    ? `SELECT s.id
       FROM soal s
       LEFT JOIN (
         SELECT ea.soal_id, count(*) AS seen_count, max(ea.updated_at) AS last_seen
         FROM exam_answers ea
         JOIN exam_sessions es ON es.id = ea.session_id
         WHERE es.user_id = $1
         GROUP BY ea.soal_id
       ) hist ON hist.soal_id = s.id
       WHERE ${conds.join(" AND ")}
       ORDER BY coalesce(hist.seen_count, 0) ASC, hist.last_seen ASC NULLS FIRST, random()
       LIMIT $${idx}`
    : `SELECT s.id
       FROM soal s
       WHERE ${conds.join(" AND ")}
       ORDER BY random()
       LIMIT $${idx}`;

  const res = await client.query<{ id: string }>(sql, params);
  return res.rows.map((r) => Number(r.id));
}

/**
 * Creates an exam session in a single transaction, pulling questions from `soal`.
 * Answer keys are NEVER returned to the client.
 */
export async function createExamSession(
  input: CreateExamSessionInput
): Promise<{ sessionId: string; totalSoal: number }> {
  return withTransaction(async (client) => {
    let soalIds: number[] = [];
    let batasWaktuDetik: number | null = null;
    let passingGradeId: number | null = input.passingGradeId ?? null;

    if (!passingGradeId && (input.mode === "CAT_PENUH" || input.mode === "MINI")) {
      const pgRes = await client.query<{ id: number }>(
        `SELECT id FROM passing_grades WHERE is_active = true AND jenis_formasi = 'UMUM' ORDER BY id ASC LIMIT 1`
      );
      passingGradeId = pgRes.rows[0]?.id ?? null;
    }

    if (input.mode === "MINI") {
      // 15 questions (5 TWK, 5 TIU, 5 TKP), 15 minutes
      batasWaktuDetik = 15 * 60;
      const twk = await pickRotatedSoalIds(client, { userId: input.userId, kategori: "TWK", limit: 5 });
      const tiu = await pickRotatedSoalIds(client, { userId: input.userId, kategori: "TIU", limit: 5 });
      const tkp = await pickRotatedSoalIds(client, { userId: input.userId, kategori: "TKP", limit: 5 });
      soalIds = [...twk, ...tiu, ...tkp];
    } else if (input.mode === "KUIS_HARIAN") {
      // 5 questions in 5 minutes (balanced mix)
      batasWaktuDetik = 5 * 60;
      const twk = await pickRotatedSoalIds(client, { userId: input.userId, kategori: "TWK", limit: 2 });
      const tiu = await pickRotatedSoalIds(client, { userId: input.userId, kategori: "TIU", limit: 2 });
      const tkp = await pickRotatedSoalIds(client, { userId: input.userId, kategori: "TKP", limit: 1 });
      soalIds = [...twk, ...tiu, ...tkp];
    } else if (input.mode === "DRILL_SALAH" && input.userId) {
      const wrongRes = await client.query<{ soal_id: string }>(
        `SELECT soal_id FROM (
           SELECT DISTINCT ea.soal_id
           FROM exam_answers ea
           JOIN exam_sessions es ON es.id = ea.session_id
           JOIN soal s ON s.id = ea.soal_id AND s.status_review = 'PUBLISHED'
           WHERE es.user_id = $1 AND es.finished_at IS NOT NULL AND coalesce(ea.skor_didapat, 0) < 5
         ) w
         ORDER BY random()
         LIMIT 15`,
        [input.userId]
      );
      soalIds = wrongRes.rows.map((r) => Number(r.soal_id));
      if (soalIds.length === 0) {
        throw new Error("NO_WRONG_QUESTIONS");
      }
      batasWaktuDetik = input.withTimer ? soalIds.length * 60 : null;
    } else if (input.mode === "CAT_PENUH") {
      // Follows passing_grades composition (default 30/35/45, capped gracefully to available bank soal)
      const pgCfg = passingGradeId
        ? (
            await client.query<{
              durasi_menit: number;
              jml_twk: number;
              jml_tiu: number;
              jml_tkp: number;
            }>(
              `SELECT durasi_menit, jml_twk, jml_tiu, jml_tkp FROM passing_grades WHERE id = $1`,
              [passingGradeId]
            )
          ).rows[0]
        : null;

      const wantTwk = pgCfg?.jml_twk ?? 30;
      const wantTiu = pgCfg?.jml_tiu ?? 35;
      const wantTkp = pgCfg?.jml_tkp ?? 45;

      const twk = await pickRotatedSoalIds(client, { userId: input.userId, kategori: "TWK", limit: wantTwk });
      const tiu = await pickRotatedSoalIds(client, { userId: input.userId, kategori: "TIU", limit: wantTiu });
      const tkp = await pickRotatedSoalIds(client, { userId: input.userId, kategori: "TKP", limit: wantTkp });
      soalIds = [...twk, ...tiu, ...tkp];
      // Scale duration proportionally if question bank has fewer than 110 questions so pacing stays realistic
      const targetTotal = wantTwk + wantTiu + wantTkp;
      const baseMinutes = pgCfg?.durasi_menit ?? 100;
      const scaledMinutes = Math.max(
        10,
        Math.round((soalIds.length / targetTotal) * baseMinutes)
      );
      batasWaktuDetik = scaledMinutes * 60;
    } else {
      // LATIHAN mode (by kategori/subtopik, optional timer)
      const count = Math.min(30, Math.max(5, input.jumlahSoal ?? 10));
      soalIds = await pickRotatedSoalIds(client, {
        userId: input.userId,
        kategori: input.kategori ?? null,
        subtopik: input.subtopik ?? null,
        limit: count,
      });
      batasWaktuDetik = input.withTimer ? soalIds.length * 60 : null;
    }

    if (soalIds.length === 0) {
      throw new Error("NO_QUESTIONS_AVAILABLE");
    }

    const sessionRes = await client.query<{ id: string }>(
      `INSERT INTO exam_sessions
        (user_id, mode, passing_grade_id, filter_kategori, filter_subtopik, batas_waktu_detik)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id`,
      [
        input.userId,
        input.mode,
        passingGradeId,
        input.kategori ?? null,
        input.subtopik ?? null,
        batasWaktuDetik,
      ]
    );
    const sessionId = sessionRes.rows[0].id;

    for (let i = 0; i < soalIds.length; i++) {
      await client.query(
        `INSERT INTO exam_answers (session_id, soal_id, urutan)
         VALUES ($1, $2, $3)`,
        [sessionId, soalIds[i], i + 1]
      );
    }

    return { sessionId, totalSoal: soalIds.length };
  });
}

export async function getExamSessionForRunner(
  sessionId: string,
  userId: string | null
): Promise<{
  session: ExamSessionSummary;
  questions: ExamQuestionClient[];
} | null> {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(sessionId)) {
    return null;
  }

  const sessRes = await query<{
    id: string;
    user_id: string | null;
    mode: ExamMode;
    filter_kategori: KategoriSoal | null;
    filter_subtopik: string | null;
    batas_waktu_detik: number | null;
    started_at: string;
    finished_at: string | null;
    skor_twk: number;
    skor_tiu: number;
    skor_tkp: number;
    skor_total: number;
    status_lulus: boolean | null;
  }>(`SELECT * FROM exam_sessions WHERE id = $1 LIMIT 1`, [sessionId]);

  if (sessRes.rowCount === 0) return null;
  const s = sessRes.rows[0];

  // Protect owned sessions; allow guest sessions (user_id IS NULL)
  if (s.user_id && s.user_id !== userId) {
    return null;
  }

  // Uses v_soal_ujian so kunci_atau_bobot_json and pembahasan are never exposed during exam
  const qRes = await query<{
    answer_id: string;
    soal_id: string;
    urutan: number;
    kategori: KategoriSoal;
    subtopik: string;
    kesulitan: number;
    pertanyaan: string;
    opsi_json: SoalOption[];
    jawaban_user: "A" | "B" | "C" | "D" | "E" | null;
    is_ragu: boolean;
    durasi_detik: number;
  }>(
    `SELECT
      ea.id AS answer_id, ea.soal_id, ea.urutan,
      v.kategori, v.subtopik, v.kesulitan, v.pertanyaan, v.opsi_json,
      ea.jawaban_user, ea.is_ragu, ea.durasi_detik
    FROM exam_answers ea
    JOIN v_soal_ujian v ON v.id = ea.soal_id
    WHERE ea.session_id = $1
    ORDER BY ea.urutan ASC`,
    [sessionId]
  );

  return {
    session: {
      id: s.id,
      mode: s.mode,
      filter_kategori: s.filter_kategori,
      filter_subtopik: s.filter_subtopik,
      batas_waktu_detik: s.batas_waktu_detik,
      started_at: s.started_at,
      finished_at: s.finished_at,
      skor_twk: s.skor_twk,
      skor_tiu: s.skor_tiu,
      skor_tkp: s.skor_tkp,
      skor_total: s.skor_total,
      status_lulus: s.status_lulus,
      total_soal: qRes.rowCount ?? 0,
    },
    questions: qRes.rows.map((r) => ({
      answer_id: Number(r.answer_id),
      soal_id: Number(r.soal_id),
      urutan: r.urutan,
      kategori: r.kategori,
      subtopik: r.subtopik,
      kesulitan: r.kesulitan,
      pertanyaan: r.pertanyaan,
      opsi: r.opsi_json,
      jawaban_user: r.jawaban_user,
      is_ragu: r.is_ragu,
      durasi_detik: r.durasi_detik,
    })),
  };
}

export async function saveExamAnswerProgress(
  sessionId: string,
  userId: string | null,
  updates: {
    soalId: number;
    jawabanUser?: "A" | "B" | "C" | "D" | "E" | null;
    isRagu?: boolean;
    durasiDetik?: number;
  }[]
) {
  return withTransaction(async (client) => {
    const sess = await client.query<{ user_id: string | null; finished_at: string | null }>(
      `SELECT user_id, finished_at FROM exam_sessions WHERE id = $1 LIMIT 1`,
      [sessionId]
    );
    if (sess.rowCount === 0) throw new Error("SESSION_NOT_FOUND");
    if (sess.rows[0].user_id && sess.rows[0].user_id !== userId) {
      throw new Error("FORBIDDEN");
    }
    if (sess.rows[0].finished_at) {
      throw new Error("SESSION_ALREADY_FINISHED");
    }

    for (const u of updates) {
      await client.query(
        `UPDATE exam_answers
         SET jawaban_user = COALESCE($1, jawaban_user),
             is_ragu = COALESCE($2, is_ragu),
             durasi_detik = GREATEST(durasi_detik, COALESCE($3, durasi_detik)),
             updated_at = now()
         WHERE session_id = $4 AND soal_id = $5`,
        [
          u.jawabanUser === undefined ? null : u.jawabanUser,
          u.isRagu === undefined ? null : u.isRagu,
          u.durasiDetik === undefined ? null : u.durasiDetik,
          sessionId,
          u.soalId,
        ]
      );
    }
  });
}

/**
 * Checks a single answer in LATIHAN mode to provide instant explanation after answering (LAT-2).
 */
export async function checkPracticeAnswer(
  sessionId: string,
  userId: string | null,
  soalId: number,
  jawabanUser: "A" | "B" | "C" | "D" | "E",
  durasiDetik: number
) {
  const sess = await query<{ user_id: string | null; mode: ExamMode }>(
    `SELECT user_id, mode FROM exam_sessions WHERE id = $1 LIMIT 1`,
    [sessionId]
  );
  if (sess.rowCount === 0) throw new Error("SESSION_NOT_FOUND");
  if (sess.rows[0].user_id && sess.rows[0].user_id !== userId) throw new Error("FORBIDDEN");
  if (!["LATIHAN", "KUIS_HARIAN", "DRILL_SALAH"].includes(sess.rows[0].mode)) {
    throw new Error("INSTANT_CHECK_NOT_ALLOWED");
  }

  const soalRes = await query<{
    kunci_atau_bobot_json: Record<string, number>;
    pembahasan: string;
    kategori: KategoriSoal;
  }>(
    `SELECT kunci_atau_bobot_json, pembahasan, kategori FROM soal WHERE id = $1 LIMIT 1`,
    [soalId]
  );
  if (soalRes.rowCount === 0) throw new Error("SOAL_NOT_FOUND");

  const weights = soalRes.rows[0].kunci_atau_bobot_json;
  const skor = Number(weights[jawabanUser] ?? 0);

  await query(
    `UPDATE exam_answers
     SET jawaban_user = $1, durasi_detik = GREATEST(durasi_detik, $2), skor_didapat = $3, updated_at = now()
     WHERE session_id = $4 AND soal_id = $5`,
    [jawabanUser, Math.max(0, Math.floor(durasiDetik)), skor, sessionId, soalId]
  );

  return {
    skor_didapat: skor,
    kunci_atau_bobot: weights,
    pembahasan: soalRes.rows[0].pembahasan,
  };
}

/**
 * Grades the entire exam session strictly on the server inside a transaction (PRD 8.4),
 * calculates scaled passing grade status, and updates daily study streak for logged-in users.
 */
export async function finishExamSession(
  sessionId: string,
  userId: string | null,
  finalAnswers?: {
    soalId: number;
    jawabanUser: "A" | "B" | "C" | "D" | "E" | null;
    isRagu: boolean;
    durasiDetik: number;
  }[]
) {
  return withTransaction(async (client) => {
    const sessRes = await client.query<{
      id: string;
      user_id: string | null;
      mode: ExamMode;
      passing_grade_id: number | null;
      finished_at: string | null;
    }>(`SELECT id, user_id, mode, passing_grade_id, finished_at FROM exam_sessions WHERE id = $1 FOR UPDATE`, [
      sessionId,
    ]);

    if (sessRes.rowCount === 0) throw new Error("SESSION_NOT_FOUND");
    const sess = sessRes.rows[0];
    if (sess.user_id && sess.user_id !== userId) throw new Error("FORBIDDEN");

    if (sess.finished_at) {
      return { sessionId, alreadyFinished: true };
    }

    if (finalAnswers && finalAnswers.length > 0) {
      for (const a of finalAnswers) {
        await client.query(
          `UPDATE exam_answers
           SET jawaban_user = $1, is_ragu = $2, durasi_detik = GREATEST(durasi_detik, $3), updated_at = now()
           WHERE session_id = $4 AND soal_id = $5`,
          [a.jawabanUser, a.isRagu, Math.max(0, Math.floor(a.durasiDetik)), sessionId, a.soalId]
        );
      }
    }

    const ansRes = await client.query<{
      id: string;
      soal_id: string;
      jawaban_user: string | null;
      kategori: KategoriSoal;
      kunci_atau_bobot_json: Record<string, number>;
    }>(
      `SELECT ea.id, ea.soal_id, ea.jawaban_user, s.kategori, s.kunci_atau_bobot_json
       FROM exam_answers ea
       JOIN soal s ON s.id = ea.soal_id
       WHERE ea.session_id = $1`,
      [sessionId]
    );

    let skorTwk = 0;
    let skorTiu = 0;
    let skorTkp = 0;
    let countTwk = 0;
    let countTiu = 0;
    let countTkp = 0;

    for (const row of ansRes.rows) {
      const weights = row.kunci_atau_bobot_json || {};
      const earned = row.jawaban_user ? Number(weights[row.jawaban_user] ?? 0) : 0;

      await client.query(
        `UPDATE exam_answers SET skor_didapat = $1, updated_at = now() WHERE id = $2`,
        [earned, row.id]
      );

      if (row.kategori === "TWK") {
        skorTwk += earned;
        countTwk++;
      } else if (row.kategori === "TIU") {
        skorTiu += earned;
        countTiu++;
      } else {
        skorTkp += earned;
        countTkp++;
      }
    }

    // Evaluate passing grade proportionally based on actual question count in session
    let statusLulus: boolean | null = null;
    if (countTwk > 0 && countTiu > 0 && countTkp > 0) {
      const pgRes = sess.passing_grade_id
        ? await client.query<{
            jml_twk: number;
            jml_tiu: number;
            jml_tkp: number;
            twk_min: number;
            tiu_min: number;
            tkp_min: number;
            total_min: number | null;
          }>(
            `SELECT jml_twk, jml_tiu, jml_tkp, twk_min, tiu_min, tkp_min, total_min
             FROM passing_grades WHERE id = $1`,
            [sess.passing_grade_id]
          )
        : await client.query<{
            jml_twk: number;
            jml_tiu: number;
            jml_tkp: number;
            twk_min: number;
            tiu_min: number;
            tkp_min: number;
            total_min: number | null;
          }>(
            `SELECT jml_twk, jml_tiu, jml_tkp, twk_min, tiu_min, tkp_min, total_min
             FROM passing_grades WHERE is_active = true AND jenis_formasi = 'UMUM' LIMIT 1`
          );

      const pg = pgRes.rows[0];
      if (pg) {
        const minTwk = Math.round((pg.twk_min / pg.jml_twk) * countTwk);
        const minTiu = Math.round((pg.tiu_min / pg.jml_tiu) * countTiu);
        const minTkp = Math.round((pg.tkp_min / pg.jml_tkp) * countTkp);
        const total = skorTwk + skorTiu + skorTkp;
        if (pg.total_min) {
          const scaledTotalMin = Math.round(
            (pg.total_min / (pg.jml_twk + pg.jml_tiu + pg.jml_tkp)) *
              (countTwk + countTiu + countTkp)
          );
          statusLulus = skorTiu >= minTiu && total >= scaledTotalMin;
        } else {
          statusLulus = skorTwk >= minTwk && skorTiu >= minTiu && skorTkp >= minTkp;
        }
      }
    }

    await client.query(
      `UPDATE exam_sessions
       SET finished_at = now(),
           skor_twk = $1,
           skor_tiu = $2,
           skor_tkp = $3,
           status_lulus = $4
       WHERE id = $5`,
      [skorTwk, skorTiu, skorTkp, statusLulus, sessionId]
    );

    // Update daily streak for logged-in user
    if (sess.user_id) {
      await client.query(
        `INSERT INTO user_profiles (user_id, current_streak, longest_streak, last_active_date)
         VALUES ($1, 1, 1, current_date)
         ON CONFLICT (user_id) DO UPDATE SET
           current_streak = CASE
             WHEN user_profiles.last_active_date = current_date THEN GREATEST(1, user_profiles.current_streak)
             WHEN user_profiles.last_active_date = current_date - 1 THEN user_profiles.current_streak + 1
             ELSE 1
           END,
           longest_streak = GREATEST(
             user_profiles.longest_streak,
             CASE
               WHEN user_profiles.last_active_date = current_date THEN GREATEST(1, user_profiles.current_streak)
               WHEN user_profiles.last_active_date = current_date - 1 THEN user_profiles.current_streak + 1
               ELSE 1
             END
           ),
           last_active_date = current_date,
           updated_at = now()`,
        [sess.user_id]
      );
    }

    return { sessionId, alreadyFinished: false };
  });
}

export async function getExamSessionResult(
  sessionId: string,
  userId: string | null
): Promise<{
  session: ExamSessionSummary;
  counts: { twk: number; tiu: number; tkp: number };
  thresholds: { twk: number; tiu: number; tkp: number; sumber: string };
  avgSecondsPerQuestion: number;
  subtopicBreakdown: {
    kategori: KategoriSoal;
    subtopik: string;
    total: number;
    maxScoreCount: number;
    avgScore: number;
    avgSeconds: number;
  }[];
  answers: ExamAnswerReview[];
} | null> {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(sessionId)) {
    return null;
  }

  const sessRes = await query<{
    id: string;
    user_id: string | null;
    mode: ExamMode;
    passing_grade_id: number | null;
    filter_kategori: KategoriSoal | null;
    filter_subtopik: string | null;
    batas_waktu_detik: number | null;
    started_at: string;
    finished_at: string | null;
    skor_twk: number;
    skor_tiu: number;
    skor_tkp: number;
    skor_total: number;
    status_lulus: boolean | null;
  }>(`SELECT * FROM exam_sessions WHERE id = $1 LIMIT 1`, [sessionId]);

  if (sessRes.rowCount === 0) return null;
  const s = sessRes.rows[0];
  if (s.user_id && s.user_id !== userId) return null;
  if (!s.finished_at) return null;

  const ansRes = await query<{
    soal_id: string;
    urutan: number;
    kategori: KategoriSoal;
    subtopik: string;
    pertanyaan: string;
    opsi_json: SoalOption[];
    jawaban_user: "A" | "B" | "C" | "D" | "E" | null;
    kunci_atau_bobot_json: Record<string, number>;
    skor_didapat: number | null;
    durasi_detik: number;
    pembahasan: string;
  }>(
    `SELECT
      ea.soal_id, ea.urutan, s.kategori, s.subtopik, s.pertanyaan, s.opsi_json,
      ea.jawaban_user, s.kunci_atau_bobot_json, ea.skor_didapat, ea.durasi_detik, s.pembahasan
    FROM exam_answers ea
    JOIN soal s ON s.id = ea.soal_id
    WHERE ea.session_id = $1
    ORDER BY ea.urutan ASC`,
    [sessionId]
  );

  const answers: ExamAnswerReview[] = ansRes.rows.map((r) => ({
    soal_id: Number(r.soal_id),
    urutan: r.urutan,
    kategori: r.kategori,
    subtopik: r.subtopik,
    pertanyaan: r.pertanyaan,
    opsi: r.opsi_json,
    jawaban_user: r.jawaban_user,
    kunci_atau_bobot: r.kunci_atau_bobot_json,
    skor_didapat: r.skor_didapat ?? 0,
    durasi_detik: r.durasi_detik,
    pembahasan: r.pembahasan,
  }));

  const counts = {
    twk: answers.filter((a) => a.kategori === "TWK").length,
    tiu: answers.filter((a) => a.kategori === "TIU").length,
    tkp: answers.filter((a) => a.kategori === "TKP").length,
  };

  const pgRes = s.passing_grade_id
    ? await query<{
        jml_twk: number;
        jml_tiu: number;
        jml_tkp: number;
        twk_min: number;
        tiu_min: number;
        tkp_min: number;
        sumber: string;
      }>(
        `SELECT jml_twk, jml_tiu, jml_tkp, twk_min, tiu_min, tkp_min, sumber FROM passing_grades WHERE id = $1`,
        [s.passing_grade_id]
      )
    : await query<{
        jml_twk: number;
        jml_tiu: number;
        jml_tkp: number;
        twk_min: number;
        tiu_min: number;
        tkp_min: number;
        sumber: string;
      }>(
        `SELECT jml_twk, jml_tiu, jml_tkp, twk_min, tiu_min, tkp_min, sumber FROM passing_grades WHERE is_active = true AND jenis_formasi = 'UMUM' LIMIT 1`
      );
  const pg = pgRes.rows[0];
  const thresholds = pg
    ? {
        twk: Math.round((pg.twk_min / pg.jml_twk) * counts.twk),
        tiu: Math.round((pg.tiu_min / pg.jml_tiu) * counts.tiu),
        tkp: Math.round((pg.tkp_min / pg.jml_tkp) * counts.tkp),
        sumber: pg.sumber,
      }
    : { twk: 0, tiu: 0, tkp: 0, sumber: "Acuan Sementara" };

  const totalSec = answers.reduce((acc, a) => acc + a.durasi_detik, 0);
  const avgSecondsPerQuestion =
    answers.length > 0 ? Math.round(totalSec / answers.length) : 0;

  const subMap = new Map<
    string,
    {
      kategori: KategoriSoal;
      subtopik: string;
      total: number;
      maxScoreCount: number;
      sumScore: number;
      sumSec: number;
    }
  >();
  for (const a of answers) {
    const key = `${a.kategori}::${a.subtopik}`;
    const cur = subMap.get(key) ?? {
      kategori: a.kategori,
      subtopik: a.subtopik,
      total: 0,
      maxScoreCount: 0,
      sumScore: 0,
      sumSec: 0,
    };
    cur.total++;
    if (a.skor_didapat === 5) cur.maxScoreCount++;
    cur.sumScore += a.skor_didapat;
    cur.sumSec += a.durasi_detik;
    subMap.set(key, cur);
  }

  const subtopicBreakdown = [...subMap.values()]
    .map((x) => ({
      kategori: x.kategori,
      subtopik: x.subtopik,
      total: x.total,
      maxScoreCount: x.maxScoreCount,
      avgScore: Number((x.sumScore / x.total).toFixed(2)),
      avgSeconds: Math.round(x.sumSec / x.total),
    }))
    .sort((a, b) => a.avgScore - b.avgScore);

  return {
    session: {
      id: s.id,
      mode: s.mode,
      filter_kategori: s.filter_kategori,
      filter_subtopik: s.filter_subtopik,
      batas_waktu_detik: s.batas_waktu_detik,
      started_at: s.started_at,
      finished_at: s.finished_at,
      skor_twk: s.skor_twk,
      skor_tiu: s.skor_tiu,
      skor_tkp: s.skor_tkp,
      skor_total: s.skor_total,
      status_lulus: s.status_lulus,
      total_soal: answers.length,
    },
    counts,
    thresholds,
    avgSecondsPerQuestion,
    subtopicBreakdown,
    answers,
  };
}

export async function getUserExamHistory(
  userId: string,
  limit = 15
): Promise<ExamSessionSummary[]> {
  const res = await query<{
    id: string;
    mode: ExamMode;
    filter_kategori: KategoriSoal | null;
    filter_subtopik: string | null;
    batas_waktu_detik: number | null;
    started_at: string;
    finished_at: string | null;
    skor_twk: number;
    skor_tiu: number;
    skor_tkp: number;
    skor_total: number;
    status_lulus: boolean | null;
    total_soal: string;
  }>(
    `SELECT
      es.id, es.mode, es.filter_kategori, es.filter_subtopik,
      es.batas_waktu_detik, es.started_at, es.finished_at,
      es.skor_twk, es.skor_tiu, es.skor_tkp, es.skor_total, es.status_lulus,
      (SELECT count(*) FROM exam_answers ea WHERE ea.session_id = es.id) AS total_soal
    FROM exam_sessions es
    WHERE es.user_id = $1 AND es.finished_at IS NOT NULL
    ORDER BY es.finished_at DESC
    LIMIT $2`,
    [userId, limit]
  );

  return res.rows.map((r) => ({
    ...r,
    total_soal: Number(r.total_soal),
  }));
}

export async function getUserSubtopikAnalytics(
  userId: string
): Promise<SubtopikAnalytics[]> {
  const res = await query<{
    kategori: KategoriSoal;
    subtopik: string;
    total_dikerjakan: string;
    jumlah_skor_maksimal: string;
    rata_rata_skor: string;
    rata_rata_detik: string;
  }>(
    `SELECT kategori, subtopik, total_dikerjakan, jumlah_skor_maksimal, rata_rata_skor, rata_rata_detik
     FROM v_user_subtopik_analytics
     WHERE user_id = $1
     ORDER BY rata_rata_skor ASC, total_dikerjakan DESC`,
    [userId]
  );

  return res.rows.map((r) => ({
    kategori: r.kategori,
    subtopik: r.subtopik,
    total_dikerjakan: Number(r.total_dikerjakan),
    jumlah_skor_maksimal: Number(r.jumlah_skor_maksimal),
    rata_rata_skor: Number(r.rata_rata_skor),
    rata_rata_detik: Number(r.rata_rata_detik),
  }));
}

