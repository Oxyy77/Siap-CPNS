"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { startTopLoader } from "./TopLoadingBar";

interface StartMiniTryoutButtonProps {
  label?: string;
}

export function StartMiniTryoutButton({
  label = "Mulai Mini Tryout (15 Soal · 15 Menit)",
}: StartMiniTryoutButtonProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function start() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/exams", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "MINI" }),
      });
      const data = (await res.json()) as { sessionId?: string; error?: string };
      if (!res.ok || !data.sessionId) {
        setError(data.error ?? "Gagal memulai mini tryout.");
        return;
      }
      startTopLoader();
      router.push(`/tryout-mini/${data.sessionId}`);
    } catch {
      setError("Koneksi terputus saat memulai sesi.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-2">
      <button
        type="button"
        disabled={loading}
        onClick={start}
        className="px-6 py-3 min-h-[44px] rounded-lg bg-pine hover:bg-pine-hover disabled:opacity-50 text-white font-semibold text-sm inline-flex items-center gap-2 transition-colors"
      >
        <span>{loading ? "Menyiapkan Lembar Soal..." : label}</span>
        <ArrowRight className="w-4 h-4" aria-hidden="true" />
      </button>
      {error && (
        <p role="alert" className="text-xs text-crimson font-medium">
          {error}
        </p>
      )}
    </div>
  );
}

