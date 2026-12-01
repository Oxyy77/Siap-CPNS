"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Search } from "lucide-react";
import { startTopLoader } from "./TopLoadingBar";

const QUICK_CHIPS = [
  { label: "SLTA / SMK", query: "/formasi?jenjang=SLTA" },
  { label: "D3", query: "/formasi?jenjang=D3" },
  { label: "S1 Akuntansi", query: "/formasi?q=Akuntansi" },
  { label: "S1 Hukum", query: "/formasi?q=Hukum" },
  { label: "S1 Informatika", query: "/formasi?q=Informatika" },
  { label: "Polisi Kehutanan", query: "/formasi?q=Polisi+Kehutanan" },
];

export function HeroSearchForm() {
  const router = useRouter();
  const [keyword, setKeyword] = useState("");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    startTopLoader();
    const trimmed = keyword.trim();
    if (!trimmed) {
      router.push("/formasi");
      return;
    }
    router.push(`/formasi?q=${encodeURIComponent(trimmed)}`);
  }

  return (
    <div>
      <form onSubmit={handleSubmit} className="max-w-xl mb-4">
        <label htmlFor="hero-search-input" className="sr-only">
          Cari jurusan, jabatan, atau instansi CPNS 2026
        </label>
        <div className="flex flex-col sm:flex-row gap-2 p-1.5 bg-surface rounded-xl border border-hairline focus-within:border-pine transition-colors">
          <div className="flex items-center flex-1 px-3 gap-2.5">
            <Search className="w-4 h-4 text-muted shrink-0" aria-hidden="true" />
            <input
              id="hero-search-input"
              type="text"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="Ketik jurusan atau jabatan (mis. Akuntansi, Kehutanan, SLTA)..."
              className="w-full py-2.5 text-sm text-ink placeholder:text-muted focus:outline-none bg-transparent"
            />
          </div>
          <button
            type="submit"
            className="px-5 py-2.5 min-h-[44px] rounded-lg bg-pine hover:bg-pine-hover text-white font-semibold text-sm transition-colors flex items-center justify-center gap-2 shrink-0"
          >
            <span>Cari Formasi</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </form>

      <div className="flex flex-wrap items-center gap-2 mb-7">
        <span className="font-mono text-[11px] uppercase tracking-wider text-muted mr-1">
          Cepat:
        </span>
        {QUICK_CHIPS.map((chip) => (
          <button
            key={chip.label}
            type="button"
            onClick={() => {
              startTopLoader();
              router.push(chip.query);
            }}
            className="px-3 py-1.5 min-h-[34px] rounded-md bg-surface border border-hairline hover:border-pine hover:text-pine text-xs font-medium text-secondary transition-colors"
          >
            {chip.label}
          </button>
        ))}
      </div>
    </div>
  );
}

