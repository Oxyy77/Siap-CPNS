export function formatGajiRange(
  min: number | string | null | undefined,
  max: number | string | null | undefined
): string {
  const nMin = min !== null && min !== undefined ? Number(min) : null;
  const nMax = max !== null && max !== undefined ? Number(max) : null;
  if (!nMin && !nMax) return "Belum tercantum";

  const toJt = (n: number) => {
    const jt = n / 1_000_000;
    return jt.toLocaleString("id-ID", {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    });
  };

  if (nMin && nMax && nMin !== nMax) {
    return `Rp ${toJt(nMin)}–${toJt(nMax)} jt`;
  }
  return `Rp ${toJt(nMin || nMax || 0)} jt`;
}

export function formatRupiahFull(n: number | string | null | undefined): string {
  if (n === null || n === undefined) return "-";
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number(n));
}

export function formatNumberID(n: number | string | null | undefined): string {
  if (n === null || n === undefined) return "0";
  return Number(n).toLocaleString("id-ID");
}

export function formatTanggalID(
  iso: string | Date | null | undefined,
  includeTime = false
): string {
  if (!iso) return "-";
  const d = typeof iso === "string" ? new Date(iso) : iso;
  if (Number.isNaN(d.getTime())) return "-";
  const datePart = new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  }).format(d);
  if (!includeTime) return datePart;
  const timePart = new Intl.DateTimeFormat("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "Asia/Jakarta",
  }).format(d);
  return `${datePart} · ${timePart} WIB`;
}

export function getMonogram(instansiNama: string): string {
  const stopWords = new Set([
    "kementerian",
    "badan",
    "dan",
    "republik",
    "indonesia",
    "ri",
    "negara",
    "di",
  ]);
  const words = instansiNama
    .replace(/[^a-zA-Z\s]/g, " ")
    .split(/\s+/)
    .filter(Boolean);
  const significant = words.filter((w) => !stopWords.has(w.toLowerCase()));
  const pool = significant.length >= 2 ? significant : words;
  if (pool.length === 0) return "CP";
  if (pool.length === 1) return pool[0].slice(0, 2).toUpperCase();
  return (pool[0][0] + pool[1][0]).toUpperCase();
}

export function toTitleCaseJabatan(text: string): string {
  if (!text) return "";
  const upperAcronyms = new Set([
    "ASN",
    "TI",
    "IT",
    "SDM",
    "HAM",
    "BPKP",
    "BPK",
    "BSSN",
    "RI",
    "TIK",
    "SKD",
    "SKB",
    "CAT",
    "PNS",
    "PPPK",
    "KPPG",
    "SPPG",
    "UPT",
    "I",
    "II",
    "III",
    "IV",
  ]);
  const lowerWords = new Set(["dan", "di", "ke", "dari", "pada", "untuk", "atau"]);

  return text
    .split(/\s+/)
    .map((word, idx) => {
      const clean = word.replace(/[^a-zA-Z0-9]/g, "");
      if (upperAcronyms.has(clean.toUpperCase())) return word.toUpperCase();
      if (idx > 0 && lowerWords.has(word.toLowerCase())) return word.toLowerCase();
      return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
    })
    .join(" ");
}

export function formatJenisFormasi(jenis: string): string {
  const map: Record<string, string> = {
    UMUM: "Umum",
    "LULUSAN TERBAIK": "Cumlaude",
    "PENYANDANG DISABILITAS": "Disabilitas",
    "PUTRA/PUTRI PAPUA": "Putra/Putri Papua",
  };
  return map[jenis.toUpperCase()] ?? jenis;
}

export function formatJenjangLabel(kode: string): string {
  const map: Record<string, string> = {
    SLTA: "SLTA/SMK",
    D1: "D1",
    D2: "D2",
    D3: "D3",
    D4: "D4",
    S1: "S1",
    PROFESI: "Profesi",
    S2: "S2",
    S3: "S3",
    SPESIALIS: "Spesialis",
  };
  return map[kode.toUpperCase()] ?? kode;
}

export function calculateAgeYears(
  tahunLahir: number | null,
  tanggalLahir: string | null,
  refDate = new Date("2026-11-27T00:00:00+07:00")
): number | null {
  if (tanggalLahir) {
    const dob = new Date(tanggalLahir);
    if (!Number.isNaN(dob.getTime())) {
      let age = refDate.getFullYear() - dob.getFullYear();
      const monthDiff = refDate.getMonth() - dob.getMonth();
      if (
        monthDiff < 0 ||
        (monthDiff === 0 && refDate.getDate() < dob.getDate())
      ) {
        age--;
      }
      return age;
    }
  }
  if (tahunLahir) {
    return refDate.getFullYear() - tahunLahir;
  }
  return null;
}

export function formatPrioritasLabel(prioritas: string): string {
  const map: Record<string, string> = {
    PILIHAN_UTAMA: "Pilihan Utama",
    CADANGAN: "Cadangan",
    PANTAU: "Pantau",
  };
  return map[prioritas] ?? prioritas;
}

export function formatTimerSeconds(totalSec: number): string {
  const safe = Math.max(0, Math.floor(totalSec));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hrs > 0) {
    return `${String(hrs).padStart(2, "0")}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

