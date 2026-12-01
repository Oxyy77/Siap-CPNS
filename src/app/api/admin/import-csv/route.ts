import { createHash, randomUUID } from "node:crypto";
import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { withTransaction } from "@/lib/db";

// Fallback CSV import for ADM-1 when BKN endpoint is temporarily unavailable.
// Expected CSV columns: instansi,jabatan,jenis_formasi,jenjang,kuota,gaji_min,gaji_max,usia_max,unit_kerja
export async function POST(request: Request) {
  try {
    await requireAdmin();
    const { csvText } = (await request.json()) as { csvText?: string };
    if (!csvText || !csvText.trim()) {
      return NextResponse.json({ error: "Konten CSV kosong." }, { status: 400 });
    }

    const lines = csvText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length < 2) {
      return NextResponse.json(
        { error: "CSV harus berisi header dan minimal 1 baris data." },
        { status: 400 }
      );
    }

    const payloadHash = createHash("sha1").update(csvText).digest("hex");
    const allowedJenis = new Set([
      "UMUM",
      "PUTRA/PUTRI PAPUA",
      "PENYANDANG DISABILITAS",
      "LULUSAN TERBAIK",
    ]);

    const result = await withTransaction(async (client) => {
      const logRes = await client.query<{ id: string }>(
        `INSERT INTO sync_logs (payload_hash, total_rows, status)
         VALUES ($1, $2, 'RUNNING') RETURNING id`,
        [payloadHash, lines.length - 1]
      );
      const syncLogId = Number(logRes.rows[0].id);

      let added = 0;
      for (let i = 1; i < lines.length; i++) {
        const cols = lines[i].split(",").map((c) => c.trim());
        if (cols.length < 5) continue;
        const [
          instansiNama,
          jabatan,
          jenisRaw,
          jenjangRaw,
          kuotaRaw,
          gajiMinRaw,
          gajiMaxRaw,
          usiaMaxRaw,
          unitKerjaRaw,
        ] = cols;
        if (!instansiNama || !jabatan) continue;

        const slug = instansiNama
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-+|-+$/g, "");
        const instRes = await client.query<{ id: number }>(
          `INSERT INTO instansi (nama, slug, sektor_usulan)
           VALUES ($1, $2, 'Lainnya')
           ON CONFLICT (nama) DO UPDATE SET updated_at = now()
           RETURNING id`,
          [instansiNama, slug]
        );
        const instansiId = instRes.rows[0].id;
        const jenisFormasi = allowedJenis.has(jenisRaw.toUpperCase())
          ? jenisRaw.toUpperCase()
          : "UMUM";
        const jenjangList = jenjangRaw
          .split("|")
          .map((x) => x.trim().toUpperCase())
          .filter(Boolean);
        const kuota = Math.max(0, Number(kuotaRaw) || 0);
        const gajiMin = gajiMinRaw ? Number(gajiMinRaw) : null;
        const gajiMax = gajiMaxRaw ? Number(gajiMaxRaw) : null;
        const usiaMax = usiaMaxRaw ? Number(usiaMaxRaw) : 35;
        const idBkn = randomUUID();
        const rawHash = createHash("sha1").update(lines[i]).digest("hex");

        await client.query(
          `INSERT INTO formasi
            (id_bkn, instansi_id, jenis_pengadaan, jenis_formasi, jabatan_kode, jabatan,
             unit_kerja, jenjang_list, kuota, gaji_min, gaji_max, usia_min, usia_max, raw_hash)
           VALUES ($1, $2, 'CPNS', $3, 'CSV', $4, $5, $6::text[], $7, $8, $9, 18, $10, $11)`,
          [
            idBkn,
            instansiId,
            jenisFormasi,
            jabatan,
            unitKerjaRaw || instansiNama,
            jenjangList.length > 0 ? jenjangList : ["S1"],
            kuota,
            gajiMin,
            gajiMax,
            usiaMax,
            rawHash,
          ]
        );
        await client.query(
          `INSERT INTO formasi_changelogs (sync_log_id, formasi_id, change_type, kuota_baru)
           VALUES ($1, $2, 'ADDED', $3)`,
          [syncLogId, idBkn, kuota]
        );
        added++;
      }

      await client.query(
        `UPDATE sync_logs
         SET finished_at = now(), added_count = $1, status = 'SUCCESS'
         WHERE id = $2`,
        [added, syncLogId]
      );
      return { syncLogId, added };
    });

    revalidateTag("formasi", "max");
    return NextResponse.json({ ok: true, ...result }, { status: 201 });
  } catch (err) {
    if (err instanceof Error && (err.message === "UNAUTHORIZED" || err.message === "FORBIDDEN")) {
      return NextResponse.json({ error: "Akses admin diperlukan" }, { status: 403 });
    }
    console.error("CSV import error:", err);
    return NextResponse.json({ error: "Gagal mengimpor CSV formasi." }, { status: 500 });
  }
}

