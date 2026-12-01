const INSTANSI_LOGOS: ReadonlyArray<readonly [match: string, file: string]> = [
  ["badan pengawasan keuangan dan pembangunan", "bpkp.webp"],
  ["badan pemeriksa keuangan", "bpk.webp"],
  ["badan gizi nasional", "bgn.webp"],
  ["badan intelijen negara", "bin.webp"],
  ["badan pusat statistik", "bps.webp"],
  ["badan siber dan sandi negara", "bssn.webp"],
  ["kejaksaan republik indonesia", "kejagung.webp"],
  ["kementerian agama", "kemenag.webp"],
  ["kementerian hak asasi manusia", "kemenham.webp"],
  ["kementerian hukum", "kemenkum.webp"],
  ["kementerian imigrasi dan pemasyarakatan", "kemenimipas.webp"],
  ["kementerian kehutanan", "kemenhut.webp"],
  ["kementerian kelautan dan perikanan", "kkp.webp"],
  ["kementerian kependudukan", "kemendukbangga.webp"],
  ["kementerian kesehatan", "kemenkes.webp"],
  ["kementerian keuangan", "kemenkeu.webp"],
  ["kementerian koperasi", "kemenkop.webp"],
  ["kementerian luar negeri", "kemlu.webp"],
  ["kementerian pemuda dan olahraga", "kemenpora.webp"],
  ["kementerian pendidikan dasar dan menengah", "kemendikdasmen.webp"],
  ["kementerian pendidikan tinggi", "kemdiktisaintek.webp"],
  ["kementerian pertanian", "kementan.webp"],
  ["kepolisian negara", "polri.webp"],
  ["mahkamah agung", "ma.webp"],
];

export function getInstansiLogoPath(instansiNama: string): string {
  const normalized = instansiNama.toLowerCase();
  const found = INSTANSI_LOGOS.find(([match]) => normalized.includes(match));
  return `/logos/instansi/${found ? found[1] : "pancasila.webp"}`;
}
