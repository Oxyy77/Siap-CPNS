"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ShieldAlert, X } from "lucide-react";
import { startTopLoader } from "./TopLoadingBar";

interface AuthModalProps {
  open: boolean;
  initialMode?: "login" | "register";
  nextPath?: string;
  onClose: () => void;
}

export function AuthModal({
  open,
  initialMode = "login",
  nextPath,
  onClose,
}: AuthModalProps) {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "register">(initialMode);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [consentPdp, setConsentPdp] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setMode(initialMode);
      setError(null);
    }
  }, [open, initialMode]);

  // Freeze background scroll and prevent layout shift while modal is open
  useEffect(() => {
    if (!open) return;

    const prevOverflow = document.body.style.overflow;
    const prevPaddingRight = document.body.style.paddingRight;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    const scrollbarWidth =
      window.innerWidth - document.documentElement.clientWidth;

    document.documentElement.style.overflow = "hidden";
    document.body.style.overflow = "hidden";
    if (scrollbarWidth > 0) {
      document.body.style.paddingRight = `${scrollbarWidth}px`;
    }

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.body.style.overflow = prevOverflow;
      document.body.style.paddingRight = prevPaddingRight;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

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

      onClose();
      if (nextPath) {
        startTopLoader();
        router.push(nextPath);
      }
      router.refresh();
    } catch {
      setError("Gagal terhubung ke server. Periksa koneksimu lalu coba lagi.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={mode === "login" ? "Masuk ke Siap CPNS" : "Daftar akun Siap CPNS"}
      className="fixed inset-0 z-50 bg-ink/55 backdrop-blur-[2px] flex items-center justify-center p-4 overscroll-contain overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-surface rounded-xl border border-hairline max-w-3xl w-full overflow-hidden grid grid-cols-1 md:grid-cols-2 relative shadow-[0_24px_60px_rgba(22,22,20,0.22)] my-auto">
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup popup login"
          className="absolute top-3.5 right-3.5 z-10 p-2 min-w-[36px] min-h-[36px] rounded-lg text-secondary hover:bg-stone hover:text-ink transition-colors flex items-center justify-center"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>

        {/* Left Panel: Flat Botanical Pine + Dot-Grid (matching sample.html) */}
        <div className="hidden md:flex flex-col justify-between p-8 bg-pine bg-editorial-dots text-white">
          <div>
            <div className="flex items-center gap-2.5 mb-7">
              <span className="w-8 h-8 rounded-lg bg-surface p-1 flex items-center justify-center shrink-0">
                <img
                  src="/logos/logo.svg"
                  alt=""
                  width={18}
                  height={24}
                  className="h-full w-auto"
                />
              </span>
              <span className="font-bold text-base">Siap CPNS &apos;26</span>
            </div>

            <h2 className="font-serif italic text-3xl leading-snug mb-6">
              Satu ruang tenang untuk menyusun strategi CPNS-mu.
            </h2>

            <div className="space-y-4 text-sm text-pine-tint">
              <div className="flex items-start gap-3">
                <span className="font-mono text-xs text-white/70 mt-0.5">01</span>
                <span>
                  Simpan formasi target dan pantau checklist berkas anti-TMS otomatis.
                </span>
              </div>
              <div className="flex items-start gap-3">
                <span className="font-mono text-xs text-white/70 mt-0.5">02</span>
                <span>
                  Rekam tren skor simulasi CAT dan evaluasi subtopik terlemah.
                </span>
              </div>
              <div className="flex items-start gap-3">
                <span className="font-mono text-xs text-white/70 mt-0.5">03</span>
                <span>
                  Bandingkan hingga 3 formasi berdasarkan gaji, kuota, dan syarat khusus.
                </span>
              </div>
            </div>
          </div>

          <p className="font-mono text-[11px] text-pine-tint/75 pt-6 border-t border-white/15">
            Kepatuhan Privasi · Minimisasi Data UU PDP
          </p>
        </div>

        {/* Right Panel: Email + Password Login / Register Form */}
        <div className="p-6 sm:p-8 flex flex-col justify-center bg-surface">
          <div className="flex items-center gap-1.5 p-1 rounded-lg bg-paper border border-hairline mb-5 pr-1">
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
              Daftar Akun
            </button>
          </div>

          <h2 className="text-xl font-bold text-ink mb-1">
            {mode === "login" ? "Masuk ke Siap CPNS" : "Daftar Akun Baru"}
          </h2>
          <p className="text-sm text-secondary mb-5">
            {mode === "login"
              ? "Simpan progres target dan riwayat latihanmu."
              : "Gratis dan tanpa meminta NIK atau sandi SSCASN."}
          </p>

          {error && (
            <div
              role="alert"
              className="mb-4 p-3 rounded-lg bg-crimson-tint border border-crimson/30 text-xs text-crimson font-medium"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {mode === "register" && (
              <div>
                <label
                  htmlFor="modal-auth-name"
                  className="block font-mono text-[11px] uppercase tracking-wider text-secondary mb-1.5"
                >
                  Nama Lengkap
                </label>
                <input
                  id="modal-auth-name"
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
                htmlFor="modal-auth-email"
                className="block font-mono text-[11px] uppercase tracking-wider text-secondary mb-1.5"
              >
                Alamat Email
              </label>
              <input
                id="modal-auth-email"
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
                htmlFor="modal-auth-password"
                className="block font-mono text-[11px] uppercase tracking-wider text-secondary mb-1.5"
              >
                Kata Sandi
              </label>
              <input
                id="modal-auth-password"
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
              <label className="flex items-start gap-2 text-xs text-secondary leading-relaxed pt-0.5">
                <input
                  type="checkbox"
                  checked={consentPdp}
                  onChange={(e) => setConsentPdp(e.target.checked)}
                  required
                  className="mt-0.5 w-4 h-4 rounded accent-[#165B45] shrink-0"
                />
                <span>
                  Saya menyetujui penyimpanan data profil dan progres latihan sesuai UU
                  PDP (dapat diekspor atau dihapus kapan saja).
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
          <div className="mt-5 p-3.5 rounded-lg bg-ochre-tint border border-ochre/25 text-xs text-ink flex items-start gap-2.5 leading-relaxed">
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
  );
}
