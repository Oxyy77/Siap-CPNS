export type UserRole = "USER" | "ADMIN";

export type PrioritasTarget = "PILIHAN_UTAMA" | "CADANGAN" | "PANTAU";

export type JenisFormasi =
  | "UMUM"
  | "PUTRA/PUTRI PAPUA"
  | "PENYANDANG DISABILITAS"
  | "LULUSAN TERBAIK";

export type JenjangKode =
  | "SLTA"
  | "D1"
  | "D2"
  | "D3"
  | "D4"
  | "S1"
  | "PROFESI"
  | "S2"
  | "S3"
  | "SPESIALIS";

export type KategoriSoal = "TWK" | "TIU" | "TKP";

export type ExamMode =
  | "MINI"
  | "LATIHAN"
  | "KUIS_HARIAN"
  | "DRILL_SALAH"
  | "CAT_PENUH";

export interface BannerCakupan {
  jenis_pengadaan: string;
  total_baris_formasi: number;
  total_kuota: number;
  total_instansi: number;
  last_synced_at: string | null;
}

export interface SektorSummary {
  sektor: string;
  total_formasi: number;
  total_kuota: number;
  instansi_count: number;
}

export interface InstansiItem {
  id: number;
  nama: string;
  slug: string;
  sektor_usulan: string;
  is_sektor_verified: boolean;
  sscasn_url: string;
  total_formasi?: number;
  total_kuota?: number;
}

export interface FormasiCardItem {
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
  gaji_min: number | null;
  gaji_max: number | null;
  usia_min: number | null;
  usia_max: number | null;
  is_disabilitas: boolean | null;
  is_butuh_str: boolean | null;
  first_seen_at: string;
  last_seen_at: string;
  syarat_khusus_count: number;
  prodi_match?: boolean;
  prodi_sample?: string[];
}

export interface FormasiSyaratItem {
  id: number;
  syarat_id: number;
  nama_syarat: string;
  kategori: string;
  is_wajib: boolean;
  is_universal: boolean;
}

export interface FormasiDetail extends FormasiCardItem {
  nama_event: string;
  unit_kerja: string | null;
  hierarki: string[];
  jobdesc: string | null;
  sscasn_url: string;
  prodi_list: {
    prodi_id: number;
    jenjang: string;
    nama_prodi: string;
  }[];
  syarat_list: FormasiSyaratItem[];
}

export interface ChangelogItem {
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
  gaji_min: number | null;
  gaji_max: number | null;
}

export interface UserSession {
  id: string;
  email: string;
  name: string | null;
  role: UserRole;
}

export interface UserProfile {
  user_id: string;
  jenjang: JenjangKode | null;
  prodi_id: number | null;
  prodi: string | null;
  tahun_lahir: number | null;
  tanggal_lahir: string | null;
  domisili: string | null;
  status_khusus: JenisFormasi;
  is_pppk: boolean;
  punya_str: boolean;
  target_skor: number;
  current_streak: number;
  longest_streak: number;
  last_active_date: string | null;
}

export interface ChecklistItem {
  id: number;
  saved_formasi_id: number;
  syarat_id: number | null;
  nama_dokumen: string;
  kategori: string;
  is_wajib: boolean;
  is_done: boolean;
  is_universal: boolean;
  catatan: string | null;
}

export interface SavedFormasiItem {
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
  gaji_min: number | null;
  gaji_max: number | null;
  usia_max: number | null;
  unit_penempatan: string | null;
  provinsi: string | null;
  sscasn_url: string;
  checklist: ChecklistItem[];
}

export interface PassingGradeConfig {
  id: number;
  tahun: number;
  jenis_formasi: JenisFormasi;
  durasi_menit: number;
  jml_twk: number;
  jml_tiu: number;
  jml_tkp: number;
  twk_min: number;
  tiu_min: number;
  tkp_min: number;
  total_min: number | null;
  sumber: string;
  berlaku_mulai: string;
  is_active: boolean;
}

export interface TimelineEvent {
  id: number;
  tahap: string;
  deskripsi: string | null;
  mulai_at: string;
  selesai_at: string | null;
  is_resmi: boolean;
  sumber_nama: string;
  sumber_url: string | null;
  verified_at: string;
  urutan: number;
}

export interface SoalOption {
  kode: "A" | "B" | "C" | "D" | "E";
  teks: string;
}

// Client-safe question payload during active exam (never contains answer key or weights)
export interface ExamQuestionClient {
  answer_id: number;
  soal_id: number;
  urutan: number;
  kategori: KategoriSoal;
  subtopik: string;
  kesulitan: number;
  pertanyaan: string;
  opsi: SoalOption[];
  jawaban_user: "A" | "B" | "C" | "D" | "E" | null;
  is_ragu: boolean;
  durasi_detik: number;
}

export interface ExamSessionSummary {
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
  total_soal: number;
}

export interface ExamAnswerReview {
  soal_id: number;
  urutan: number;
  kategori: KategoriSoal;
  subtopik: string;
  pertanyaan: string;
  opsi: SoalOption[];
  jawaban_user: "A" | "B" | "C" | "D" | "E" | null;
  kunci_atau_bobot: Record<string, number>;
  skor_didapat: number;
  durasi_detik: number;
  pembahasan: string;
}

export interface SubtopikAnalytics {
  kategori: KategoriSoal;
  subtopik: string;
  total_dikerjakan: number;
  jumlah_skor_maksimal: number;
  rata_rata_skor: number;
  rata_rata_detik: number;
}

export interface EligibilityResult {
  status: "COCOK" | "TIDAK_COCOK" | "PERLU_CEK" | "BELUM_LENGKAP";
  label: string;
  reasons: string[];
}

