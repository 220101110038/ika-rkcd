import Link from "next/link";
import { KawahMark } from "@/components/site/Kawah";
import { excerpt, readingTime, tanggalBerita, type Berita } from "@/lib/berita";
import { sampulUrl } from "@/lib/cloudinary";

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

/** Kategori · tanggal · lama baca. `waktu` dimatikan untuk tampilan yang sempit. */
export function Meta({ b, className = "", waktu = true }: { b: Berita; className?: string; waktu?: boolean }) {
  const d = b.terbitAt ?? b.createdAt;
  return (
    <p className={`flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink/55 ${className}`}>
      <span className="font-semibold tracking-[0.14em] text-gold-700 uppercase">{b.kategori}</span>
      <span aria-hidden>·</span>
      <time dateTime={d?.toISOString()}>{tanggalBerita(d)}</time>
      {waktu && (
        <>
          <span aria-hidden>·</span>
          <span>{readingTime(b.konten)} menit baca</span>
        </>
      )}
    </p>
  );
}

export default function BeritaCard({ b, i = 0 }: { b: Berita; i?: number }) {
  return (
    <Link href={`/berita/${b.id}`} className={`group reveal flex flex-col reveal-${(i % 3) + 1}`}>
      <div className="relative overflow-hidden rounded-md bg-ink/5">
        <Sampul b={b} width={720} className="aspect-[16/10] w-full transition duration-500 group-hover:scale-[1.03]" />
      </div>
      <Meta b={b} className="mt-4" />
      <h3 className="mt-2 font-display text-xl leading-snug font-medium text-balance text-navy-800 group-hover:underline group-hover:decoration-gold-500 group-hover:underline-offset-4">
        {b.judul}
      </h3>
      <p className="mt-2 line-clamp-3 font-serif text-[15px] leading-relaxed text-ink/65">{b.ringkasan || excerpt(b.konten)}</p>
      <p className="mt-3 text-xs font-medium text-ink/50">Oleh {b.penulis}</p>
    </Link>
  );
}

/** Baris daftar ala portal berita: sampul di kiri, judul + ringkasan di kanan. */
export function BeritaBaris({ b }: { b: Berita }) {
  return (
    <Link href={`/berita/${b.id}`} className="group grid grid-cols-[1fr_7.5rem] items-start gap-4 py-6 sm:grid-cols-[15rem_1fr] sm:gap-6">
      <div className="order-2 overflow-hidden rounded-md bg-ink/5 sm:order-1">
        <Sampul b={b} width={560} className="aspect-[4/3] w-full transition duration-500 group-hover:scale-[1.03] sm:aspect-[16/10]" />
      </div>
      <div className="order-1 min-w-0 sm:order-2">
        <Meta b={b} />
        <h3 className="mt-2 font-display text-lg leading-snug font-medium text-balance text-navy-800 group-hover:underline group-hover:decoration-gold-500 group-hover:underline-offset-4 sm:text-[1.4rem]">
          {b.judul}
        </h3>
        <p className="mt-2 line-clamp-2 hidden font-serif text-[15px] leading-relaxed text-ink/65 sm:block">{b.ringkasan || excerpt(b.konten)}</p>
        <p className="mt-2.5 text-xs font-medium text-ink/50">Oleh {b.penulis}</p>
      </div>
    </Link>
  );
}

/** Baris ringkas: judul di kiri, sampul kecil di kanan. */
export function BeritaRingkas({ b, nomor }: { b: Berita; nomor?: number }) {
  return (
    <Link href={`/berita/${b.id}`} className="group flex items-start gap-4 py-4">
      {nomor !== undefined && (
        <span className="w-6 shrink-0 font-display text-2xl leading-none font-semibold text-gold-500 tabular-nums">{nomor}</span>
      )}
      <div className="min-w-0 flex-1">
        <Meta b={b} waktu={false} />
        <h3 className="mt-1.5 line-clamp-3 font-display text-[17px] leading-snug font-medium text-navy-800 group-hover:underline group-hover:decoration-gold-500 group-hover:underline-offset-4">
          {b.judul}
        </h3>
      </div>
      <div className="w-24 shrink-0 overflow-hidden rounded bg-ink/5 sm:w-28">
        <Sampul b={b} width={240} className="aspect-[4/3] w-full transition duration-500 group-hover:scale-[1.04]" />
      </div>
    </Link>
  );
}
