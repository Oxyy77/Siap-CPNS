import Link from "next/link";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { CoverageBanner } from "@/components/CoverageBanner";
import { InstansiLogo } from "@/components/InstansiLogo";
import { SaveTargetButton } from "@/components/SaveTargetButton";
import { getSession } from "@/lib/auth";
import {
  formatGajiRange,
  formatJenisFormasi,
  formatJenjangLabel,
  formatNumberID,
  toTitleCaseJabatan,
} from "@/lib/format";
import { getBannerCakupan, getFormasiByIds } from "@/lib/queries/formasi";
import { getUserSavedFormasiIds } from "@/lib/queries/targets";

export const metadata = {
  title: "Bandingkan Formasi CPNS 2026",
};

export const dynamic = "force-dynamic";

export default async function BandingkanFormasiPage({
  searchParams,
}: {
  searchParams: Promise<{ ids?: string }>;
}) {
  const { ids } = await searchParams;
  const idList = (ids ?? "")
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean);

  const [items, cakupan, session] = await Promise.all([
    getFormasiByIds(idList),
    getBannerCakupan(),
    getSession(),
  ]);

  const savedIds = session ? await getUserSavedFormasiIds(session.id) : [];

  return (
    <div className="max-w-[1300px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-5 border-b border-hairline">
        <div>
          <Link
            href="/formasi"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-secondary hover:text-pine mb-2"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Kembali ke Eksplorasi Formasi</span>
          </Link>
          <h1 className="text-2xl sm:text-3xl font-bold text-ink tracking-tight">
            Komparasi{" "}
            <span className="font-serif italic font-normal text-pine">
              Formasi Berdampingan
            </span>
          </h1>
        </div>
      </div>

      <CoverageBanner cakupan={cakupan} compact />

      {items.length < 2 ? (
        <div className="bg-surface rounded-xl border border-hairline p-10 text-center">
          <p className="font-bold text-ink text-lg mb-1">
            Pilih minimal 2 formasi untuk dibandingkan
          </p>
          <p className="text-sm text-secondary mb-5">
            Centang kotak &quot;Bandingkan&quot; pada 2 hingga 3 kartu di halaman Eksplorasi
            Formasi.
          </p>
          <Link
            href="/formasi"
            className="inline-flex items-center justify-center px-5 py-2.5 min-h-[44px] rounded-lg bg-pine hover:bg-pine-hover text-white text-sm font-semibold"
          >
            Pilih Formasi
          </Link>
        </div>
      ) : (
        <div className="bg-surface rounded-xl border border-hairline overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-hairline bg-paper">
                <th className="py-4 px-5 font-mono text-[11px] uppercase tracking-wider text-muted w-44">
                  Parameter
                </th>
                {items.map((it) => (
                  <th key={it.id_bkn} className="py-4 px-5 min-w-[240px] align-top">
                    <div className="flex items-start gap-2.5">
                      <InstansiLogo instansiNama={it.instansi_nama} size="sm" />
                      <div className="min-w-0">
                        <div className="text-xs font-medium text-pine">
                          {it.instansi_nama}
                        </div>
                        <Link
                          href={`/formasi/${it.id_bkn}`}
                          className="font-bold text-ink hover:text-pine mt-0.5 block leading-snug"
                        >
                          {toTitleCaseJabatan(it.jabatan)}
                        </Link>
                      </div>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline">
              <tr>
                <td className="py-3.5 px-5 font-mono text-xs text-muted">
                  Rentang Gaji
                </td>
                {items.map((it) => (
                  <td
                    key={it.id_bkn}
                    className="py-3.5 px-5 font-mono font-bold text-ink tabular-nums"
                  >
                    {formatGajiRange(it.gaji_min, it.gaji_max)}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3.5 px-5 font-mono text-xs text-muted">Kuota</td>
                {items.map((it) => (
                  <td
                    key={it.id_bkn}
                    className="py-3.5 px-5 font-mono font-semibold text-ink tabular-nums"
                  >
                    {formatNumberID(it.kuota)} Orang
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3.5 px-5 font-mono text-xs text-muted">
                  Jenjang &amp; Jenis
                </td>
                {items.map((it) => (
                  <td key={it.id_bkn} className="py-3.5 px-5 text-secondary">
                    {it.jenjang_list.map(formatJenjangLabel).join(", ")} ·{" "}
                    {formatJenisFormasi(it.jenis_formasi)}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3.5 px-5 font-mono text-xs text-muted">
                  Batas Usia
                </td>
                {items.map((it) => (
                  <td
                    key={it.id_bkn}
                    className="py-3.5 px-5 font-mono text-ink tabular-nums"
                  >
                    {it.usia_min ?? 18}–{it.usia_max ?? 35} Tahun
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3.5 px-5 font-mono text-xs text-muted">
                  Unit Penempatan
                </td>
                {items.map((it) => (
                  <td key={it.id_bkn} className="py-3.5 px-5 text-xs text-secondary">
                    {it.unit_penempatan || it.hierarki[it.hierarki.length - 1]}
                    {it.provinsi && (
                      <span className="block font-mono text-[11px] text-pine mt-1">
                        Wilayah: {it.provinsi}
                      </span>
                    )}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3.5 px-5 font-mono text-xs text-muted">
                  Jumlah Prodi Diterima
                </td>
                {items.map((it) => (
                  <td
                    key={it.id_bkn}
                    className="py-3.5 px-5 font-mono text-xs text-ink tabular-nums"
                  >
                    {it.prodi_list.length} program studi
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3.5 px-5 font-mono text-xs text-muted align-top">
                  Syarat Khusus
                </td>
                {items.map((it) => {
                  const special = it.syarat_list.filter((s) => !s.is_universal);
                  return (
                    <td key={it.id_bkn} className="py-3.5 px-5 text-xs align-top">
                      {special.length > 0 ? (
                        <ul className="space-y-1.5 text-ochre">
                          {special.map((s) => (
                            <li key={s.id}>• {s.nama_syarat}</li>
                          ))}
                        </ul>
                      ) : (
                        <span className="text-pine font-medium">
                          Tidak ada syarat khusus tambahan
                        </span>
                      )}
                    </td>
                  );
                })}
              </tr>
              <tr className="bg-paper/60">
                <td className="py-4 px-5 font-mono text-xs text-muted">Aksi</td>
                {items.map((it) => (
                  <td key={it.id_bkn} className="py-4 px-5">
                    <div className="flex flex-col gap-2">
                      <SaveTargetButton
                        formasiId={it.id_bkn}
                        initialSaved={savedIds.includes(it.id_bkn)}
                        isLoggedIn={Boolean(session)}
                      />
                      <a
                        href={it.sscasn_url || "https://sscasn.bkn.go.id"}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="py-2 px-3 rounded-lg border border-hairline bg-surface hover:bg-stone text-ink text-xs font-semibold inline-flex items-center justify-center gap-1"
                      >
                        <span>Buka SSCASN</span>
                        <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                      </a>
                    </div>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

