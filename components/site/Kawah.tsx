/*
 * Motif visual situs: gunung berlapis & api kawah, diambil dari logo IKA-PMII Rayon KAWAH
 * dan KTA resmi. Dipakai hemat — hanya di beranda, kepala halaman, dan footer.
 */

/** Tepi bergunung tiga lapis, lebar penuh. `flip` untuk tepi atas sebuah bidang gelap. */
export function MountainEdge({ className = "", flip = false }: { className?: string; flip?: boolean }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 1440 120"
      preserveAspectRatio="none"
      className={`block h-16 w-full overflow-hidden sm:h-24 ${flip ? "-scale-y-100" : ""} ${className}`}
    >
      <path
        className="parallax-slow"
        d="M-80 120V66L0 70L160 46L330 68L520 30L700 52L860 18L1010 44L1180 12L1320 38L1440 22L1520 30V120Z"
        fill="#12409f"
      />
      <path
        className="parallax-fast"
        d="M-80 120V80L0 86L190 64L400 82L610 58L800 74L990 48L1150 66L1300 50L1440 60L1520 56V120Z"
        fill="#0a72dc"
      />
      <path d="M0 120V104L220 90L470 102L700 86L930 100L1160 84L1440 96V120Z" fill="currentColor" />
    </svg>
  );
}

/** Api kawah (dua lidah api di atas kawah). */
export function KawahMark({ className = "", crater = "#0b1647" }: { className?: string; crater?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 120 140" className={className}>
      <ellipse cx="58" cy="128" rx="56" ry="9" fill={crater} />
      <path className="flame" d="M30 126C8 88 36 58 54 36C66 21 64 12 59 2C89 24 100 62 85 92C77 108 70 118 67 126Z" fill="#fecc05" />
      <path className="flame flame-2" d="M76 126C78 104 88 92 98 78C105 68 108 59 106 48C125 70 124 104 107 126Z" fill="#fecc05" />
    </svg>
  );
}
