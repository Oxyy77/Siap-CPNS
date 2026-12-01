import Link from "next/link";
import { redirect } from "next/navigation";
import { Plus } from "lucide-react";
import { TargetLedgerClient } from "@/components/TargetLedgerClient";
import { getSession } from "@/lib/auth";
import { getUserSavedFormasiWithChecklist } from "@/lib/queries/targets";

export const metadata = {
  title: "Target Formasi & Checklist Berkas Anti-TMS",
};

export const dynamic = "force-dynamic";

export default async function TargetPage() {
  const session = await getSession();
  if (!session) redirect("/login?next=/target");

  const targets = await getUserSavedFormasiWithChecklist(session.id);

  return (
    <div className="max-w-[1140px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-hairline">
        <div>
          <span className="font-mono text-[11px] uppercase tracking-widest text-pine font-semibold">
            DOC-1 &amp; DOC-2 · Persiapan Administrasi Anti-TMS
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold text-ink tracking-tight mt-1">
            Target Formasi &amp;{" "}
            <span className="font-serif italic font-normal text-pine">
              Checklist Berkas
            </span>
          </h1>
          <p className="text-sm text-secondary mt-1">
            Otomatis menggabungkan dokumen wajib universal 2026 dengan syarat khusus dari
            masing-masing penempatan BKN yang kamu simpan.
          </p>
        </div>
        <Link
          href="/formasi"
          className="px-4 py-2.5 min-h-[44px] rounded-lg bg-surface border border-hairline hover:border-pine text-ink text-sm font-semibold inline-flex items-center gap-2 self-start sm:self-auto transition-colors"
        >
          <Plus className="w-4 h-4 text-pine" aria-hidden="true" />
          <span>Tambah Target</span>
        </Link>
      </div>

      <TargetLedgerClient initialTargets={targets} />
    </div>
  );
}

