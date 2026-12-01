"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Download, Save, Trash2 } from "lucide-react";
import type { JenisFormasi, JenjangKode, UserProfile, UserSession } from "@/lib/types";
import { ProdiAutocomplete } from "./ProdiAutocomplete";

interface ProfilFormClientProps {
  user: UserSession;
  profile: UserProfile | null;
}

const JENJANG_OPTIONS: { value: JenjangKode; label: string }[] = [
  { value: "SLTA", label: "SLTA / SMA / SMK / MA" },
  { value: "D1", label: "Diploma I (D1)" },
  { value: "D2", label: "Diploma II (D2)" },
  { value: "D3", label: "Diploma III (D3)" },
  { value: "D4", label: "Diploma IV (D4)" },
  { value: "S1", label: "Sarjana (S1)" },
  { value: "PROFESI", label: "Profesi" },
  { value: "S2", label: "Magister (S2)" },
  { value: "S3", label: "Doktor (S3)" },
  { value: "SPESIALIS", label: "Spesialis" },
];

export function ProfilFormClient({ user, profile }: ProfilFormClientProps) {
  const router = useRouter();
  const [name, setName] = useState(user.name ?? "");
  const [jenjang, setJenjang] = useState<JenjangKode | "">(profile?.jenjang ?? "");
  const [prodiId, setProdiId] = useState<number | null>(profile?.prodi_id ?? null);
  const [prodiText, setProdiText] = useState(profile?.prodi ?? "");
  const [tanggalLahir, setTanggalLahir] = useState(profile?.tanggal_lahir ?? "");
  const [tahunLahir, setTahunLahir] = useState(
    profile?.tahun_lahir ? String(profile.tahun_lahir) : ""
  );
  const [domisili, setDomisili] = useState(profile?.domisili ?? "");
  const [statusKhusus, setStatusKhusus] = useState<JenisFormasi>(
    profile?.status_khusus ?? "UMUM"
  );
  const [isPppk, setIsPppk] = useState(profile?.is_pppk ?? false);
  const [punyaStr, setPunyaStr] = useState(profile?.punya_str ?? false);
  const [targetSkor, setTargetSkor] = useState(profile?.target_skor ?? 400);

  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );
  const [deleteConfirm, setDeleteConfirm] = useState("");
  const [deleting, setDeleting] = useState(false);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    try {
      const res = await fetch("/api/profil", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          jenjang: jenjang || null,
          prodi_id: prodiId,
          prodi: prodiText || null,
          tanggal_lahir: tanggalLahir || null,
          tahun_lahir: tahunLahir ? Number(tahunLahir) : null,
          domisili: domisili || null,
          status_khusus: statusKhusus,
          is_pppk: isPppk,
          punya_str: punyaStr,
          target_skor: Number(targetSkor),
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setMessage({ type: "err", text: data.error ?? "Gagal menyimpan profil." });
        return;
      }
      setMessage({
        type: "ok",
        text: "Profil kelayakan tersimpan. Status kecocokan di halaman Formasi otomatis diperbarui.",
      });
      router.refresh();
    } catch {
      setMessage({ type: "err", text: "Koneksi terputus saat menyimpan profil." });
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteAccount(e: React.FormEvent) {
    e.preventDefault();
    setDeleting(true);
    setMessage(null);
    try {
      const res = await fetch("/api/profil", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirmText: deleteConfirm }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setMessage({ type: "err", text: data.error ?? "Gagal menghapus akun." });
        setDeleting(false);
        return;
      }
      router.push("/");
      router.refresh();
    } catch {
      setMessage({ type: "err", text: "Koneksi terputus." });
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleSave}
        className="bg-surface rounded-xl border border-hairline p-6 sm:p-8 space-y-6"
      >
        <div>
          <span className="font-mono text-[11px] uppercase tracking-wider text-pine font-semibold">
            PROF-1 · Profil Kelayakan Otomatis
          </span>
          <h2 className="text-lg font-bold text-ink mt-1">
            Data Pendidikan &amp; Target Persiapan
          </h2>
          <p className="text-xs text-secondary mt-1">
            Data ini hanya dipakai untuk mencocokkan formasi (jenjang, prodi, batas usia).
            Kami tidak meminta NIK atau dokumen identitas.
          </p>
        </div>

        {message && (
          <div
            role={message.type === "err" ? "alert" : "status"}
            className={`p-3.5 rounded-lg border text-xs font-medium ${
              message.type === "ok"
                ? "bg-pine-tint border-pine/30 text-pine"
                : "bg-crimson-tint border-crimson/30 text-crimson"
            }`}
          >
            {message.text}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="prof-name"
              className="block font-mono text-[11px] uppercase text-secondary mb-1.5"
            >
              Nama Lengkap / Panggilan
            </label>
            <input
              id="prof-name"
              type="text"
              required
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-hairline bg-paper/60 text-sm text-ink"
            />
          </div>

          <div>
            <label
              htmlFor="prof-email"
              className="block font-mono text-[11px] uppercase text-secondary mb-1.5"
            >
              Email Akun
            </label>
            <input
              id="prof-email"
              type="email"
              value={user.email}
              disabled
              className="w-full px-3.5 py-2.5 rounded-lg border border-hairline bg-stone/70 text-sm text-secondary"
            />
          </div>

          <div>
            <label
              htmlFor="prof-jenjang"
              className="block font-mono text-[11px] uppercase text-secondary mb-1.5"
            >
              Jenjang Pendidikan Terakhir
            </label>
            <select
              id="prof-jenjang"
              value={jenjang}
              onChange={(e) => setJenjang(e.target.value as JenjangKode | "")}
              className="w-full px-3.5 py-2.5 rounded-lg border border-hairline bg-paper/60 text-sm text-ink"
            >
              <option value="">Pilih Jenjang</option>
              {JENJANG_OPTIONS.map((j) => (
                <option key={j.value} value={j.value}>
                  {j.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="prof-prodi"
              className="block font-mono text-[11px] uppercase text-secondary mb-1.5"
            >
              Program Studi (Sesuai Ijazah/BKN)
            </label>
            <ProdiAutocomplete
              inputId="prof-prodi"
              valueText={prodiText}
              selectedId={prodiId}
              jenjangFilter={jenjang || undefined}
              placeholder="Cari prodi dari 1.541 daftar BKN..."
              onSelect={(opt) => {
                setProdiId(opt ? opt.id : null);
                setProdiText(opt ? opt.label_bkn : "");
                if (opt && !jenjang) {
                  setJenjang(opt.jenjang_kode as JenjangKode);
                }
              }}
              onTextChange={(t) => setProdiText(t)}
            />
          </div>

          <div>
            <label
              htmlFor="prof-tgl"
              className="block font-mono text-[11px] uppercase text-secondary mb-1.5"
            >
              Tanggal Lahir (untuk hitung usia akurat)
            </label>
            <input
              id="prof-tgl"
              type="date"
              value={tanggalLahir}
              onChange={(e) => {
                setTanggalLahir(e.target.value);
                if (e.target.value.length >= 4) {
                  setTahunLahir(e.target.value.slice(0, 4));
                }
              }}
              className="w-full px-3.5 py-2.5 rounded-lg border border-hairline bg-paper/60 font-mono text-sm text-ink"
            />
          </div>

          <div>
            <label
              htmlFor="prof-domisili"
              className="block font-mono text-[11px] uppercase text-secondary mb-1.5"
            >
              Domisili (Kota / Provinsi)
            </label>
            <input
              id="prof-domisili"
              type="text"
              value={domisili}
              onChange={(e) => setDomisili(e.target.value)}
              placeholder="Contoh: Bandung, Jawa Barat"
              className="w-full px-3.5 py-2.5 rounded-lg border border-hairline bg-paper/60 text-sm text-ink"
            />
          </div>

          <div>
            <label
              htmlFor="prof-status"
              className="block font-mono text-[11px] uppercase text-secondary mb-1.5"
            >
              Jalur Formasi Utama
            </label>
            <select
              id="prof-status"
              value={statusKhusus}
              onChange={(e) => setStatusKhusus(e.target.value as JenisFormasi)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-hairline bg-paper/60 text-sm text-ink"
            >
              <option value="UMUM">Formasi Umum</option>
              <option value="LULUSAN TERBAIK">Lulusan Terbaik (Cumlaude)</option>
              <option value="PENYANDANG DISABILITAS">Penyandang Disabilitas</option>
              <option value="PUTRA/PUTRI PAPUA">Putra/Putri Papua</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="prof-target"
              className="block font-mono text-[11px] uppercase text-secondary mb-1.5"
            >
              Target Skor SKD (0–550)
            </label>
            <input
              id="prof-target"
              type="number"
              min={0}
              max={550}
              value={targetSkor}
              onChange={(e) => setTargetSkor(Number(e.target.value))}
              className="w-full px-3.5 py-2.5 rounded-lg border border-hairline bg-paper/60 font-mono text-sm text-ink"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-6 pt-2">
          <label className="inline-flex items-center gap-2 text-sm text-ink">
            <input
              type="checkbox"
              checked={isPppk}
              onChange={(e) => setIsPppk(e.target.checked)}
              className="w-4 h-4 rounded accent-[#165B45]"
            />
            <span>Saya saat ini berstatus PPPK yang ingin melamar CPNS</span>
          </label>
          <label className="inline-flex items-center gap-2 text-sm text-ink">
            <input
              type="checkbox"
              checked={punyaStr}
              onChange={(e) => setPunyaStr(e.target.checked)}
              className="w-4 h-4 rounded accent-[#165B45]"
            />
            <span>Saya memiliki STR aktif (Tenaga Kesehatan)</span>
          </label>
        </div>

        <div className="pt-4 border-t border-hairline flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2.5 min-h-[44px] rounded-lg bg-pine hover:bg-pine-hover disabled:opacity-50 text-white text-sm font-semibold inline-flex items-center gap-2"
          >
            <Save className="w-4 h-4" aria-hidden="true" />
            <span>{saving ? "Menyimpan..." : "Simpan Profil Kelayakan"}</span>
          </button>
        </div>
      </form>

      {/* UU PDP Data Control: Export JSON & Permanent Delete (AUTH-2) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-surface rounded-xl border border-hairline p-6 flex flex-col justify-between gap-4">
          <div>
            <span className="font-mono text-[11px] uppercase tracking-wider text-pine font-semibold">
              Hak Subjek Data (UU PDP)
            </span>
            <h3 className="font-bold text-base text-ink mt-1">
              Ekspor Seluruh Data Pribadi (JSON)
            </h3>
            <p className="text-xs text-secondary mt-1 leading-relaxed">
              Unduh salinan lengkap profil, daftar formasi target, progres checklist
              berkas, dan riwayat skor simulasi CAT-mu dalam format JSON.
            </p>
          </div>
          <a
            href="/api/export-data"
            download
            className="px-4 py-2.5 min-h-[44px] rounded-lg border border-hairline bg-paper hover:border-pine text-ink text-xs font-semibold inline-flex items-center justify-center gap-2"
          >
            <Download className="w-4 h-4 text-pine" aria-hidden="true" />
            <span>Unduh Data Pribadi (.json)</span>
          </a>
        </div>

        <form
          onSubmit={handleDeleteAccount}
          className="bg-surface rounded-xl border border-crimson/30 p-6 space-y-3"
        >
          <div>
            <span className="font-mono text-[11px] uppercase tracking-wider text-crimson font-semibold">
              Zona Berbahaya
            </span>
            <h3 className="font-bold text-base text-ink mt-1">Hapus Akun Permanen</h3>
            <p className="text-xs text-secondary mt-1 leading-relaxed">
              Menghapus akun akan menghapus permanen profil, target tersimpan, checklist,
              dan riwayat ujianmu. Ketik{" "}
              <code className="font-mono font-bold text-crimson">HAPUS AKUN</code> untuk
              konfirmasi.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            <label htmlFor="delete-confirm" className="sr-only">
              Konfirmasi hapus akun
            </label>
            <input
              id="delete-confirm"
              type="text"
              value={deleteConfirm}
              onChange={(e) => setDeleteConfirm(e.target.value)}
              placeholder='Ketik "HAPUS AKUN"'
              className="flex-1 px-3 py-2 rounded-lg border border-hairline bg-paper font-mono text-xs text-ink"
            />
            <button
              type="submit"
              disabled={deleting || deleteConfirm !== "HAPUS AKUN"}
              className="px-4 py-2 min-h-[42px] rounded-lg bg-crimson hover:bg-crimson/90 disabled:opacity-40 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 shrink-0"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{deleting ? "Menghapus..." : "Hapus Permanen"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

