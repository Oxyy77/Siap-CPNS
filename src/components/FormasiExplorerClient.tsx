"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { evaluateEligibility } from "@/lib/eligibility";
import {
  formatGajiRange,
  formatJenisFormasi,
  formatJenjangLabel,
  formatNumberID,
  getMonogram,
  toTitleCaseJabatan,
} from "@/lib/format";
import type {
  BannerCakupan,
  FormasiCardItem,
  FormasiDetail,
  InstansiItem,
  UserProfile,
} from "@/lib/types";
import { CoverageBanner } from "./CoverageBanner";
import { FormasiDossierPanel } from "./FormasiDossierPanel";
import { ProdiAutocomplete } from "./ProdiAutocomplete";
import { startTopLoader } from "./TopLoadingBar";
import { useAuthModal } from "./AuthModalContext";

const JENJANG_OPTS = [
  { value: "SLTA", label: "SLTA / SMK" },
  { value: "D3", label: "D3" },
  { value: "D4", label: "D4" },
  { value: "S1", label: "S1" },
  { value: "PROFESI", label: "Profesi" },
  { value: "S2", label: "S2" },
];

const JENIS_OPTS = [
  { value: "UMUM", label: "Umum" },
  { value: "LULUSAN TERBAIK", label: "Cumlaude" },
  { value: "PENYANDANG DISABILITAS", label: "Disabilitas" },
  { value: "PUTRA/PUTRI PAPUA", label: "Putra/Putri Papua" },
];

const GAJI_OPTS = [
  { value: 0, label: "Semua rentang" },
  { value: 6_000_000, label: ">= Rp 6 jt" },
  { value: 8_000_000, label: ">= Rp 8 jt" },
  { value: 10_000_000, label: ">= Rp 10 jt" },
];

export interface InitialFilterValues {
  q: string;
  jenjang: string[];
  prodiId: number | null;
  prodiText: string;
  instansiId: number | null;
  sektor: string;
  jenis: string[];
  gajiMin: number;
  usia: string;
  provinsi: string;
  tanpaSyarat: boolean;
  sort: "kuota_desc" | "gaji_desc" | "terbaru" | "jabatan_asc";
}

interface FormasiExplorerClientProps {
  cakupan: BannerCakupan;
  instansiList: InstansiItem[];
  provinsiList: string[];
  initialItems: FormasiCardItem[];
  initialTotal: number;
  initialPage: number;
  initialTotalPages: number;
  initialSelectedDetail: FormasiDetail | null;
  initialFilters: InitialFilterValues;
  initialSavedIds: string[];
  isLoggedIn: boolean;
  profile: UserProfile | null;
}

export function FormasiExplorerClient({
  cakupan,
  instansiList,
  provinsiList,
  initialItems,
  initialTotal,
  initialPage,
  initialTotalPages,
  initialSelectedDetail,
  initialFilters,
  initialSavedIds,
  isLoggedIn,
  profile,
}: FormasiExplorerClientProps) {
  const router = useRouter();
  const { openAuthModal } = useAuthModal();
  const [filters, setFilters] = useState<InitialFilterValues>(initialFilters);
  const [searchInput, setSearchInput] = useState(initialFilters.q);
  const [selectedId, setSelectedId] = useState<string | null>(
    initialSelectedDetail?.id_bkn ?? initialItems[0]?.id_bkn ?? null
  );
  const [selectedDetail, setSelectedDetail] = useState<FormasiDetail | null>(
    initialSelectedDetail
  );
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set(initialSavedIds));
  const [savingId, setSavingId] = useState<string | null>(null);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);
  const [mobileDetailOpen, setMobileDetailOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Sync local filter state when URL navigation completes
  useEffect(() => {
    setFilters(initialFilters);
    setSearchInput(initialFilters.q);
    if (initialSelectedDetail) {
      setSelectedId(initialSelectedDetail.id_bkn);
      setSelectedDetail(initialSelectedDetail);
    } else if (initialItems.length === 0) {
      setSelectedId(null);
      setSelectedDetail(null);
    }
  }, [initialFilters, initialSelectedDetail, initialItems.length]);

  // Freeze background scroll when mobile filter/detail modal is open
  useEffect(() => {
    if (!mobileFilterOpen && !mobileDetailOpen) return;
    const prevOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    document.body.style.overflow = "hidden";
    return () => {
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.body.style.overflow = prevOverflow;
    };
  }, [mobileFilterOpen, mobileDetailOpen]);

  // Close mobile modals on Escape
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setMobileFilterOpen(false);
        setMobileDetailOpen(false);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 2800);
  }

  function pushFilters(next: InitialFilterValues, page = 1) {
    const params = new URLSearchParams();
    if (next.q.trim()) params.set("q", next.q.trim());
    if (next.jenjang.length > 0) params.set("jenjang", next.jenjang.join(","));
    if (next.prodiId) {
      params.set("prodiId", String(next.prodiId));
      if (next.prodiText) params.set("prodi", next.prodiText);
    } else if (next.prodiText.trim()) {
      params.set("prodi", next.prodiText.trim());
    }
    if (next.instansiId) params.set("instansiId", String(next.instansiId));
    if (next.sektor) params.set("sektor", next.sektor);
    if (next.jenis.length > 0) params.set("jenis", next.jenis.join(","));
    if (next.gajiMin > 0) params.set("gajiMin", String(next.gajiMin));
    if (next.usia.trim()) params.set("usia", next.usia.trim());
    if (next.provinsi) params.set("provinsi", next.provinsi);
    if (next.tanpaSyarat) params.set("tanpaSyarat", "1");
    if (next.sort !== "kuota_desc") params.set("sort", next.sort);
    if (page > 1) params.set("page", String(page));

    const qs = params.toString();
    startTopLoader();
    router.push(qs ? `/formasi?${qs}` : "/formasi");
  }

  function toggleArrayFilter(key: "jenjang" | "jenis", value: string) {
    const current = filters[key];
    const updated = current.includes(value)
      ? current.filter((v) => v !== value)
      : [...current, value];
    const next = { ...filters, [key]: updated };
    setFilters(next);
    pushFilters(next, 1);
  }

  function resetAllFilters() {
    const clean: InitialFilterValues = {
      q: "",
      jenjang: [],
      prodiId: null,
      prodiText: "",
      instansiId: null,
      sektor: "",
      jenis: [],
      gajiMin: 0,
      usia: "",
      provinsi: "",
      tanpaSyarat: false,
      sort: "kuota_desc",
    };
    setFilters(clean);
    setSearchInput("");
    startTopLoader();
    router.push("/formasi");
    showToast("Filter direset");
  }

  async function handleSelectCard(idBkn: string) {
    setSelectedId(idBkn);
    if (typeof window !== "undefined" && window.innerWidth < 1280) {
      setMobileDetailOpen(true);
    }
    if (selectedDetail?.id_bkn === idBkn) return;
    setLoadingDetail(true);
    try {
      const res = await fetch(`/api/formasi/${idBkn}`);
      if (res.ok) {
        const data = (await res.json()) as { item: FormasiDetail };
        setSelectedDetail(data.item);
      }
    } finally {
      setLoadingDetail(false);
    }
  }

  async function handleToggleSave(formasiId: string) {
    if (!isLoggedIn) {
      openAuthModal("login");
      return;
    }
    setSavingId(formasiId);
    const alreadySaved = savedIds.has(formasiId);
    try {
      if (alreadySaved) {
        const res = await fetch(`/api/targets?formasiId=${formasiId}`, {
          method: "DELETE",
        });
        if (res.ok) {
          const next = new Set(savedIds);
          next.delete(formasiId);
          setSavedIds(next);
          showToast("Formasi dihapus dari Target Saya");
          router.refresh();
        }
      } else {
        const res = await fetch("/api/targets", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ formasiId }),
        });
        if (res.ok) {
          const next = new Set(savedIds);
          next.add(formasiId);
          setSavedIds(next);
          showToast("Disimpan ke Target Saya & checklist berkas dibuat");
          router.refresh();
        }
      }
    } finally {
      setSavingId(null);
    }
  }

  function handleToggleCompare(formasiId: string) {
    setCompareIds((prev) => {
      if (prev.includes(formasiId)) {
        return prev.filter((id) => id !== formasiId);
      }
      if (prev.length >= 3) {
        showToast("Maksimal 3 formasi untuk dibandingkan");
        return prev;
      }
      return [...prev, formasiId];
    });
  }

  const filterFormContent = (
    <div className="space-y-5">
      <div className="flex items-center justify-between pb-3 border-b border-hairline">
        <span className="font-mono text-xs font-semibold uppercase tracking-wider text-ink">
          Filter Formasi
        </span>
        <button
          type="button"
          onClick={resetAllFilters}
          className="font-mono text-[11px] text-ochre hover:underline font-medium"
        >
          Reset
        </button>
      </div>

      {/* Jenjang */}
      <div>
        <h3 className="font-mono text-[11px] uppercase tracking-wider text-muted mb-2.5">
          Jenjang Pendidikan
        </h3>
        <div className="grid grid-cols-2 gap-1.5 text-xs">
          {JENJANG_OPTS.map((opt) => (
            <label
              key={opt.value}
              className="flex items-center gap-2 py-1 text-secondary hover:text-ink"
            >
              <input
                type="checkbox"
                checked={filters.jenjang.includes(opt.value)}
                onChange={() => toggleArrayFilter("jenjang", opt.value)}
                className="w-4 h-4 rounded accent-[#165B45]"
              />
              <span>{opt.label}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Program Studi Autocomplete */}
      <div>
        <label
          htmlFor="filter-prodi"
          className="block font-mono text-[11px] uppercase tracking-wider text-muted mb-2"
        >
          Program Studi (1.541 Prodi)
        </label>
        <ProdiAutocomplete
          inputId="filter-prodi"
          valueText={filters.prodiText}
          selectedId={filters.prodiId}
          jenjangFilter={filters.jenjang.length === 1 ? filters.jenjang[0] : undefined}
          onSelect={(opt) => {
            const next = {
              ...filters,
              prodiId: opt ? opt.id : null,
              prodiText: opt ? opt.label_bkn : "",
            };
            setFilters(next);
            pushFilters(next, 1);
          }}
          onTextChange={(txt) => setFilters((f) => ({ ...f, prodiText: txt }))}
        />
      </div>

      {/* Instansi */}
      <div>
        <label
          htmlFor="filter-instansi"
          className="block font-mono text-[11px] uppercase tracking-wider text-muted mb-2"
        >
          Instansi ({instansiList.length})
        </label>
        <select
          id="filter-instansi"
          value={filters.instansiId ?? ""}
          onChange={(e) => {
            const next = {
              ...filters,
              instansiId: e.target.value ? Number(e.target.value) : null,
            };
            setFilters(next);
            pushFilters(next, 1);
          }}
          className="w-full px-2.5 py-2 rounded-lg border border-hairline bg-paper/60 text-xs text-ink"
        >
          <option value="">Semua Instansi</option>
          {instansiList.map((inst) => (
            <option key={inst.id} value={inst.id}>
              {inst.nama} ({formatNumberID(inst.total_kuota)})
            </option>
          ))}
        </select>
      </div>

      {/* Jenis Formasi */}
      <div>
        <h3 className="font-mono text-[11px] uppercase tracking-wider text-muted mb-2.5">
          Jenis Formasi
        </h3>
        <div className="space-y-1.5 text-xs">
          {JENIS_OPTS.map((opt) => (
            <label
              key={opt.value}
              className="flex items-center gap-2 py-0.5 text-secondary hover:text-ink"
            >
              <input
                type="checkbox"
                checked={filters.jenis.includes(opt.value)}
                onChange={() => toggleArrayFilter("jenis", opt.value)}
                className="w-4 h-4 rounded accent-[#165B45]"
              />
              <span>{opt.label}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Rentang Gaji */}
      <div>
        <h3 className="font-mono text-[11px] uppercase tracking-wider text-muted mb-2">
          Penghasilan Minimal
        </h3>
        <div className="space-y-1.5 text-xs">
          {GAJI_OPTS.map((opt) => (
            <label
              key={opt.value}
              className="flex items-center gap-2 py-0.5 text-secondary hover:text-ink"
            >
              <input
                type="radio"
                name="gaji-min"
                checked={filters.gajiMin === opt.value}
                onChange={() => {
                  const next = { ...filters, gajiMin: opt.value };
                  setFilters(next);
                  pushFilters(next, 1);
                }}
                className="w-3.5 h-3.5 accent-[#165B45]"
              />
              <span className="font-mono">{opt.label}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Usia & Wilayah */}
      <div className="grid grid-cols-2 gap-2.5">
        <div>
          <label
            htmlFor="filter-usia"
            className="block font-mono text-[10px] uppercase tracking-wider text-muted mb-1.5"
          >
            Usia Kamu
          </label>
          <input
            id="filter-usia"
            type="number"
            min={17}
            max={55}
            placeholder="mis. 25"
            value={filters.usia}
            onChange={(e) => setFilters((f) => ({ ...f, usia: e.target.value }))}
            onBlur={() => pushFilters(filters, 1)}
            className="w-full px-2.5 py-2 rounded-lg border border-hairline bg-paper/60 font-mono text-xs text-ink"
          />
        </div>
        <div>
          <label
            htmlFor="filter-provinsi"
            className="block font-mono text-[10px] uppercase tracking-wider text-muted mb-1.5"
          >
            Wilayah*
          </label>
          <select
            id="filter-provinsi"
            value={filters.provinsi}
            onChange={(e) => {
              const next = { ...filters, provinsi: e.target.value };
              setFilters(next);
              pushFilters(next, 1);
            }}
            className="w-full px-2 py-2 rounded-lg border border-hairline bg-paper/60 text-xs text-ink"
          >
            <option value="">Semua</option>
            {provinsiList.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Syarat Khusus Toggle */}
      <div className="pt-2 border-t border-hairline">
        <label className="flex items-center gap-2 text-xs text-secondary hover:text-ink">
          <input
            type="checkbox"
            checked={filters.tanpaSyarat}
            onChange={(e) => {
              const next = { ...filters, tanpaSyarat: e.target.checked };
              setFilters(next);
              pushFilters(next, 1);
            }}
            className="w-4 h-4 rounded accent-[#165B45]"
          />
          <span>Tanpa syarat khusus tambahan</span>
        </label>
        <p className="text-[10px] text-muted mt-2 leading-relaxed">
          *Pemetaan wilayah sebagian masih dalam verifikasi admin karena data BKN
          berbentuk hierarki unit kerja.
        </p>
      </div>
    </div>
  );

  return (
    <div className="max-w-[1400px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-5">
      {/* FRM-2 Coverage Banner */}
      <CoverageBanner cakupan={cakupan} compact />

      {/* Mobile Filter Trigger Bar */}
      <div className="xl:hidden flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => setMobileFilterOpen(true)}
          className="px-4 py-2.5 min-h-[44px] rounded-lg bg-surface border border-hairline text-sm font-semibold text-ink inline-flex items-center gap-2"
        >
          <SlidersHorizontal className="w-4 h-4 text-pine" aria-hidden="true" />
          <span>Filter Formasi</span>
        </button>
        <span className="font-mono text-xs text-secondary tabular-nums">
          {formatNumberID(initialTotal)} Formasi
        </span>
      </div>

      {/* 3-Column Master-Detail Dossier */}
      <div className="grid grid-cols-1 xl:grid-cols-[248px_1fr_400px] gap-6 items-start">
        {/* LEFT: Sticky Filter Sidebar (Desktop) */}
        <aside className="hidden xl:block bg-surface rounded-xl border border-hairline p-5 sticky top-20 max-h-[calc(100vh-6rem)] overflow-y-auto">
          {filterFormContent}
        </aside>

        {/* CENTER: Search Header + 2-Col Index Cards + Pagination */}
        <section className="space-y-4 min-w-0">
          <div className="bg-surface rounded-xl border border-hairline p-4">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const next = { ...filters, q: searchInput };
                setFilters(next);
                pushFilters(next, 1);
              }}
              className="flex items-center gap-2 pb-3 border-b border-hairline"
            >
              <Search className="w-4 h-4 text-muted shrink-0" aria-hidden="true" />
              <label htmlFor="formasi-search-input" className="sr-only">
                Cari jabatan, instansi, unit kerja, atau program studi
              </label>
              <input
                id="formasi-search-input"
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Cari jabatan, instansi, unit kerja, atau prodi..."
                className="w-full text-sm text-ink placeholder:text-muted focus:outline-none bg-transparent"
              />
              {searchInput && (
                <button
                  type="button"
                  aria-label="Hapus kata kunci pencarian"
                  onClick={() => {
                    setSearchInput("");
                    const next = { ...filters, q: "" };
                    setFilters(next);
                    pushFilters(next, 1);
                  }}
                  className="p-1 text-muted hover:text-ink"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              )}
              <button
                type="submit"
                className="px-3.5 py-1.5 rounded-lg bg-pine hover:bg-pine-hover text-white text-xs font-semibold shrink-0"
              >
                Cari
              </button>
            </form>

            <div className="pt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono font-semibold text-ink tabular-nums">
                  {formatNumberID(initialTotal)} Formasi CPNS
                </span>
                {filters.sektor && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-pine-tint text-pine font-semibold">
                    <span>Sektor: {filters.sektor}</span>
                    <button
                      type="button"
                      aria-label="Hapus filter sektor"
                      onClick={() => {
                        const next = { ...filters, sektor: "" };
                        setFilters(next);
                        pushFilters(next, 1);
                      }}
                    >
                      &times;
                    </button>
                  </span>
                )}
                {filters.prodiText && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-pine-tint text-pine font-semibold">
                    <span>Prodi: {filters.prodiText}</span>
                    <button
                      type="button"
                      aria-label="Hapus filter prodi"
                      onClick={() => {
                        const next = { ...filters, prodiId: null, prodiText: "" };
                        setFilters(next);
                        pushFilters(next, 1);
                      }}
                    >
                      &times;
                    </button>
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2">
                <label htmlFor="sort-formasi" className="sr-only">
                  Urutkan formasi
                </label>
                <select
                  id="sort-formasi"
                  value={filters.sort}
                  onChange={(e) => {
                    const next = {
                      ...filters,
                      sort: e.target.value as InitialFilterValues["sort"],
                    };
                    setFilters(next);
                    pushFilters(next, 1);
                  }}
                  className="px-2.5 py-1 rounded-md border border-hairline bg-paper font-mono text-[11px] text-ink"
                >
                  <option value="kuota_desc">Kuota Terbanyak</option>
                  <option value="gaji_desc">Gaji Tertinggi</option>
                  <option value="terbaru">Terbaru Dirilis</option>
                  <option value="jabatan_asc">Abjad Jabatan (A-Z)</option>
                </select>
              </div>
            </div>
          </div>

          {/* Empty State or Cards Grid */}
          {initialItems.length === 0 ? (
            <div className="bg-surface rounded-xl border border-hairline p-10 text-center">
              <p className="font-bold text-ink mb-1">Formasi tidak ditemukan</p>
              <p className="text-sm text-secondary mb-4">
                Tidak ada penempatan yang cocok dengan kombinasi filter saat ini.
              </p>
              <button
                type="button"
                onClick={resetAllFilters}
                className="px-4 py-2.5 min-h-[44px] rounded-lg bg-pine hover:bg-pine-hover text-white text-xs font-semibold"
              >
                Reset Semua Filter
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {initialItems.map((item) => {
                const isSelected = item.id_bkn === selectedId;
                const isSaved = savedIds.has(item.id_bkn);
                const isCompared = compareIds.includes(item.id_bkn);
                const elig = evaluateEligibility(
                  {
                    jenjang_list: item.jenjang_list,
                    jenis_formasi: item.jenis_formasi,
                    usia_min: item.usia_min,
                    usia_max: item.usia_max,
                    is_butuh_str: item.is_butuh_str,
                    prodi_match: item.prodi_match,
                  },
                  profile
                );

                return (
                  <article
                    key={item.id_bkn}
                    role="button"
                    tabIndex={0}
                    onClick={() => handleSelectCard(item.id_bkn)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        handleSelectCard(item.id_bkn);
                      }
                    }}
                    className={`bg-surface rounded-xl p-4 border transition-colors flex flex-col justify-between ${
                      isSelected
                        ? "border-pine ring-1 ring-pine bg-pine-tint/25"
                        : "border-hairline hover:border-pine/60"
                    }`}
                  >
                    <div>
                      {/* Row 1: Monogram + Bookmark */}
                      <div className="flex items-start justify-between gap-2 mb-3">
                        <div className="w-9 h-9 rounded-lg bg-stone text-ink font-mono text-xs font-bold flex items-center justify-center shrink-0">
                          {getMonogram(item.instansi_nama)}
                        </div>
                        <button
                          type="button"
                          disabled={savingId === item.id_bkn}
                          aria-label={
                            isSaved
                              ? `Hapus ${item.jabatan} dari target`
                              : `Simpan ${item.jabatan} ke target`
                          }
                          onClick={(e) => {
                            e.stopPropagation();
                            handleToggleSave(item.id_bkn);
                          }}
                          className={`p-2 min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg border transition-colors ${
                            isSaved
                              ? "bg-pine border-pine text-white"
                              : "bg-surface border-hairline text-muted hover:text-pine hover:border-pine"
                          }`}
                        >
                          <Bookmark
                            className={`w-3.5 h-3.5 ${isSaved ? "fill-current" : ""}`}
                            aria-hidden="true"
                          />
                        </button>
                      </div>

                      {/* Row 2: Instansi + Jabatan */}
                      <p className="text-xs text-secondary truncate mb-0.5">
                        {item.instansi_nama}
                      </p>
                      <h3 className="font-semibold text-[15px] text-ink leading-snug mb-1 line-clamp-2">
                        {toTitleCaseJabatan(item.jabatan)}
                      </h3>
                      {item.unit_penempatan && (
                        <p className="text-[11px] text-muted truncate mb-3">
                          {item.unit_penempatan}
                        </p>
                      )}

                      {/* Row 3: Clean Mono Metadata Line */}
                      <div className="font-mono text-xs text-secondary tabular-nums pb-3 border-b border-hairline">
                        <span className="text-ink font-semibold">
                          {formatGajiRange(item.gaji_min, item.gaji_max)}
                        </span>
                        <span className="mx-1 text-muted">·</span>
                        <span>Kuota {formatNumberID(item.kuota)}</span>
                        <span className="mx-1 text-muted">·</span>
                        <span>
                          {item.jenjang_list
                            .slice(0, 2)
                            .map(formatJenjangLabel)
                            .join("/")}
                        </span>
                      </div>
                    </div>

                    {/* Row 4: Eligibility / Status Dot + Compare Checkbox */}
                    <div className="pt-3 flex items-center justify-between gap-2 text-xs">
                      {profile ? (
                        <span
                          className={`inline-flex items-center gap-1.5 font-medium truncate ${
                            elig.status === "COCOK"
                              ? "text-pine"
                              : elig.status === "TIDAK_COCOK"
                                ? "text-crimson"
                                : "text-secondary"
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                              elig.status === "COCOK"
                                ? "bg-pine"
                                : elig.status === "TIDAK_COCOK"
                                  ? "bg-crimson"
                                  : "bg-muted"
                            }`}
                          />
                          <span className="truncate">{elig.label}</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 font-medium text-secondary">
                          <span className="w-1.5 h-1.5 rounded-full bg-pine" />
                          <span>{formatJenisFormasi(item.jenis_formasi)}</span>
                        </span>
                      )}

                      <label
                        onClick={(e) => e.stopPropagation()}
                        className="inline-flex items-center gap-1.5 text-secondary hover:text-ink select-none shrink-0"
                      >
                        <input
                          type="checkbox"
                          checked={isCompared}
                          onChange={() => handleToggleCompare(item.id_bkn)}
                          className="w-3.5 h-3.5 rounded accent-[#165B45]"
                        />
                        <span>Bandingkan</span>
                      </label>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {/* Pagination */}
          {initialTotalPages > 1 && (
            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                disabled={initialPage <= 1}
                onClick={() => pushFilters(filters, initialPage - 1)}
                className="px-3.5 py-2 min-h-[44px] rounded-lg border border-hairline bg-surface hover:bg-stone disabled:opacity-40 text-xs font-semibold text-ink inline-flex items-center gap-1"
              >
                <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                <span>Sebelumnya</span>
              </button>
              <span className="font-mono text-xs text-secondary tabular-nums">
                Halaman {initialPage} dari {initialTotalPages}
              </span>
              <button
                type="button"
                disabled={initialPage >= initialTotalPages}
                onClick={() => pushFilters(filters, initialPage + 1)}
                className="px-3.5 py-2 min-h-[44px] rounded-lg border border-hairline bg-surface hover:bg-stone disabled:opacity-40 text-xs font-semibold text-ink inline-flex items-center gap-1"
              >
                <span>Berikutnya</span>
                <ChevronRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          )}
        </section>

        {/* RIGHT: Sticky Dossier Panel (Desktop) */}
        <aside className="hidden xl:block bg-surface rounded-xl border border-hairline sticky top-20 max-h-[calc(100vh-6rem)] overflow-y-auto">
          <FormasiDossierPanel
            item={selectedDetail}
            loading={loadingDetail}
            isSaved={selectedDetail ? savedIds.has(selectedDetail.id_bkn) : false}
            saving={savingId === selectedDetail?.id_bkn}
            profile={profile}
            onToggleSave={handleToggleSave}
          />
        </aside>
      </div>

      {/* Mobile Filter Drawer */}
      {mobileFilterOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Filter formasi"
          className="fixed inset-0 z-50 xl:hidden bg-ink/45 backdrop-blur-[2px] flex justify-start"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMobileFilterOpen(false);
          }}
        >
          <div className="bg-surface w-80 max-w-[88vw] h-full p-5 overflow-y-auto border-r border-hairline flex flex-col">
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-hairline">
              <span className="font-bold text-ink">Filter Formasi</span>
              <button
                type="button"
                aria-label="Tutup filter"
                onClick={() => setMobileFilterOpen(false)}
                className="p-2 rounded-lg text-secondary hover:bg-stone"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
            <div className="flex-1">{filterFormContent}</div>
            <button
              type="button"
              onClick={() => setMobileFilterOpen(false)}
              className="mt-6 w-full py-2.5 min-h-[44px] rounded-lg bg-pine text-white text-sm font-semibold"
            >
              Lihat Hasil ({formatNumberID(initialTotal)})
            </button>
          </div>
        </div>
      )}

      {/* Mobile Dossier Slide-Over */}
      {mobileDetailOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Dossier formasi"
          className="fixed inset-0 z-50 xl:hidden bg-ink/45 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMobileDetailOpen(false);
          }}
        >
          <div className="bg-surface w-full sm:max-w-lg max-h-[88vh] rounded-t-2xl sm:rounded-xl border border-hairline overflow-y-auto">
            <div className="sticky top-0 z-10 bg-surface/95 backdrop-blur px-5 py-3 border-b border-hairline flex items-center justify-between">
              <span className="font-mono text-[11px] uppercase tracking-wider text-muted font-semibold">
                Dossier Formasi
              </span>
              <button
                type="button"
                aria-label="Tutup dossier"
                onClick={() => setMobileDetailOpen(false)}
                className="p-2 rounded-lg text-secondary hover:bg-stone"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
            <FormasiDossierPanel
              item={selectedDetail}
              loading={loadingDetail}
              isSaved={selectedDetail ? savedIds.has(selectedDetail.id_bkn) : false}
              saving={savingId === selectedDetail?.id_bkn}
              profile={profile}
              onToggleSave={handleToggleSave}
            />
          </div>
        </div>
      )}

      {/* Floating Compare Bar (FRM-6) */}
      {compareIds.length > 0 && (
        <div className="fixed bottom-16 md:bottom-6 left-1/2 -translate-x-1/2 z-40 w-[92%] max-w-xl bg-ink text-white rounded-xl px-4 py-3 border border-white/10 shadow-[0_16px_40px_rgba(22,22,20,0.22)] flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <span className="px-2 py-0.5 rounded bg-pine text-white font-mono text-xs font-bold shrink-0 tabular-nums">
              {compareIds.length}/3
            </span>
            <span className="text-xs sm:text-sm text-stone truncate">
              {compareIds.length >= 2
                ? `${compareIds.length} formasi siap dibandingkan`
                : "Pilih minimal 1 formasi lagi untuk bandingkan"}
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setCompareIds([])}
              className="px-2.5 py-1.5 rounded-md text-xs text-muted hover:text-white transition-colors"
            >
              Batal
            </button>
            {compareIds.length >= 2 ? (
              <Link
                href={`/formasi/bandingkan?ids=${compareIds.join(",")}`}
                className="px-3.5 py-1.5 rounded-lg bg-pine hover:bg-pine-hover text-white text-xs sm:text-sm font-semibold transition-colors"
              >
                Bandingkan
              </Link>
            ) : (
              <button
                type="button"
                disabled
                className="px-3.5 py-1.5 rounded-lg bg-pine/40 text-white/70 text-xs sm:text-sm font-semibold"
              >
                Bandingkan
              </button>
            )}
          </div>
        </div>
      )}

      {/* Toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 md:bottom-6 right-5 z-50 bg-ink text-white px-4 py-2.5 rounded-lg border border-white/10 shadow-[0_12px_32px_rgba(22,22,20,0.2)] text-xs sm:text-sm font-medium flex items-center gap-2"
        >
          <span className="w-2 h-2 rounded-full bg-pine" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}

