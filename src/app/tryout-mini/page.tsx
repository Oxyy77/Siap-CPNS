import Link from "next/link";
import { Clock, Keyboard, ShieldCheck } from "lucide-react";
import { OpenAuthButton } from "@/components/OpenAuthButton";
import { StartMiniTryoutButton } from "@/components/StartMiniTryoutButton";
import { getSession } from "@/lib/auth";

export const metadata = {
  title: "Mini Tryout SKD Tamu (15 Soal)",
};

export default async function TryoutMiniLandingPage() {
  const session = await getSession();

  return (
    <div className="max-w-[960px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      <div className="bg-surface rounded-xl border border-hairline p-6 sm:p-10 space-y-6">
        <div>
          <span className="font-mono text-[11px] uppercase tracking-widest text-pine font-semibold">
            AUTH-1 · Mode Tamu Tanpa Perlu Login
          </span>
          <h1 className="text-3xl sm:text-4xl font-bold text-ink tracking-tight mt-2">
            Simulasi{" "}
            <span className="font-serif italic font-normal text-pine">
              Mini Tryout
            </span>{" "}
            CAT SKD 2026
          </h1>
          <p className="text-sm sm:text-base text-secondary mt-2 leading-relaxed max-w-2xl">
            Rasakan antarmuka CAT berfokus tenang sebelum mendaftar akun. Kunci jawaban
            dan bobot TKP dihitung di server saat sesi selesai, disertai pembahasan lengkap
            per soal.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 font-mono tabular-nums">
          <div className="p-4 rounded-lg bg-paper border border-hairline">
            <div className="text-[11px] uppercase text-muted">Komposisi Soal</div>
            <div className="text-lg font-bold text-ink mt-1">15 Soal</div>
            <div className="text-xs text-secondary mt-0.5">5 TWK · 5 TIU · 5 TKP</div>
          </div>
          <div className="p-4 rounded-lg bg-paper border border-hairline">
            <div className="text-[11px] uppercase text-muted">Alokasi Waktu</div>
            <div className="text-lg font-bold text-ink mt-1">15 Menit</div>
            <div className="text-xs text-secondary mt-0.5">Autosave lokal otomatis</div>
          </div>
          <div className="p-4 rounded-lg bg-paper border border-hairline">
            <div className="text-[11px] uppercase text-muted">Skor Maksimal</div>
            <div className="text-lg font-bold text-pine mt-1">75 Poin</div>
            <div className="text-xs text-secondary mt-0.5">TWK/TIU +5 · TKP 1–5</div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 text-xs text-secondary">
          <div className="flex items-start gap-2.5">
            <Keyboard className="w-4 h-4 text-pine shrink-0 mt-0.5" aria-hidden="true" />
            <span>Dukungan shortcut keyboard: A–E pilih opsi, R ragu-ragu, panah pindah soal.</span>
          </div>
          <div className="flex items-start gap-2.5">
            <Clock className="w-4 h-4 text-pine shrink-0 mt-0.5" aria-hidden="true" />
            <span>Pencatatan waktu per soal agar kamu tahu subtopik mana yang paling menyita waktu.</span>
          </div>
          <div className="flex items-start gap-2.5">
            <ShieldCheck className="w-4 h-4 text-pine shrink-0 mt-0.5" aria-hidden="true" />
            <span>Aman bila sinyal putus sementara karena jawaban langsung tersimpan lokal.</span>
          </div>
        </div>

        <div className="pt-4 border-t border-hairline flex flex-wrap items-center justify-between gap-4">
          <StartMiniTryoutButton />
          {session ? (
            <Link
              href="/simulasi"
              className="text-xs font-semibold text-pine hover:underline"
            >
              Ke Simulasi CAT Penuh &amp; Riwayat &rarr;
            </Link>
          ) : (
            <OpenAuthButton
              mode="register"
              nextPath="/dashboard"
              className="text-xs font-semibold text-secondary hover:text-pine underline"
            >
              Ingin menyimpan riwayat skor &amp; streak harian? Daftar gratis
            </OpenAuthButton>
          )}
        </div>
      </div>
    </div>
  );
}

