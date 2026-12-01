import { getCurrentUserWithProfile } from "@/lib/auth";
import {
  getBannerCakupan,
  getFormasiDetailById,
  getInstansiList,
  getProvinsiOptions,
  searchFormasi,
} from "@/lib/queries/formasi";
import { getUserSavedFormasiIds } from "@/lib/queries/targets";
import {
  FormasiExplorerClient,
  type InitialFilterValues,
} from "@/components/FormasiExplorerClient";

export const metadata = {
  title: "Eksplorasi Formasi CPNS 2026",
};

export const dynamic = "force-dynamic";

export default async function FormasiPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const getStr = (k: string) => {
    const v = sp[k];
    return Array.isArray(v) ? v[0] ?? "" : v ?? "";
  };

  const jenjang = getStr("jenjang")
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean);
  const jenis = getStr("jenis")
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean);
  const prodiIdRaw = Number(getStr("prodiId"));
  const instansiIdRaw = Number(getStr("instansiId"));
  const gajiMinRaw = Number(getStr("gajiMin"));
  const usiaRaw = getStr("usia");
  const pageRaw = Number(getStr("page")) || 1;
  const sortRaw = getStr("sort");
  const sort: InitialFilterValues["sort"] =
    sortRaw === "gaji_desc" || sortRaw === "terbaru" || sortRaw === "jabatan_asc"
      ? sortRaw
      : "kuota_desc";

  const initialFilters: InitialFilterValues = {
    q: getStr("q"),
    jenjang,
    prodiId: Number.isInteger(prodiIdRaw) && prodiIdRaw > 0 ? prodiIdRaw : null,
    prodiText: getStr("prodi"),
    instansiId:
      Number.isInteger(instansiIdRaw) && instansiIdRaw > 0 ? instansiIdRaw : null,
    sektor: getStr("sektor"),
    jenis,
    gajiMin: Number.isFinite(gajiMinRaw) && gajiMinRaw > 0 ? gajiMinRaw : 0,
    usia: usiaRaw,
    provinsi: getStr("provinsi"),
    tanpaSyarat: getStr("tanpaSyarat") === "1",
    sort,
  };

  const [auth, cakupan, instansiList, provinsiList] = await Promise.all([
    getCurrentUserWithProfile(),
    getBannerCakupan(),
    getInstansiList(),
    getProvinsiOptions(),
  ]);

  const [searchResult, savedIds] = await Promise.all([
    searchFormasi({
      q: initialFilters.q || undefined,
      jenjang: initialFilters.jenjang,
      prodiId: initialFilters.prodiId ?? undefined,
      prodiText: initialFilters.prodiText || undefined,
      instansiId: initialFilters.instansiId ?? undefined,
      sektor: initialFilters.sektor || undefined,
      jenis: initialFilters.jenis,
      gajiMin: initialFilters.gajiMin || undefined,
      usia: initialFilters.usia ? Number(initialFilters.usia) : undefined,
      provinsi: initialFilters.provinsi || undefined,
      tanpaSyaratKhusus: initialFilters.tanpaSyarat,
      sort: initialFilters.sort,
      page: pageRaw,
      limit: 18,
      profileProdiId: auth?.profile?.prodi_id ?? null,
    }),
    auth ? getUserSavedFormasiIds(auth.user.id) : Promise.resolve([]),
  ]);

  const firstId = searchResult.items[0]?.id_bkn;
  const initialSelectedDetail = firstId
    ? await getFormasiDetailById(firstId)
    : null;

  return (
    <FormasiExplorerClient
      cakupan={cakupan}
      instansiList={instansiList}
      provinsiList={provinsiList}
      initialItems={searchResult.items}
      initialTotal={searchResult.total}
      initialPage={searchResult.page}
      initialTotalPages={searchResult.totalPages}
      initialSelectedDetail={initialSelectedDetail}
      initialFilters={initialFilters}
      initialSavedIds={savedIds}
      isLoggedIn={Boolean(auth)}
      profile={auth?.profile ?? null}
    />
  );
}

