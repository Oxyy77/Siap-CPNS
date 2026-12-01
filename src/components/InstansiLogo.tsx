import { getInstansiLogoPath } from "@/lib/instansi-logo";

const SIZE_MAP = {
  sm: { box: "w-9 h-9 p-1", px: 28 },
  md: { box: "w-11 h-11 p-1.5", px: 32 },
  lg: { box: "w-12 h-12 p-1.5", px: 36 },
} as const;

interface InstansiLogoProps {
  instansiNama: string;
  size?: keyof typeof SIZE_MAP;
  className?: string;
}

export function InstansiLogo({
  instansiNama,
  size = "sm",
  className = "",
}: InstansiLogoProps) {
  const { box, px } = SIZE_MAP[size];
  const src = getInstansiLogoPath(instansiNama);

  return (
    <div
      className={`${box} rounded-lg bg-paper border border-hairline flex items-center justify-center shrink-0 overflow-hidden ${className}`}
    >
      {/* alt kosong karena nama instansi selalu tampil persis di sebelahnya (WCAG/R-39) */}
      <img
        src={src}
        alt=""
        aria-hidden="true"
        width={px}
        height={px}
        loading="lazy"
        decoding="async"
        className="w-full h-full object-contain"
      />
    </div>
  );
}
