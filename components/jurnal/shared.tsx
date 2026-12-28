"use client";

import Image, { getImageProps } from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { IconDownload, IconExternal, IconEye, IconSearch } from "@/components/icons";
import { sampulUrl } from "@/lib/cloudinary";
import { Suspense, useEffect, useId } from "react";
import { useArtikelPublik, useKunjunganJurnal, useProfilJurnal, useTerbitanPublik } from "@/lib/hooks";
import ikonJurnal from "@/public/jurnal/Ikon_Journal_Sahabat.png";
import logoHorizontalGelap from "@/public/jurnal/Logo_Journal_Sahabat_Horizontal_Latar_Gelap.png";
import { catatKunjungan, doiUrl, labelTerbitan, namaPenulis, type Artikel, type Terbitan } from "@/lib/jurnal";

/* --------------------------------------------------------------- sampul --- */

// URL ikon yang sudah dioptimalkan (bukan PNG 2000px asli) untuk dipakai di dalam SVG
const IKON_SAMPUL = getImageProps({ src: ikonJurnal, alt: "", width: 128 }).props.src;

/** Warna aksen sampul bergiliran per nomor, diambil dari warna logo. */
const AKSEN = ["#fecc05", "#38bdf8", "#f43f5e", "#34d399"];

function bungkus(teks: string, maks: number): string[] {
  const baris: string[] = [];
  let kini = "";
  for (const w of teks.split(/\s+/)) {
    if ((kini + " " + w).trim().length > maks && kini) {
      baris.push(kini);
      kini = w;
    } else kini = (kini + " " + w).trim();
  }
  if (kini) baris.push(kini);
  return baris;
}

/** Perisai bertingkat seperti logo, sebagai motif sampul. */
function perisai(cx: number, y0: number, s: number) {
  return `M${cx - s} ${y0}L${cx - s * 0.62} ${y0 - s * 0.22}L${cx} ${y0 + s * 0.05}L${cx + s * 0.62} ${y0 - s * 0.22}L${cx + s} ${y0}L${cx + s} ${y0 + s * 0.95}L${cx} ${y0 + s * 1.55}L${cx - s} ${y0 + s * 0.95}Z`;
}

/**
 * Sampul terbitan berukuran A4 (rasio 210:297): gambar unggahan, atau sampul
 * otomatis bergaya Journal Sahabat. `dekor` = pelat hiasan tanpa nomor,
 * `segera` = sampul nomor perdana yang belum terbit.
 */
export function SampulTerbitan({
  t,
  nama,
  className = "",
  dekor = false,
  segera = false,
}: {
  t: Terbitan;
  nama: string;
  className?: string;
  dekor?: boolean;
  segera?: boolean;
}) {
  const p = useProfilJurnal();
  const gid = `sg${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  if (t.sampul && !dekor) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={sampulUrl(t.sampul, 600)} alt={`Sampul ${labelTerbitan(t)}`} className={`aspect-[210/297] object-cover ${className}`} />;
  }
  const aksen = AKSEN[(Math.max(0, t.volume - 1) * 2 + Math.max(0, t.nomor - 1)) % AKSEN.length];
  const kata = nama.trim().split(/\s+/);
  const atas = kata.length > 1 ? kata.slice(0, -1).join(" ") : "";
  const bawah = kata.at(-1) ?? nama;
  const tagline = bungkus(p.tagline, 34).slice(0, 3);
  const issn = p.issnOnline ? `e-ISSN ${p.issnOnline}` : "ISSN dalam proses";
  const penerbit = p.penerbit.length > 34 ? `${p.penerbit.slice(0, 33)}…` : p.penerbit;
  const label = dekor ? `Sampul ${nama}` : segera ? `Sampul nomor perdana ${nama}` : `Sampul ${labelTerbitan(t)}`;

  return (
    <svg viewBox="0 0 420 594" className={`aspect-[210/297] ${className}`} role="img" aria-label={label}>
      <defs>
        <radialGradient id={`${gid}a`} cx="0.92" cy="0.05" r="0.7">
          <stop offset="0" stopColor={aksen} stopOpacity="0.38" />
          <stop offset="1" stopColor={aksen} stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${gid}b`} cx="0" cy="1" r="0.8">
          <stop offset="0" stopColor="#2563eb" stopOpacity="0.5" />
          <stop offset="1" stopColor="#2563eb" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${gid}s`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={aksen} />
          <stop offset="1" stopColor="#38bdf8" stopOpacity="0.4" />
        </linearGradient>
        <pattern id={`${gid}g`} width="21" height="21" patternUnits="userSpaceOnUse">
          <path d="M21 0H0V21" fill="none" stroke="#fff" strokeOpacity="0.07" strokeWidth="1" />
        </pattern>
      </defs>
      <rect width="420" height="594" fill="#0b1647" />
      <rect width="420" height="594" fill={`url(#${gid}g)`} />
      <rect width="420" height="594" fill={`url(#${gid}a)`} />
      <rect width="420" height="594" fill={`url(#${gid}b)`} />

      {/* motif perisai bertingkat */}
      <g fill="none" stroke={`url(#${gid}s)`}>
        {[200, 162, 124, 86, 48].map((sz, i) => (
          <path key={sz} d={perisai(318, 214 + i * 12, sz)} strokeWidth={i === 0 ? 2 : 10 - i * 1.6} strokeOpacity={0.16 + i * 0.13} strokeLinejoin="round" />
        ))}
      </g>
      <path d={perisai(318, 262, 30)} fill={aksen} fillOpacity="0.9" />

      {/* kepala: ikon + nama */}
      <image href={IKON_SAMPUL} x="28" y="26" width="48" height="49" preserveAspectRatio="xMidYMid meet" />
      {atas && (
        <text x="88" y="45" fill="#7dd3fc" fontFamily="var(--font-jet), monospace" fontSize="13" fontWeight="700" letterSpacing="5.5">
          {atas.toUpperCase()}
        </text>
      )}
      <text x="87" y={atas ? 71 : 60} fill="#fff" fontFamily="var(--font-jakarta), sans-serif" fontSize="25" fontWeight="800" letterSpacing="0.5">
        {bawah.toUpperCase()}
      </text>
      {p.akreditasi && (
        <g>
          <rect x="300" y="32" width="92" height="22" rx="11" fill={aksen} />
          <text x="346" y="47" textAnchor="middle" fill="#0b1647" fontFamily="var(--font-jet), monospace" fontSize="10.5" fontWeight="700">
            {p.akreditasi.toUpperCase()}
          </text>
        </g>
      )}
      <rect x="28" y="92" width="364" height="1.5" fill={aksen} fillOpacity="0.85" />
      {tagline.map((b, i) => (
        <text key={i} x="28" y={124 + i * 21} fill="#fff" fillOpacity="0.72" fontFamily="var(--font-fraunces), serif" fontSize="15.5" fontStyle="italic">
          {b}
        </text>
      ))}

      {/* nomor terbitan */}
      {!dekor && (
        <g>
          <text x="28" y="418" fill={aksen} fontFamily="var(--font-jet), monospace" fontSize="13" fontWeight="700" letterSpacing="3">
            {segera ? "NOMOR PERDANA · SEGERA TERBIT" : `VOLUME ${t.volume} · NOMOR ${t.nomor}`}
          </text>
          <text x="24" y="494" fill="#fff" fontFamily="var(--font-fraunces), serif" fontSize="84" fontWeight="600">
            {segera ? "Vol. 1" : t.tahun || "—"}
          </text>
          <text x="30" y="526" fill="#fff" fillOpacity="0.65" fontFamily="var(--font-jakarta), sans-serif" fontSize="15" letterSpacing="1">
            {segera ? "Pengiriman naskah dibuka" : t.bulan ? `${t.bulan} ${t.tahun}` : ""}
          </text>
        </g>
      )}

      {/* pita bawah */}
      <rect x="0" y="550" width="420" height="44" fill={aksen} />
      <text x="28" y="577" fill="#0b1647" fontFamily="var(--font-jet), monospace" fontSize="11.5" fontWeight="700" letterSpacing="1">
        {issn}
      </text>
      <text x="392" y="577" textAnchor="end" fill="#0b1647" fontFamily="var(--font-jakarta), sans-serif" fontSize="11.5" fontWeight="600">
        {penerbit}
      </text>
    </svg>
  );
}

/* ---------------------------------------------------------- daftar isi --- */

export function ArtikelItem({ a }: { a: Artikel }) {
  const doi = doiUrl(a.doi);
  return (
    <article className="group border-b border-ink/10 py-5 last:border-0">
      <Link href={`/jurnal/artikel/${a.id}`} className="block">
        <h3 className="font-display text-[17px] leading-snug font-semibold text-navy-800 group-hover:underline group-hover:decoration-gold-500 group-hover:underline-offset-4 sm:text-lg">
          {a.judul}
        </h3>
      </Link>
      <p className="mt-1.5 text-[14px] text-ink/70">{namaPenulis(a).join(", ")}</p>
      <div className="mt-3 flex flex-wrap items-center gap-2 text-[12.5px]">
        {a.halaman && <span className="rounded bg-ink/[0.05] px-2 py-0.5 font-mono text-ink/60">hlm. {a.halaman}</span>}
        <Link href={`/jurnal/artikel/${a.id}`} className="rounded border border-navy-800/20 px-2.5 py-0.5 font-semibold text-navy-800 hover:bg-navy-800 hover:text-white">
          Abstrak
        </Link>
        {a.pdf && (
          <a
            href={a.pdf}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded bg-navy-800 px-2.5 py-0.5 font-semibold text-white hover:bg-navy-700"
          >
            PDF <IconExternal width={12} height={12} />
          </a>
        )}
        {doi && (
          <a href={doi} target="_blank" rel="noopener noreferrer" className="truncate font-mono text-[12px] text-ink/50 hover:text-navy-800">
            {doi.replace("https://", "")}
          </a>
        )}
        {(a.dilihat > 0 || a.diunduh > 0) && (
          <span className="ml-auto inline-flex items-center gap-3 text-[12px] text-ink/45 tabular-nums">
            <span className="inline-flex items-center gap-1" title="Dilihat">
              <IconEye width={13} height={13} /> {a.dilihat.toLocaleString("id-ID")}
            </span>
            <span className="inline-flex items-center gap-1" title="Diunduh">
              <IconDownload width={13} height={13} /> {a.diunduh.toLocaleString("id-ID")}
            </span>
          </span>
        )}
      </div>
    </article>
  );
}

/** Kelompokkan artikel per bagian (Artikel Penelitian, Kajian Konseptual, dst.). */
export function DaftarIsi({ artikel }: { artikel: Artikel[] }) {
  const groups: { bagian: string; items: Artikel[] }[] = [];
  for (const a of artikel) {
    const g = groups.find((x) => x.bagian === a.bagian);
    if (g) g.items.push(a);
    else groups.push({ bagian: a.bagian, items: [a] });
  }
  if (!artikel.length) return <p className="py-6 text-sm text-ink/55">Belum ada artikel pada terbitan ini.</p>;
  return (
    <div className="space-y-8">
      {groups.map((g) => (
        <section key={g.bagian || "-"}>
          {g.bagian && (
            <h3 className="flex items-center gap-3 font-sans text-[11px] font-bold tracking-[0.2em] text-navy-700 uppercase">
              <span className="h-px w-6 bg-gold-500" aria-hidden />
              {g.bagian}
            </h3>
          )}
          <div className="mt-1">
            {g.items.map((a) => (
              <ArtikelItem key={a.id} a={a} />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

/* ---------------------------------------------------- kepala & navigasi --- */

export const JURNAL_NAV = [
  { href: "/jurnal", label: "Beranda Jurnal" },
  { href: "/jurnal/arsip", label: "Arsip" },
  { href: "/jurnal/tentang", label: "Tentang" },
  { href: "/jurnal/pedoman", label: "Pedoman Penulis" },
  { href: "/jurnal/redaksi", label: "Tim Redaksi" },
  { href: "/jurnal/penulis", label: "Indeks Penulis" },
  { href: "/jurnal/statistik", label: "Statistik" },
  { href: "/jurnal/kontak", label: "Kontak" },
  { href: "/jurnal/kirim", label: "Kirim Naskah" },
  { href: "/jurnal/cari", label: "Cari" },
];

export function JurnalMasthead() {
  const p = useProfilJurnal();
  const issn = [p.issnOnline && `e-ISSN ${p.issnOnline}`, p.issnCetak && `p-ISSN ${p.issnCetak}`].filter(Boolean).join(" · ");
  return (
    <div className="relative overflow-hidden bg-navy-900 text-white">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_90%_0%,rgb(254_204_5/0.22),transparent_55%),radial-gradient(ellipse_at_0%_100%,rgb(37_99_235/0.3),transparent_60%)]" aria-hidden />
      <div
        className="absolute inset-0 opacity-[0.07] [background-image:linear-gradient(rgb(255_255_255)_1px,transparent_1px),linear-gradient(90deg,rgb(255_255_255)_1px,transparent_1px)] [background-size:44px_44px]"
        aria-hidden
      />
      <div className="relative mx-auto grid max-w-6xl gap-8 px-5 pt-8 pb-7 sm:px-4 sm:pt-12 sm:pb-10 md:grid-cols-[minmax(0,1fr)_auto] md:items-center">
        <div className="min-w-0">
        <p className="enter font-mono text-[11px] tracking-[0.24em] text-gold-300 uppercase" style={{ "--i": 0 } as React.CSSProperties}>
          Jurnal Ilmiah · Akses Terbuka
        </p>
        <h1 className="enter mt-4 sm:mt-5" style={{ "--i": 1 } as React.CSSProperties}>
          <span className="sr-only">{p.nama}</span>
          <Image
            src={logoHorizontalGelap}
            alt=""
            preload
            sizes="(min-width: 1024px) 420px, (min-width: 640px) 360px, 260px"
            className="-ml-[2%] h-auto w-[260px] drop-shadow-[0_10px_30px_rgb(0_0_0/0.35)] sm:w-[360px] lg:w-[420px]"
          />
        </h1>
        {p.tagline && (
          <p className="enter mt-3 max-w-2xl font-serif text-[16px] text-white/75 sm:text-lg" style={{ "--i": 2 } as React.CSSProperties}>
            {p.tagline}
          </p>
        )}
        <StripStatistik />
        <dl
          className="enter mt-6 flex flex-wrap gap-x-6 gap-y-2 border-t border-white/10 pt-4 text-[12.5px] text-white/60"
          style={{ "--i": 3 } as React.CSSProperties}
        >
          {p.akreditasi && (
            <div>
              <dt className="sr-only">Akreditasi</dt>
              <dd>
                <a
                  href={p.sertifikatUrl || undefined}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full bg-gold-500 px-2.5 py-0.5 font-mono text-[11.5px] font-bold tracking-wider text-navy-900"
                  title={p.skAkreditasi ? `SK ${p.skAkreditasi}` : undefined}
                >
                  TERAKREDITASI {p.akreditasi.toUpperCase()}
                </a>
              </dd>
            </div>
          )}
          <div>
            <dt className="sr-only">ISSN</dt>
            <dd className="font-mono text-white/80">{issn || "ISSN dalam proses pengajuan"}</dd>
          </div>
          {p.frekuensi && (
            <div>
              <dt className="inline">Terbit: </dt>
              <dd className="inline text-white/80">{p.frekuensi}</dd>
            </div>
          )}
          {p.penerbit && (
            <div>
              <dt className="inline">Penerbit: </dt>
              <dd className="inline text-white/80">{p.penerbit}</dd>
            </div>
          )}
        </dl>
        </div>
        <TumpukanSampul />
      </div>
    </div>
  );
}

export function JurnalNav() {
  useEffect(() => {
    catatKunjungan();
  }, []);
  return (
    <Suspense fallback={<NavBar pathname="" />}>
      <NavWithPath />
    </Suspense>
  );
}

function NavWithPath() {
  return <NavBar pathname={usePathname()} />;
}

function NavBar({ pathname }: { pathname: string }) {
  const active = (href: string) =>
    href === "/jurnal"
      ? pathname === "/jurnal" || pathname.startsWith("/jurnal/terbitan") || pathname.startsWith("/jurnal/artikel")
      : pathname.startsWith(href);
  return (
    <nav
      aria-label="Navigasi jurnal"
      className="sticky top-[calc(3.5rem+env(safe-area-inset-top))] z-30 border-b border-ink/10 bg-paper/95 backdrop-blur-sm sm:top-16 lg:top-16"
    >
      <ul className="no-scrollbar mx-auto flex max-w-6xl gap-1 overflow-x-auto px-3 sm:px-2">
        {JURNAL_NAV.map((n) => (
          <li key={n.href} className="shrink-0">
            <Link
              href={n.href}
              aria-current={active(n.href) ? "page" : undefined}
              className={`relative block px-3 py-3 text-[13.5px] font-semibold whitespace-nowrap transition-colors ${
                active(n.href)
                  ? "text-navy-800 after:absolute after:inset-x-3 after:bottom-0 after:h-[3px] after:rounded-t after:bg-gold-500"
                  : "text-ink/55 hover:text-ink"
              } ${n.href === "/jurnal/kirim" ? "text-gold-700" : ""} ${n.href === "/jurnal/cari" ? "inline-flex items-center gap-1.5" : ""}`}
            >
              {n.href === "/jurnal/cari" && <IconSearch width={15} height={15} />}
              {n.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** Kartu informasi samping (ISSN, frekuensi, dst.). */
export function InfoJurnal({ tombol = true }: { tombol?: boolean }) {
  const p = useProfilJurnal();
  const rows: [string, string][] = [
    ["Akreditasi", p.akreditasi ? `${p.akreditasi}${p.skAkreditasi ? ` (SK ${p.skAkreditasi})` : ""}` : ""],
    ["e-ISSN", p.issnOnline || "Dalam proses"],
    ["p-ISSN", p.issnCetak || "Dalam proses"],
    ["Frekuensi", p.frekuensi],
    ["Bahasa", p.bahasa],
    ["Penerbit", p.penerbit],
    ["Telaah", "Double-blind peer review"],
    ["Lisensi", p.lisensi],
  ].filter((r): r is [string, string] => Boolean(r[1]));
  return (
    <div className="card overflow-hidden rounded-xl">
      <p className="border-b border-ink/10 bg-paper-2/40 px-4 py-3 font-sans text-[11px] font-bold tracking-[0.2em] text-navy-700 uppercase">
        Informasi Jurnal
      </p>
      <dl className="divide-y divide-ink/8 text-[13px]">
        {rows.map(([k, v]) => (
          <div key={k} className="grid grid-cols-[88px_1fr] gap-2 px-4 py-2.5">
            <dt className="text-ink/50">{k}</dt>
            <dd className="font-medium text-ink/85">{v}</dd>
          </div>
        ))}
      </dl>
      {tombol && (
        <div className="border-t border-ink/10 p-3">
          <Link href="/jurnal/kirim" className="btn-gold w-full">
            Kirim Naskah
          </Link>
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------- kaki jurnal --- */

/** Kaki halaman jurnal: identitas, lisensi, dan statistik kunjungan. */
export function JurnalFooter() {
  const p = useProfilJurnal();
  const kunjungan = useKunjunganJurnal();
  const issn = [p.issnOnline && `e-ISSN ${p.issnOnline}`, p.issnCetak && `p-ISSN ${p.issnCetak}`].filter(Boolean).join(" · ");
  const cc = /BY-SA/i.test(p.lisensi) ? "https://creativecommons.org/licenses/by-sa/4.0/" : /BY/i.test(p.lisensi) ? "https://creativecommons.org/licenses/by/4.0/" : "";
  return (
    <section aria-label="Identitas jurnal" className="border-t border-ink/10 bg-paper-2/40">
      <div className="mx-auto grid max-w-6xl gap-6 px-4 py-8 text-[13px] text-ink/65 sm:grid-cols-[1.4fr_1fr_auto] sm:items-start">
        <div>
          <p className="font-display text-base font-semibold text-navy-800 italic">{p.nama}</p>
          <p className="mt-1">{[issn || "ISSN dalam proses pengajuan", p.penerbit].filter(Boolean).join(" · ")}</p>
          {p.alamat && <p className="mt-0.5">{p.alamat}</p>}
          {p.emailRedaksi && (
            <a href={`mailto:${p.emailRedaksi}`} className="mt-0.5 inline-block font-medium text-navy-800 hover:underline">
              {p.emailRedaksi}
            </a>
          )}
        </div>
        <div className="flex items-start gap-3">
          {cc && (
            <a href={cc} target="_blank" rel="noopener noreferrer license" className="shrink-0 rounded border border-ink/20 px-1.5 py-0.5 font-mono text-[11px] font-bold text-ink/70" aria-label={p.lisensi}>
              cc {p.lisensi.replace(/^CC\s*/i, "").replace(/\s*4\.0/, "")}
            </a>
          )}
          <p>
            Artikel di jurnal ini dilisensikan di bawah{" "}
            {cc ? (
              <a href={cc} target="_blank" rel="noopener noreferrer license" className="font-medium text-navy-800 hover:underline">
                {p.lisensi} Internasional
              </a>
            ) : (
              p.lisensi
            )}
            .
          </p>
        </div>
        <p className="font-mono text-[12px] tabular-nums sm:text-right">
          <span className="block text-[10.5px] tracking-[0.18em] text-ink/45 uppercase">Pengunjung</span>
          <span className="text-lg font-semibold text-navy-800">{kunjungan === null ? "…" : kunjungan.toLocaleString("id-ID")}</span>
        </p>
      </div>
    </section>
  );
}

/* --------------------------------------------- masthead: angka & sampul --- */

const ribu = (n: number) => (n >= 10000 ? `${(n / 1000).toLocaleString("id-ID", { maximumFractionDigits: 1 })} rb` : n.toLocaleString("id-ID"));

/** Ringkasan angka jurnal di kepala halaman, menuju halaman Statistik. */
function StripStatistik() {
  const artikel = useArtikelPublik();
  const kunjungan = useKunjunganJurnal();
  const list = artikel ?? [];
  const angka: [string, number | null][] = [
    ["Artikel", artikel ? list.length : null],
    ["Dilihat", artikel ? list.reduce((s, a) => s + a.dilihat, 0) : null],
    ["Unduhan", artikel ? list.reduce((s, a) => s + a.diunduh, 0) : null],
    ["Pengunjung", kunjungan],
  ];
  return (
    <Link
      href="/jurnal/statistik"
      className="enter group mt-6 grid max-w-xl grid-cols-4 overflow-hidden rounded-xl border border-white/12 bg-white/[0.04] backdrop-blur-sm transition-colors hover:border-gold-500/50"
      style={{ "--i": 3 } as React.CSSProperties}
      aria-label="Lihat statistik jurnal"
    >
      {angka.map(([k, v], i) => (
        <span key={k} className={`px-3 py-2.5 sm:px-4 ${i ? "border-l border-white/10" : ""}`}>
          <span className="block font-display text-xl font-semibold text-white tabular-nums sm:text-2xl">{v === null ? "–" : ribu(v)}</span>
          <span className="block truncate font-mono text-[9px] tracking-[0.06em] text-gold-300/80 uppercase sm:text-[10.5px] sm:tracking-[0.16em]">{k}</span>
        </span>
      ))}
    </Link>
  );
}

const DUMMY: Terbitan = { id: "", volume: 1, nomor: 1, tahun: new Date().getFullYear(), bulan: "", judul: "", sampul: "", terbit: false, tanggalTerbit: "" };

/**
 * Tiga sampul A4 berkipas: nomor terbaru di depan. Bila belum ada terbitan,
 * tampil sampul "Nomor Perdana" dengan pelat hiasan di belakangnya —
 * tidak pernah menampilkan nomor yang belum ada.
 */
function TumpukanSampul() {
  const p = useProfilJurnal();
  const terbitan = useTerbitanPublik() ?? [];
  const nyata = terbitan.slice(0, 3);
  type Item = { t: Terbitan; dekor?: boolean; segera?: boolean };
  const items: Item[] = nyata.length ? nyata.map((t) => ({ t })) : [{ t: DUMMY, segera: true }];
  for (let k = 0; items.length < 3; k++) items.push({ t: { ...DUMMY, id: `d${k}`, nomor: items.length + 1 }, dekor: true });
  // urutan gambar: paling belakang dulu
  const posisi = [
    "z-30 translate-x-0 rotate-0 group-hover:-translate-y-2",
    "z-20 -translate-x-[38%] -rotate-[9deg] scale-[0.9] opacity-90 group-hover:-translate-x-[58%] group-hover:-rotate-[13deg]",
    "z-10 -translate-x-[70%] -rotate-[17deg] scale-[0.8] opacity-75 group-hover:-translate-x-[100%] group-hover:-rotate-[22deg]",
  ];
  const kini = nyata[0];
  return (
    <div className="enter hidden pr-2 md:block" style={{ "--i": 2 } as React.CSSProperties}>
      <Link
        href={kini ? `/jurnal/terbitan/${kini.id}` : "/jurnal/kirim"}
        className="group relative ml-auto block h-[262px] w-[300px] lg:h-[300px] lg:w-[360px]"
        aria-label={kini ? `Buka ${labelTerbitan(kini)}` : "Kirim naskah untuk nomor perdana"}
      >
        {[...items].reverse().map((it, ri) => {
          const i = items.length - 1 - ri;
          return (
            <span
              key={it.t.id || `x${i}`}
              className={`absolute top-0 right-0 w-[186px] origin-bottom-right transition-transform duration-500 ease-out lg:w-[212px] ${posisi[i]}`}
            >
              <SampulTerbitan
                t={it.t}
                nama={p.nama}
                dekor={it.dekor}
                segera={it.segera}
                className="w-full rounded-[4px] shadow-[0_30px_60px_-20px_rgb(0_0_0/0.7)] ring-1 ring-white/15"
              />
            </span>
          );
        })}
      </Link>
      <p className="mt-12 text-right font-mono text-[10.5px] tracking-[0.18em] text-white/55 uppercase">
        {kini ? `Terbitan terkini · ${labelTerbitan(kini)}` : "Naskah nomor perdana dibuka"}
      </p>
    </div>
  );
}
