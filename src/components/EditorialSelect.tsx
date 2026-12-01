"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown, Search } from "lucide-react";

export interface EditorialSelectOption {
  value: string;
  label: string;
  meta?: string;
}

interface EditorialSelectProps {
  id?: string;
  ariaLabel?: string;
  value: string;
  onChange: (value: string) => void;
  options: EditorialSelectOption[];
  placeholder?: string;
  searchable?: boolean;
  size?: "sm" | "md";
  align?: "left" | "right";
  className?: string;
  disabled?: boolean;
}

interface MenuCoords {
  top: number;
  left: number;
  width: number;
  maxHeight: number;
  openUp: boolean;
}

export function EditorialSelect({
  id,
  ariaLabel,
  value,
  onChange,
  options,
  placeholder = "Pilih opsi...",
  searchable,
  size = "md",
  align = "left",
  className = "",
  disabled = false,
}: EditorialSelectProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [highlightIdx, setHighlightIdx] = useState(0);
  const [coords, setCoords] = useState<MenuCoords | null>(null);

  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const showSearch = searchable ?? options.length >= 8;

  const selectedOption = useMemo(
    () => options.find((o) => o.value === value) ?? null,
    [options, value]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter(
      (o) =>
        o.label.toLowerCase().includes(q) ||
        (o.meta && o.meta.toLowerCase().includes(q))
    );
  }, [options, query]);

  const computeCoords = useCallback(() => {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const margin = 8;

    const desiredWidth = showSearch ? Math.max(rect.width, 280) : Math.max(rect.width, 180);
    const width = Math.min(desiredWidth, vw - margin * 2, 340);

    let left = align === "right" ? rect.right - width : rect.left;
    if (left + width > vw - margin) left = vw - margin - width;
    if (left < margin) left = margin;

    const spaceBelow = vh - rect.bottom - margin;
    const spaceAbove = rect.top - margin;
    const openUp = spaceBelow < 240 && spaceAbove > spaceBelow;
    const availableHeight = openUp ? spaceAbove : spaceBelow;
    const maxHeight = Math.max(140, Math.min(300, availableHeight - 8));

    setCoords({
      top: openUp ? rect.top - 4 : rect.bottom + 4,
      left,
      width,
      maxHeight,
      openUp,
    });
  }, [align, showSearch]);

  useLayoutEffect(() => {
    if (!open) return;
    computeCoords();
  }, [open, computeCoords]);

  useEffect(() => {
    if (!open) return;

    function onOutside(e: MouseEvent) {
      const target = e.target as Node;
      if (triggerRef.current?.contains(target)) return;
      if (menuRef.current?.contains(target)) return;
      setOpen(false);
    }

    function onViewportChange(e: Event) {
      // Allow scrolling inside the dropdown list itself without closing/jumping
      if (menuRef.current && e.target instanceof Node && menuRef.current.contains(e.target)) {
        return;
      }
      computeCoords();
    }

    document.addEventListener("mousedown", onOutside);
    window.addEventListener("resize", onViewportChange);
    window.addEventListener("scroll", onViewportChange, true);
    return () => {
      document.removeEventListener("mousedown", onOutside);
      window.removeEventListener("resize", onViewportChange);
      window.removeEventListener("scroll", onViewportChange, true);
    };
  }, [open, computeCoords]);

  useEffect(() => {
    if (open) {
      setQuery("");
      const activeIdx = options.findIndex((o) => o.value === value);
      setHighlightIdx(activeIdx >= 0 ? activeIdx : 0);
      if (showSearch) {
        setTimeout(
          () => searchInputRef.current?.focus({ preventScroll: true }),
          10
        );
      }
    }
  }, [open, options, value, showSearch]);

  function handleSelect(val: string) {
    onChange(val);
    setOpen(false);
    triggerRef.current?.focus();
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (disabled) return;
    if (!open) {
      if (e.key === "Enter" || e.key === " " || e.key === "ArrowDown") {
        e.preventDefault();
        setOpen(true);
      }
      return;
    }

    if (e.key === "Escape") {
      e.preventDefault();
      setOpen(false);
      triggerRef.current?.focus();
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      setHighlightIdx((i) => Math.min(filtered.length - 1, i + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHighlightIdx((i) => Math.max(0, i - 1));
    } else if (e.key === "Enter" && filtered[highlightIdx]) {
      e.preventDefault();
      handleSelect(filtered[highlightIdx].value);
    }
  }

  const sizeCls =
    size === "sm"
      ? "px-2.5 py-2 text-xs min-h-[36px]"
      : "px-3.5 py-2.5 text-sm min-h-[42px]";

  const popover =
    open && coords && typeof document !== "undefined"
      ? createPortal(
          <div
            ref={menuRef}
            role="listbox"
            onKeyDown={handleKeyDown}
            style={{
              position: "fixed",
              zIndex: 9999,
              top: coords.top,
              left: coords.left,
              width: coords.width,
              transform: coords.openUp ? "translateY(-100%)" : undefined,
            }}
            className="bg-surface rounded-lg border border-hairline shadow-[0_16px_40px_rgba(22,22,20,0.16)] overflow-hidden"
          >
            {showSearch && (
              <div className="p-2 border-b border-hairline bg-paper/60">
                <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-hairline bg-surface focus-within:border-pine">
                  <Search className="w-3.5 h-3.5 text-muted shrink-0" aria-hidden="true" />
                  <input
                    ref={searchInputRef}
                    type="text"
                    value={query}
                    onChange={(e) => {
                      setQuery(e.target.value);
                      setHighlightIdx(0);
                    }}
                    placeholder="Cari opsi..."
                    className="w-full text-xs text-ink placeholder:text-muted bg-transparent focus:outline-none"
                  />
                </div>
              </div>
            )}

            <div
              style={{ maxHeight: coords.maxHeight - (showSearch ? 52 : 0) }}
              className="overflow-y-auto divide-y divide-hairline"
            >
              {filtered.length === 0 ? (
                <div className="px-3 py-3 text-xs text-muted text-center">
                  Opsi tidak ditemukan.
                </div>
              ) : (
                filtered.map((opt, idx) => {
                  const isSelected = opt.value === value;
                  const isHighlighted = idx === highlightIdx;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      onMouseEnter={() => setHighlightIdx(idx)}
                      onClick={() => handleSelect(opt.value)}
                      className={`w-full text-left px-3 py-2.5 text-xs transition-colors flex items-center justify-between gap-2.5 ${
                        isSelected
                          ? "bg-pine-tint text-pine font-semibold"
                          : isHighlighted
                            ? "bg-pine-tint/50 text-ink"
                            : "text-ink hover:bg-pine-tint/50"
                      }`}
                    >
                      <span className="min-w-0 truncate">{opt.label}</span>
                      <span className="inline-flex items-center gap-1.5 shrink-0">
                        {opt.meta && (
                          <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-stone text-secondary tabular-nums">
                            {opt.meta}
                          </span>
                        )}
                        {isSelected && (
                          <Check className="w-3.5 h-3.5 text-pine" aria-hidden="true" />
                        )}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </div>,
          document.body
        )
      : null;

  return (
    <div className={`relative ${className}`} onKeyDown={handleKeyDown}>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        disabled={disabled}
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className={`w-full rounded-lg border bg-paper/60 text-left flex items-center justify-between gap-2 transition-colors disabled:opacity-50 ${sizeCls} ${
          open
            ? "border-pine bg-surface ring-1 ring-pine/20"
            : "border-hairline hover:border-pine/60"
        }`}
      >
        <span
          className={`min-w-0 truncate ${
            selectedOption ? "text-ink font-medium" : "text-muted"
          }`}
        >
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <ChevronDown
          className={`w-3.5 h-3.5 text-muted shrink-0 transition-transform duration-150 ${
            open ? "rotate-180 text-pine" : ""
          }`}
          aria-hidden="true"
        />
      </button>

      {popover}
    </div>
  );
}
