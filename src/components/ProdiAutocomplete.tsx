"use client";

import { useEffect, useRef, useState } from "react";
import { Search, X } from "lucide-react";

export interface ProdiOption {
  id: number;
  label_bkn: string;
  jenjang_kode: string;
  nama_prodi: string;
}

interface ProdiAutocompleteProps {
  valueText: string;
  selectedId: number | null;
  jenjangFilter?: string;
  placeholder?: string;
  inputId?: string;
  size?: "sm" | "md";
  onSelect: (option: ProdiOption | null) => void;
  onTextChange?: (text: string) => void;
}

export function ProdiAutocomplete({
  valueText,
  selectedId,
  jenjangFilter,
  placeholder = "Ketik jurusan (mis. Akuntansi, Kehutanan)...",
  inputId = "prodi-autocomplete",
  size = "sm",
  onSelect,
  onTextChange,
}: ProdiAutocompleteProps) {
  const [queryText, setQueryText] = useState(valueText);
  const [options, setOptions] = useState<ProdiOption[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setQueryText(valueText);
  }, [valueText]);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  useEffect(() => {
    if (!open) return;
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const params = new URLSearchParams();
        if (queryText.trim()) params.set("q", queryText.trim());
        if (jenjangFilter) params.set("jenjang", jenjangFilter);
        const res = await fetch(`/api/prodi?${params.toString()}`);
        if (res.ok) {
          const data = (await res.json()) as { items: ProdiOption[] };
          setOptions(data.items);
        }
      } finally {
        setLoading(false);
      }
    }, 180);
    return () => clearTimeout(timer);
  }, [queryText, jenjangFilter, open]);

  const boxSizeCls =
    size === "md"
      ? "gap-2 px-3.5 py-2.5 min-h-[42px]"
      : "gap-1.5 px-2.5 py-2 min-h-[36px]";
  const inputTextCls = size === "md" ? "text-sm" : "text-xs";

  return (
    <div ref={containerRef} className="relative">
      <div
        className={`flex items-center rounded-lg border border-hairline bg-paper/60 focus-within:border-pine focus-within:bg-surface transition-colors ${boxSizeCls}`}
      >
        <Search className="w-3.5 h-3.5 text-muted shrink-0" aria-hidden="true" />
        <input
          id={inputId}
          type="text"
          value={queryText}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setQueryText(e.target.value);
            onTextChange?.(e.target.value);
            if (selectedId) onSelect(null);
            setOpen(true);
          }}
          placeholder={placeholder}
          autoComplete="off"
          className={`w-full ${inputTextCls} text-ink placeholder:text-muted bg-transparent focus:outline-none`}
        />
        {(queryText || selectedId) && (
          <button
            type="button"
            aria-label="Hapus pilihan prodi"
            onClick={() => {
              setQueryText("");
              onSelect(null);
              onTextChange?.("");
            }}
            className="p-0.5 rounded text-muted hover:text-ink"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        )}
      </div>

      {open && (
        <div className="absolute left-0 right-0 mt-1 z-30 bg-surface rounded-lg border border-hairline shadow-[0_12px_32px_rgba(22,22,20,0.12)] max-h-60 overflow-y-auto">
          {loading ? (
            <div
              role="status"
              aria-label="Mencari program studi"
              className="p-2.5 space-y-2 animate-pulse"
            >
              {[1, 2, 3, 4].map((r) => (
                <div
                  key={r}
                  className="flex items-center justify-between gap-2 px-1 py-1"
                >
                  <div className="h-3.5 w-3/4 rounded bg-stone" />
                  <div className="h-4 w-8 rounded bg-stone/70" />
                </div>
              ))}
            </div>
          ) : options.length === 0 ? (
            <div className="px-3 py-2.5 text-xs text-muted">
              Program studi tidak ditemukan.
            </div>
          ) : (
            <ul className="divide-y divide-hairline">
              {options.map((opt) => (
                <li key={opt.id}>
                  <button
                    type="button"
                    onClick={() => {
                      setQueryText(opt.label_bkn);
                      onSelect(opt);
                      setOpen(false);
                    }}
                    className={`w-full text-left px-3 py-2 text-xs hover:bg-pine-tint/60 transition-colors flex items-center justify-between gap-2 ${
                      selectedId === opt.id ? "bg-pine-tint text-pine font-semibold" : "text-ink"
                    }`}
                  >
                    <span className="truncate">{opt.label_bkn}</span>
                    <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-stone text-secondary shrink-0">
                      {opt.jenjang_kode}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

