import { calculateAgeYears, formatJenisFormasi } from "./format";
import type { EligibilityResult, UserProfile } from "./types";

interface FormasiEligibilityInput {
  jenjang_list: string[];
  jenis_formasi: string;
  usia_min: number | null;
  usia_max: number | null;
  is_butuh_str: boolean | null;
  prodi_ids?: number[];
  prodi_match?: boolean;
}

/**
 * Evaluates applicant eligibility against a single placement row (FRM-5).
 * Matches education at the row level per PRD 2.2 (accepted majors vary by placement).
 */
export function evaluateEligibility(
  formasi: FormasiEligibilityInput,
  profile: UserProfile | null
): EligibilityResult {
  if (!profile || (!profile.jenjang && !profile.tahun_lahir && !profile.prodi_id)) {
    return {
      status: "BELUM_LENGKAP",
      label: "Lengkapi Profil",
      reasons: [
        "Isi jenjang, program studi, dan tahun lahir di halaman Profil untuk cek kelayakan otomatis.",
      ],
    };
  }

  const blockers: string[] = [];
  const notes: string[] = [];

  // 1. Check age limit
  const age = calculateAgeYears(profile.tahun_lahir, profile.tanggal_lahir);
  if (age !== null) {
    if (formasi.usia_max !== null && age > formasi.usia_max) {
      blockers.push(
        `Usia (${age} thn) melebihi batas maksimal formasi (${formasi.usia_max} thn).`
      );
    } else if (formasi.usia_min !== null && age < formasi.usia_min) {
      blockers.push(
        `Usia (${age} thn) di bawah batas minimal formasi (${formasi.usia_min} thn).`
      );
    } else if (formasi.usia_max !== null) {
      notes.push(`Usia (${age} thn) masuk rentang ${formasi.usia_min ?? 18}–${formasi.usia_max} thn.`);
    }
  }

  // 2. Check education level
  if (profile.jenjang && formasi.jenjang_list.length > 0) {
    if (!formasi.jenjang_list.includes(profile.jenjang)) {
      blockers.push(
        `Jenjang ${profile.jenjang} tidak termasuk kualifikasi formasi (${formasi.jenjang_list.join(", ")}).`
      );
    }
  }

  // 3. Check exact program studi match at placement level
  if (profile.prodi_id) {
    if (formasi.prodi_ids) {
      if (!formasi.prodi_ids.includes(profile.prodi_id)) {
        blockers.push(
          `Program studi "${profile.prodi ?? "pilihanmu"}" tidak tercantum pada penempatan ini.`
        );
      } else {
        notes.push(`Program studi "${profile.prodi}" diterima pada penempatan ini.`);
      }
    } else if (formasi.prodi_match === false) {
      blockers.push(
        `Program studi "${profile.prodi ?? "pilihanmu"}" tidak cocok pada penempatan ini.`
      );
    } else if (formasi.prodi_match === true) {
      notes.push(`Program studi "${profile.prodi}" cocok.`);
    }
  }

  // 4. Check special formation type (Cumlaude, Disabilitas, Papua)
  if (formasi.jenis_formasi !== "UMUM") {
    if (profile.status_khusus !== formasi.jenis_formasi) {
      blockers.push(
        `Formasi khusus ${formatJenisFormasi(formasi.jenis_formasi)} (profilmu saat ini: ${formatJenisFormasi(profile.status_khusus)}).`
      );
    } else {
      notes.push(`Sesuai jalur khusus ${formatJenisFormasi(formasi.jenis_formasi)}.`);
    }
  }

  // 5. Check STR only when explicitly marked true in BKN data (PRD 2.2: 97% null)
  if (formasi.is_butuh_str === true && !profile.punya_str) {
    blockers.push("Formasi mensyaratkan Surat Tanda Registrasi (STR) aktif.");
  }

  if (blockers.length > 0) {
    const first = blockers[0];
    let shortLabel = "Tidak Sesuai";
    if (first.startsWith("Usia")) shortLabel = "Usia Melebihi Batas";
    else if (first.startsWith("Program studi")) shortLabel = "Prodi Tidak Sesuai";
    else if (first.startsWith("Jenjang")) shortLabel = "Jenjang Tidak Sesuai";
    else if (first.startsWith("Formasi khusus")) shortLabel = `Khusus ${formatJenisFormasi(formasi.jenis_formasi)}`;
    else if (first.includes("STR")) shortLabel = "Perlu STR Aktif";

    return {
      status: "TIDAK_COCOK",
      label: shortLabel,
      reasons: blockers,
    };
  }

  if (!profile.prodi_id || age === null) {
    return {
      status: "PERLU_CEK",
      label: "Perlu Cek Prodi/Usia",
      reasons: [
        ...notes,
        "Lengkapi prodi dan tahun lahir di Profil agar verifikasi kelayakan lebih akurat.",
      ],
    };
  }

  return {
    status: "COCOK",
    label: "Cocok dengan Profilmu",
    reasons: notes.length > 0 ? notes : ["Memenuhi jenjang, prodi, usia, dan jenis formasi."],
  };
}

