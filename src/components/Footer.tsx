import Link from "next/link";
import { ExternalLink } from "lucide-react";

export function Footer() {
  return (
    <footer className="mt-auto border-t border-hairline bg-paper">
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-hairline">
          <div className="flex items-center gap-2.5">
            <img
              src="/logos/logo.svg"
              alt=""
              width={18}
              height={24}
              className="h-6 w-auto shrink-0"
            />
            <span className="font-bold text-sm text-ink">Siap CPNS &apos;26</span>
            <span className="font-mono text-[11px] text-muted">
              · Persiapan Independen CPNS 2026
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-secondary">
            <Link href="/formasi" className="hover:text-pine transition-colors">
              Eksplorasi Formasi
            </Link>
            <Link href="/formasi/terbaru" className="hover:text-pine transition-colors">
              Radar Formasi Baru
            </Link>
            <Link href="/info/jadwal" className="hover:text-pine transition-colors">
              Jadwal & Anti-Hoaks
            </Link>
            <Link href="/info/simulator-pg" className="hover:text-pine transition-colors">
              Simulator Passing Grade
            </Link>
            <Link href="/tryout-mini" className="hover:text-pine transition-colors">
              Mini Tryout Tamu
            </Link>
          </div>
        </div>

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 text-xs text-secondary leading-relaxed">
          <p className="max-w-3xl">
            <strong className="text-ink">Penafian Resmi:</strong> Siap CPNS adalah
            platform persiapan independen, bukan portal resmi pemerintah, BKN, maupun
            KemenPANRB. Kami tidak pernah meminta NIK, foto KTP, atau kata sandi SSCASN,
            dan hasil simulasi tidak menjamin kelulusan. Seluruh pendaftaran resmi hanya
            dilakukan di{" "}
            <a
              href="https://sscasn.bkn.go.id"
              target="_blank"
              rel="noopener noreferrer"
              className="text-pine font-semibold underline inline-flex items-center gap-0.5"
            >
              sscasn.bkn.go.id
              <ExternalLink className="w-3 h-3" aria-hidden="true" />
            </a>
            .
          </p>
          <p className="font-mono text-[11px] text-muted shrink-0">
            Kepatuhan UU PDP · Data Formasi Bersumber BKN
          </p>
        </div>
      </div>
    </footer>
  );
}

