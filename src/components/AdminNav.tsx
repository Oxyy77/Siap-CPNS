"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function AdminNav({ openReports }: { openReports?: number }) {
  const pathname = usePathname();
  const tabs = [
    { href: "/admin", label: "Sync BKN, CSV & Pemetaan" },
    { href: "/admin/soal", label: "Bank Soal & Laporan", badge: openReports },
    { href: "/admin/konfigurasi", label: "Passing Grade & Jadwal" },
  ];

  return (
    <nav
      aria-label="Navigasi panel admin"
      className="flex flex-wrap items-center gap-2 pb-5 border-b border-hairline"
    >
      {tabs.map((tab) => {
        const active = pathname === tab.href;
        return (
          <Link
            key={tab.href}
            href={tab.href}
            className={`px-4 py-2 min-h-[40px] rounded-lg border text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors ${
              active
                ? "bg-pine text-white border-pine"
                : "bg-surface border-hairline text-secondary hover:text-ink hover:border-pine"
            }`}
          >
            <span>{tab.label}</span>
            {typeof tab.badge === "number" && tab.badge > 0 && (
              <span
                className={`px-1.5 py-0.5 rounded font-mono text-[10px] font-bold ${
                  active ? "bg-white/20 text-white" : "bg-ochre-tint text-ochre"
                }`}
              >
                {tab.badge}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}

