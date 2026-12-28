import Image from "next/image";
import logoIka from "@/public/Logo IKA-PMII.png";
import logoIkaNasional from "@/public/Logo IKA-PMII Nasional.png";
import logoPmii from "@/public/Logo PMII.png";
import logoRkcd from "@/public/Logo RKCD.png";

export const LOGO = { ika: logoIka, ikaNasional: logoIkaNasional, pmii: logoPmii, rkcd: logoRkcd };

/** Urutan kiri → kanan: PMII, IKA-PMII Nasional, IKA-PMII Rayon KAWAH, PMII Rayon KAWAH Chondrodimuko. */
export const LOGOS = [
  { src: logoPmii, alt: "Logo PMII", round: false },
  { src: logoIkaNasional, alt: "Logo IKA-PMII Nasional", round: false },
  { src: logoIka, alt: "Logo IKA-PMII Rayon KAWAH Chondrodimuko", round: false },
  { src: logoRkcd, alt: "Logo PMII Rayon KAWAH Chondrodimuko", round: true },
];

/** Deretan empat logo. Logo IKA-PMII (PNG transparan) tidak dipotong bulat agar pitanya utuh. */
export default function Logos({
  size = 36,
  className = "",
  preload = false,
}: {
  size?: number;
  className?: string;
  preload?: boolean;
}) {
  return (
    <div className={`flex items-center gap-2 ${className}`}>
      {LOGOS.map((l) => (
        <span
          key={l.alt}
          className={`relative flex shrink-0 items-center justify-center ${l.round ? "overflow-hidden rounded-full ring-1 ring-ink/10" : ""}`}
          style={{ width: size, height: size }}
        >
          <Image
            src={l.src}
            alt={l.alt}
            sizes={`${size * 2}px`}
            preload={preload}
            className="h-full w-full object-contain"
          />
        </span>
      ))}
    </div>
  );
}
