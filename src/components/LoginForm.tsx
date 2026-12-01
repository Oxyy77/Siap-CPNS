"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ShieldAlert } from "lucide-react";

interface LoginFormProps {
  initialMode: "login" | "register";
  nextPath: string;
}

export function LoginForm({ initialMode, nextPath }: LoginFormProps) {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "register">(initialMode);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [consentPdp, setConsentPdp] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const endpoint = mode === "login" ? "/api/auth/login" : "/api/auth/register";
      const payload =
        mode === "login"
          ? { email, password }
          : { name, email, password, consentPdp };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Proses autentikasi gagal.");
        return;
      }
      router.push(nextPath || "/dashboard");
      router.refresh();
    } catch {
      setError("Gagal terhubung ke server. Periksa koneksimu lalu coba lagi.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-paper">
      {/* Left Panel: Flat Botanical Pine + Dot-Grid */}
      <div className="hidden lg:flex lg:col-span-5 flex-col justify-between p-10 bg-pine bg-editorial-dots text-white">
        <div>
          <Link href="/" className="inline-flex items-center gap-2.5 mb-12">
            <span className="w-8 h-8 rounded-lg bg-surface p-1 flex items-center justify-center shrink-0">
              <img
                src="/logos/logo.svg"
                alt=""
                width={18}
                height={24}
                className="h-full w-auto"
              />
            </span>
            <span className="font-bold text-base tracking-tight">
              Siap CPNS &apos;26
            </span>
          </Link>

          <p className="font-mono text-[11px] uppercase tracking-widest text-pine-tint/80 mb-3">
            Seleksi CPNS Prioritas Nasional 2026
          </p>
          <h1 className="font-serif italic text-4xl leading-snug mb-8">
            Satu ruang tenang untuk menyusun strategi CPNS-mu.
          </h1>

          <div className="space-y-5 text-sm text-pine-tint">
            <div className="flex items-start gap-3">
              <span className="font-mono text-xs text-white/70 mt-0.5">01</span>
              <span>
                Simpan formasi target dan pantau checklist berkas anti-TMS otomatis dari
                syarat tiap penempatan BKN.
              </span>
            </div>
            <div className="flex items-start gap-3">
              <span className="font-mono text-xs text-white/70 mt-0.5">02</span>
              <span>
                Rekam tren skor simulasi CAT, jaga streak kuis 5 menit, dan evaluasi
                subtopik terlemahmu.
              </span>
            </div>
            <div className="flex items-start gap-3">
              <span className="font-mono text-xs text-white/70 mt-0.5">03</span>
              <span>
                Kendali penuh atas data pribadimu (ekspor JSON dan hapus akun permanen
                kapan saja sesuai UU PDP).
              </span>
            </div>
          </div>
        </div>

        <p className="font-mono text-[11px] text-pine-tint/80 pt-6 border-t border-white/15">
          Kami tidak pernah meminta NIK, foto KTP, atau kata sandi akun SSCASN Anda.
        </p>
      </div>

      {/* Right Panel: Form */}
      <div className="lg:col-span-7 flex flex-col justify-center items-center p-6 sm:p-10">
        <div className="w-full max-w-md">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-secondary hover:text-pine mb-6"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Kembali ke Beranda</span>
          </Link>

          <div className="bg-surface rounded-xl border border-hairline p-6 sm:p-8">
            <div className="flex items-center gap-2 p-1 rounded-lg bg-paper border border-hairline mb-6">
              <button
                type="button"
                onClick={() => {
                  setMode("login");
                  setError(null);
                }}
                className={`flex-1 py-2 rounded-md text-xs font-semibold transition-colors ${
                  mode === "login"
                    ? "bg-surface text-ink border border-hairline"
                    : "text-secondary hover:text-ink"
                }`}
              >
                Masuk
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode("register");
                  setError(null);
                }}
                className={`flex-1 py-2 rounded-md text-xs font-semibold transition-colors ${
                  mode === "register"
                    ? "bg-surface text-ink border border-hairline"
                    : "text-secondary hover:text-ink"
                }`}
              >
                Daftar Akun Baru
              </button>
            </div>

            <h2 className="text-xl font-bold text-ink mb-1">
              {mode === "login" ? "Masuk ke Siap CPNS" : "Buat Akun Siap CPNS"}
            </h2>
            <p className="text-sm text-secondary mb-6">
              {mode === "login"
                ? "Lanjutkan progres target formasi dan latihan SKD-mu."
                : "Gratis, ringan, dan mematuhi prinsip minimisasi data UU PDP."}
            </p>

            {error && (
              <div
                role="alert"
                className="mb-4 p-3 rounded-lg bg-crimson-tint border border-crimson/30 text-xs text-crimson font-medium"
              >
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === "register" && (
                <div>
                  <label
                    htmlFor="auth-name"
                    className="block font-mono text-[11px] uppercase tracking-wider text-secondary mb-1.5"
                  >
                    Nama Panggilan / Lengkap
                  </label>
                  <input
                    id="auth-name"
                    type="text"
                    required
                    minLength={2}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Contoh: Rani Pratama"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-hairline bg-paper/50 text-sm text-ink focus:border-pine"
                  />
                </div>
              )}

              <div>
                <label
                  htmlFor="auth-email"
                  className="block font-mono text-[11px] uppercase tracking-wider text-secondary mb-1.5"
                >
                  Alamat Email
                </label>
                <input
                  id="auth-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@email.com"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-hairline bg-paper/50 text-sm text-ink focus:border-pine"
                />
              </div>

              <div>
                <label
                  htmlFor="auth-password"
                  className="block font-mono text-[11px] uppercase tracking-wider text-secondary mb-1.5"
                >
                  Kata Sandi
                </label>
                <input
                  id="auth-password"
                  type="password"
                  required
                  minLength={mode === "register" ? 8 : 6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={
                    mode === "register" ? "Minimal 8 karakter" : "Masukkan kata sandi"
                  }
                  className="w-full px-3.5 py-2.5 rounded-lg border border-hairline bg-paper/50 text-sm text-ink focus:border-pine"
                />
              </div>

              {mode === "register" && (
                <label className="flex items-start gap-2.5 text-xs text-secondary leading-relaxed">
                  <input
                    type="checkbox"
                    checked={consentPdp}
                    onChange={(e) => setConsentPdp(e.target.checked)}
                    required
                    className="mt-0.5 w-4 h-4 rounded accent-[#165B45]"
                  />
                  <span>
                    Saya menyetujui penyimpanan email, profil pendidikan, target formasi,
                    dan riwayat latihan sesuai prinsip minimisasi data UU PDP. Saya dapat
                    mengekspor atau menghapus akun kapan saja.
                  </span>
                </label>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 min-h-[44px] rounded-lg bg-ink hover:bg-pine disabled:opacity-50 text-white text-sm font-semibold transition-colors"
              >
                {loading
                  ? "Memproses..."
                  : mode === "login"
                    ? "Masuk dengan Email"
                    : "Buat Akun Sekarang"}
              </button>
            </form>

            {/* Privacy Disclaimer */}
            <div className="mt-6 p-3.5 rounded-lg bg-ochre-tint border border-ochre/25 text-xs text-ink flex items-start gap-2.5 leading-relaxed">
              <ShieldAlert
                className="w-4 h-4 text-ochre shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <p>
                <strong>Jaminan Privasi:</strong> Siap CPNS bukan portal resmi BKN. Kami{" "}
                <strong>tidak pernah</strong> meminta NIK, foto KTP, atau kata sandi
                SSCASN Anda.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
