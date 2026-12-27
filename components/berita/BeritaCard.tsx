import Link from "next/link";
import { KawahMark } from "@/components/site/Kawah";
import { excerpt, readingTime, type Berita } from "@/lib/berita";
import { sampulUrl } from "@/lib/cloudinary";
import { formatTanggal } from "@/lib/format";

export function Sampul({ b, width = 800, className = "" }: { b: Pick<Berita, "cover" | "judul">; width?: number; className?: string }) {
  if (!b.cover) {
    return (
      <div className={`relative flex items-end justify-center overflow-hidden bg-navy-800 ${className}`} aria-hidden>
        <svg viewBox="0 0 400 120" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 h-1/2 w-full">
          <path d="M0 120V70L60 46L130 68L210 30L280 52L340 22L400 44V120Z" fill="#12409f" />
          <path d="M0 120V92L80 74L170 88L250 70L330 84L400 72V120Z" fill="#0a72dc" />
        </svg>
        <KawahMark className="relative mb-[14%] h-1/3 w-auto" crater="#070f33" />
      </div>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element -- sumber gambar beragam (CDN / data URL)
    <img src={sampulUrl(b.cover, width)} alt="" loading="lazy" className={`object-cover ${className}`} />
  );
}

export function Meta({ b, className = "" }: { b: Berita; className?: string }) {
  return (
    <p className={`flex flex-wrap items-center gap-x-2 text-xs text-ink/55 ${className}`}>
      <span className="font-semibold tracking-[0.14em] text-gold-700 uppercase">{b.kategori}</span>
      <span aria-hidden>·</span>
      <span>{formatTanggal(b.terbitAt ?? b.createdAt)}</span>
      <span aria-hidden>·</span>
      <span>{readingTime(b.konten)} menit baca</span>
    </p>
  );
}

export default function BeritaCard({ b, i = 0 }: { b: Berita; i?: number }) {
  return (
    <Link href={`/berita/${b.id}`} className={`group reveal flex flex-col reveal-${(i % 3) + 1}`}>
      <div className="overflow-hidden rounded-md">
        <Sampul b={b} width={720} className="aspect-video w-full transition duration-500 group-hover:scale-[1.03]" />
      </div>
      <Meta b={b} className="mt-4" />
      <h3 className="mt-2 font-display text-xl leading-snug font-medium text-navy-800 group-hover:underline group-hover:decoration-gold-500 group-hover:underline-offset-4">
        {b.judul}
      </h3>
      <p className="mt-2 line-clamp-3 font-serif text-[15px] leading-relaxed text-ink/65">{b.ringkasan || excerpt(b.konten)}</p>
      <p className="mt-3 text-xs font-medium text-ink/50">Oleh {b.penulis}</p>
    </Link>
  );
}
