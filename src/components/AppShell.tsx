"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bookmark,
  Home,
  LayoutDashboard,
  LogOut,
  MonitorPlay,
  Search,
  ShieldCheck,
  User,
} from "lucide-react";
import { useState } from "react";
import type { UserSession } from "@/lib/types";
import { AuthModalProvider, useAuthModal } from "./AuthModalContext";
import { Footer } from "./Footer";
import { TopLoadingBar } from "./TopLoadingBar";

interface AppShellProps {
  user: UserSession | null;
  initialSavedCount: number;
  children: React.ReactNode;
}

export function AppShell(props: AppShellProps) {
  return (
    <AuthModalProvider>
      <TopLoadingBar />
      <AppShellInner {...props} />
    </AuthModalProvider>
  );
}

function AppShellInner({ user, initialSavedCount, children }: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { openAuthModal } = useAuthModal();
  const [loggingOut, setLoggingOut] = useState(false);

  // Hide global masthead & mobile bottom nav in CAT Paper-Sheet Focus Mode
  const isFocusMode =
    /^\/simulasi\/[^/]+$/.test(pathname) ||
    /^\/tryout-mini\/[^/]+$/.test(pathname) ||
    /^\/latihan\/sesi\/[^/]+$/.test(pathname) ||
    pathname === "/login";

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/");
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  }

  const navItems = [
    {
      href: "/formasi",
      label: "Formasi",
      match: (p: string) =>
        p === "/formasi" ||
        (p.startsWith("/formasi/") && !p.startsWith("/formasi/terbaru")),
    },
    {
      href: "/formasi/terbaru",
      label: "Radar Baru",
      match: (p: string) => p.startsWith("/formasi/terbaru"),
    },
    {
      href: user ? "/simulasi" : "/tryout-mini",
      label: "Simulasi CAT",
      match: (p: string) =>
        p.startsWith("/simulasi") ||
        p.startsWith("/tryout-mini") ||
        p.startsWith("/latihan"),
    },
    {
      href: "/info/jadwal",
      label: "Jadwal & PG",
      match: (p: string) => p.startsWith("/info/"),
    },
    ...(user
      ? [
          {
            href: "/target",
            label: "Target",
            badge: initialSavedCount,
            match: (p: string) => p.startsWith("/target"),
          },
          {
            href: "/dashboard",
            label: "Dashboard",
            match: (p: string) => p.startsWith("/dashboard"),
          },
        ]
      : []),
  ];

  if (isFocusMode) {
    return <div className="min-h-screen flex flex-col">{children}</div>;
  }

  const initials = (user?.name || user?.email || "CP").slice(0, 2).toUpperCase();

  return (
    <div className="min-h-screen flex flex-col pb-16 md:pb-0">
      {/* Minimal Editorial Masthead */}
      <header className="sticky top-0 z-40 bg-paper/95 backdrop-blur-md border-b border-hairline">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2.5 group shrink-0">
            <img
              src="/logos/logo.svg"
              alt=""
              width={21}
              height={28}
              className="h-7 w-auto shrink-0 transition-transform duration-150 group-hover:scale-[1.03]"
            />
            <span className="flex items-baseline gap-1.5">
              <span className="font-bold text-base tracking-tight text-ink">
                Siap CPNS
              </span>
              <span className="font-mono text-[11px] font-medium text-muted">
                &apos;26
              </span>
            </span>
          </Link>

          <nav
            aria-label="Navigasi utama"
            className="hidden md:flex items-center gap-6 h-full"
          >
            {navItems.map((item) => {
              const active = item.match(pathname);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`h-full px-1 text-sm border-b-2 transition-colors flex items-center gap-1.5 ${
                    active
                      ? "border-pine text-ink font-semibold"
                      : "border-transparent text-secondary hover:text-ink font-medium"
                  }`}
                >
                  <span>{item.label}</span>
                  {"badge" in item && typeof item.badge === "number" && (
                    <span className="px-1.5 py-0.5 rounded bg-stone text-ink font-mono text-[11px] font-semibold tabular-nums">
                      {item.badge}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            {user ? (
              <>
                {user.role === "ADMIN" && (
                  <Link
                    href="/admin"
                    className={`hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition-colors ${
                      pathname.startsWith("/admin")
                        ? "bg-pine text-white border-pine"
                        : "bg-surface border-hairline text-ink hover:border-pine"
                    }`}
                  >
                    <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Admin</span>
                  </Link>
                )}
                <Link
                  href="/profil"
                  className="inline-flex items-center gap-2 px-2.5 py-1.5 min-h-[36px] rounded-lg bg-surface border border-hairline hover:border-pine transition-colors"
                  title="Profil Kelayakan"
                >
                  <span className="w-6 h-6 rounded bg-pine-tint text-pine font-mono text-[11px] font-bold flex items-center justify-center">
                    {initials}
                  </span>
                  <span className="text-xs font-semibold text-ink hidden sm:inline max-w-[120px] truncate">
                    {user.name || user.email.split("@")[0]}
                  </span>
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  disabled={loggingOut}
                  aria-label="Keluar dari akun"
                  title="Keluar"
                  className="p-2 min-w-[36px] min-h-[36px] rounded-lg text-secondary hover:text-crimson hover:bg-crimson-tint transition-colors flex items-center justify-center"
                >
                  <LogOut className="w-4 h-4" aria-hidden="true" />
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => openAuthModal("login", "/dashboard")}
                  className="px-3 py-1.5 min-h-[36px] text-xs sm:text-sm font-semibold text-secondary hover:text-ink transition-colors"
                >
                  Masuk
                </button>
                <button
                  type="button"
                  onClick={() => openAuthModal("register", "/dashboard")}
                  className="px-3.5 py-2 min-h-[36px] rounded-lg bg-ink hover:bg-pine text-white text-xs sm:text-sm font-semibold transition-colors"
                >
                  Daftar Gratis
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 flex flex-col">{children}</main>

      <Footer />

      {/* Mobile Bottom Tab Bar */}
      <nav
        aria-label="Navigasi mobile"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-surface border-t border-hairline px-2 py-1 flex justify-around"
      >
        <Link
          href={user ? "/dashboard" : "/"}
          className={`flex flex-col items-center justify-center gap-0.5 min-h-[44px] min-w-[56px] px-2 rounded-md text-[11px] font-semibold ${
            pathname === "/" || pathname.startsWith("/dashboard")
              ? "text-pine bg-pine-tint"
              : "text-secondary"
          }`}
        >
          {user ? (
            <LayoutDashboard className="w-4 h-4" aria-hidden="true" />
          ) : (
            <Home className="w-4 h-4" aria-hidden="true" />
          )}
          <span>Beranda</span>
        </Link>

        <Link
          href="/formasi"
          className={`flex flex-col items-center justify-center gap-0.5 min-h-[44px] min-w-[56px] px-2 rounded-md text-[11px] font-semibold ${
            pathname.startsWith("/formasi")
              ? "text-pine bg-pine-tint"
              : "text-secondary"
          }`}
        >
          <Search className="w-4 h-4" aria-hidden="true" />
          <span>Formasi</span>
        </Link>

        <Link
          href={user ? "/target" : "/info/jadwal"}
          className={`relative flex flex-col items-center justify-center gap-0.5 min-h-[44px] min-w-[56px] px-2 rounded-md text-[11px] font-semibold ${
            pathname.startsWith("/target") || pathname.startsWith("/info")
              ? "text-pine bg-pine-tint"
              : "text-secondary"
          }`}
        >
          <Bookmark className="w-4 h-4" aria-hidden="true" />
          <span>{user ? "Target" : "Jadwal"}</span>
          {user && initialSavedCount > 0 && (
            <span className="absolute top-0.5 right-1 px-1 rounded bg-pine text-white font-mono text-[9px] font-bold">
              {initialSavedCount}
            </span>
          )}
        </Link>

        <Link
          href={user ? "/simulasi" : "/tryout-mini"}
          className={`flex flex-col items-center justify-center gap-0.5 min-h-[44px] min-w-[56px] px-2 rounded-md text-[11px] font-semibold ${
            pathname.startsWith("/simulasi") ||
            pathname.startsWith("/tryout-mini") ||
            pathname.startsWith("/latihan")
              ? "text-pine bg-pine-tint"
              : "text-secondary"
          }`}
        >
          <MonitorPlay className="w-4 h-4" aria-hidden="true" />
          <span>CAT</span>
        </Link>

        {user && (
          <Link
            href="/profil"
            className={`flex flex-col items-center justify-center gap-0.5 min-h-[44px] min-w-[52px] px-2 rounded-md text-[11px] font-semibold ${
              pathname.startsWith("/profil")
                ? "text-pine bg-pine-tint"
                : "text-secondary"
            }`}
          >
            <User className="w-4 h-4" aria-hidden="true" />
            <span>Profil</span>
          </Link>
        )}
      </nav>
    </div>
  );
}
