"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import ArticleBody from "@/components/berita/ArticleBody";
import { IconArrowRight, IconCheck, IconCopy, IconDownload, IconExternal, IconEye, IconPrint, IconSearch, IconShare, Spinner } from "@/components/icons";
import { isFirebaseConfigured } from "@/lib/firebase";
import logoVertikal from "@/public/jurnal/Logo_Journal_Sahabat.png";
import { formatTanggal } from "@/lib/format";
import { useArtikelPublik, useProfilJurnal, useTerbitanPublik } from "@/lib/hooks";
import {
  GAYA_SITASI,
  KEBIJAKAN,
  KEBIJAKAN_PEDOMAN,
  KEBIJAKAN_TENTANG,
  isPenelaah,
  tautanProfil,
  catatStatistik,
  cocok,
  daftarKata,
  doiUrl,
  getArtikel,
  getTerbitan,
  labelTerbitan,
  listArtikelTerbitan,
  risArtikel,
  sitasi as buatSitasi,
  sitasiBibtex,
  urutArtikel,
  type Artikel,
  type GayaSitasi,
  type AnggotaRedaksi,
  type KebijakanKey,
  type Terbitan,
} from "@/lib/jurnal";
import { ArtikelItem, DaftarIsi, SampulTerbitan } from "./shared";
import { JurnalSidebar, KartuTemplat, kataKunciTeratas, useTemplatUrl } from "./sidebar";

type CSS = React.CSSProperties;

function Memuat({ teks = "Memuat…" }: { teks?: string }) {
  return (
    <div className="flex items-center justify-center gap-3 py-20 text-ink/60">
      <Spinner /> {teks}
    </div>
  );
}

function Kosong({ judul, teks }: { judul: string; teks: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-ink/20 bg-white/60 px-6 py-14 text-center">
      <p className="font-display text-xl font-medium text-navy-800">{judul}</p>
      <p className="mx-auto mt-2 max-w-md font-serif text-ink/65">{teks}</p>
    </div>
  );
}

function Judul({ children, sub }: { children: React.ReactNode; sub?: string }) {
  return (
    <div className="mb-5">
      <h2 className="font-display text-2xl font-semibold text-navy-800 sm:text-[28px]">{children}</h2>
      {sub && <p className="mt-1 text-sm text-ink/55">{sub}</p>}
    </div>
  );
}

/** Artikel publik satu terbitan, urut per bagian. */
function useArtikelTerbitan(t: Terbitan | null | undefined) {
  const p = useProfilJurnal();
  const [list, setList] = useState<{ id: string; items: Artikel[] } | null>(null);
  useEffect(() => {
    if (!t) return;
    let on = true;
    listArtikelTerbitan(t.id)
      .then((items) => on && setList({ id: t.id, items }))
      .catch(() => on && setList({ id: t.id, items: [] }));
    return () => {
      on = false;
    };
  }, [t]);
  return t && list?.id === t.id ? urutArtikel(list.items, p.bagian) : null;
}

/* ============================================================ beranda jurnal */

export function JurnalHomeView() {
  const p = useProfilJurnal();
  const terbitan = useTerbitanPublik();
  const kini = terbitan?.[0];
  const artikel = useArtikelTerbitan(kini);

  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_300px]">
      <div className="min-w-0 space-y-12">
        <section className="reveal">
          <p className="max-w-3xl font-serif text-[17px] leading-[1.75] text-ink/80 first-letter:float-left first-letter:mt-1 first-letter:mr-2 first-letter:font-display first-letter:text-[3.4rem] first-letter:leading-[0.8] first-letter:font-semibold first-letter:text-navy-800">
            {p.deskripsi}
          </p>
          <div className="mt-6 flex flex-wrap gap-2.5">
            <Link href="/jurnal/pedoman" className="btn-primary">
              Pedoman Penulis <IconArrowRight />
            </Link>
            <Link href="/jurnal/tentang" className="btn-outline">
              Fokus &amp; Ruang Lingkup
            </Link>
          </div>
        </section>

        {p.pengumuman.length > 0 && (
          <section aria-labelledby="pengumuman" className="reveal">
            <p id="pengumuman" className="eyebrow">
              Pengumuman
            </p>
            <div className="mt-3 divide-y divide-ink/10 rounded-xl border border-ink/10 bg-white/70">
              {p.pengumuman.slice(0, 3).map((x, i) => (
                <details key={i} className="group px-5 py-4" open={i === 0}>
                  <summary className="flex cursor-pointer list-none items-start justify-between gap-4">
                    <span>
                      {x.tanggal && <span className="block font-mono text-[11px] tracking-wider text-gold-700">{formatTanggal(x.tanggal)}</span>}
                      <span className="mt-0.5 block font-display text-lg font-semibold text-navy-800">{x.judul}</span>
                    </span>
                    <span className="mt-1 text-ink/40 transition-transform group-open:rotate-45" aria-hidden>
                      +
                    </span>
                  </summary>
                  {x.isi && <p className="mt-2 font-serif text-[15px] leading-relaxed whitespace-pre-line text-ink/75">{x.isi}</p>}
                </details>
              ))}
            </div>
          </section>
        )}

        <section aria-labelledby="terbitan-kini">
          <div className="mb-5 flex items-end justify-between gap-4">
            <div>
              <p className="eyebrow">Terbitan Terkini</p>
              <h2 id="terbitan-kini" className="mt-2 font-display text-2xl font-semibold text-navy-800 sm:text-[28px]">
                {kini ? labelTerbitan(kini) : "Terbitan terkini"}
              </h2>
              {kini?.judul && <p className="mt-1 font-serif text-ink/65 italic">{kini.judul}</p>}
            </div>
            {terbitan && terbitan.length > 1 && (
              <Link href="/jurnal/arsip" className="link-arrow shrink-0 text-sm font-semibold text-navy-800">
                Semua arsip <IconArrowRight />
              </Link>
            )}
          </div>

          {!isFirebaseConfigured || (terbitan && !kini) ? (
            <Kosong judul="Belum ada terbitan" teks="Nomor perdana Journal Sahabat sedang disiapkan. Naskah untuk terbitan pertama sudah dapat dikirim." />
          ) : !terbitan || !kini ? (
            <Memuat />
          ) : (
            <div className="grid gap-6 sm:grid-cols-[150px_minmax(0,1fr)]">
              <Link href={`/jurnal/terbitan/${kini.id}`} className="lift mx-auto block w-[150px] self-start sm:mx-0">
                <SampulTerbitan t={kini} nama={p.nama} className="w-full rounded-md shadow-[0_20px_40px_-24px_rgb(11_22_71/0.7)]" />
              </Link>
              <div className="min-w-0">
                {kini.tanggalTerbit && <p className="text-[13px] text-ink/55">Diterbitkan {formatTanggal(kini.tanggalTerbit)}</p>}
                {artikel ? <DaftarIsi artikel={artikel} /> : <Memuat teks="Memuat daftar isi…" />}
              </div>
            </div>
          )}
        </section>
      </div>

      <JurnalSidebar />
    </div>
  );
}

/* ===================================================================== arsip */

export function ArsipView() {
  const p = useProfilJurnal();
  const terbitan = useTerbitanPublik();
  if (!isFirebaseConfigured || (terbitan && !terbitan.length))
    return <Kosong judul="Arsip masih kosong" teks="Terbitan yang sudah dipublikasikan akan tampil di sini." />;
  if (!terbitan) return <Memuat />;

  const perTahun = new Map<number, Terbitan[]>();
  for (const t of terbitan) perTahun.set(t.tahun, [...(perTahun.get(t.tahun) ?? []), t]);

  return (
    <div className="space-y-12">
      {[...perTahun].map(([tahun, list]) => (
        <section key={tahun}>
          <h2 className="reveal mb-5 flex items-center gap-4 font-display text-3xl font-semibold text-navy-800">
            {tahun} <span className="h-px flex-1 bg-ink/12" aria-hidden />
          </h2>
          <div className="grid grid-cols-2 gap-x-5 gap-y-8 sm:grid-cols-3 lg:grid-cols-5">
            {list.map((t, i) => (
              <Link key={t.id} href={`/jurnal/terbitan/${t.id}`} className={`reveal reveal-${(i % 4) + 1} group block`}>
                <SampulTerbitan t={t} nama={p.nama} className="lift w-full rounded-md shadow-[0_18px_36px_-24px_rgb(11_22_71/0.7)]" />
                <p className="mt-3 text-[14px] font-semibold text-navy-800 group-hover:underline">{labelTerbitan(t)}</p>
                {t.judul && <p className="mt-0.5 line-clamp-2 text-[13px] text-ink/55">{t.judul}</p>}
              </Link>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

/* ================================================================== terbitan */

export function TerbitanView({ id }: { id: string }) {
  const p = useProfilJurnal();
  const [t, setT] = useState<Terbitan | null | undefined>(undefined);
  useEffect(() => {
    let on = true;
    getTerbitan(id)
      .then((v) => on && setT(v))
      .catch(() => on && setT(null));
    return () => {
      on = false;
    };
  }, [id]);
  const artikel = useArtikelTerbitan(t);

  if (t === undefined) return <Memuat />;
  if (!t || !t.terbit) return <Kosong judul="Terbitan tidak ditemukan" teks="Terbitan ini tidak ada atau belum dipublikasikan." />;

  return (
    <div className="grid gap-8 lg:grid-cols-[220px_minmax(0,1fr)]">
      <div className="mx-auto w-[180px] lg:mx-0 lg:w-full">
        <SampulTerbitan t={t} nama={p.nama} className="w-full rounded-md shadow-[0_24px_44px_-26px_rgb(11_22_71/0.75)]" />
      </div>
      <div className="min-w-0">
        <p className="eyebrow">Daftar Isi</p>
        <h2 className="mt-2 font-display text-3xl font-semibold text-navy-800">{labelTerbitan(t)}</h2>
        {t.judul && <p className="mt-1 font-serif text-lg text-ink/70 italic">{t.judul}</p>}
        <p className="mt-2 text-[13px] text-ink/55">
          {[t.bulan && `${t.bulan} ${t.tahun}`, t.tanggalTerbit && `Diterbitkan ${formatTanggal(t.tanggalTerbit)}`].filter(Boolean).join(" · ")}
        </p>
        <div className="mt-6">{artikel ? <DaftarIsi artikel={artikel} /> : <Memuat teks="Memuat daftar isi…" />}</div>
      </div>
    </div>
  );
}

/* =================================================================== artikel */

function SalinTombol({ teks, label }: { teks: string; label: string }) {
  const [ok, setOk] = useState(false);
  return (
    <button
      type="button"
      className="btn-ghost min-h-8 px-2.5 py-1 text-[12.5px]"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(teks);
          setOk(true);
          setTimeout(() => setOk(false), 1800);
        } catch {
          /* papan klip tidak tersedia */
        }
      }}
    >
      {ok ? <IconCheck width={14} height={14} /> : <IconCopy width={14} height={14} />} {ok ? "Tersalin" : label}
    </button>
  );
}

function unduhTeks(nama: string, isi: string, tipe: string) {
  const url = URL.createObjectURL(new Blob([isi], { type: `${tipe};charset=utf-8` }));
  const el = document.createElement("a");
  el.href = url;
  el.download = nama;
  el.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Bagikan artikel: tautan dibaca saat diklik agar aman untuk hidrasi. */
function Bagikan({ judul }: { judul: string }) {
  const [ok, setOk] = useState(false);
  const buka = (buat: (u: string, j: string) => string) => {
    window.open(buat(encodeURIComponent(location.href), encodeURIComponent(judul)), "_blank", "noopener,noreferrer");
  };
  const tombol = "flex h-9 items-center justify-center rounded-lg border border-ink/12 text-[12px] font-semibold text-ink/70 hover:border-navy-800 hover:text-navy-800";
  return (
    <div className="card rounded-xl p-4">
      <p className="inline-flex items-center gap-1.5 font-sans text-[11px] font-bold tracking-[0.2em] text-navy-700 uppercase">
        <IconShare width={13} height={13} /> Bagikan
      </p>
      <div className="mt-3 grid grid-cols-3 gap-2">
        <button type="button" className={tombol} onClick={() => buka((u, j) => `https://wa.me/?text=${j}%20${u}`)}>
          WhatsApp
        </button>
        <button type="button" className={tombol} onClick={() => buka((u, j) => `https://t.me/share/url?url=${u}&text=${j}`)}>
          Telegram
        </button>
        <button type="button" className={tombol} onClick={() => buka((u, j) => `https://x.com/intent/post?url=${u}&text=${j}`)}>
          X
        </button>
        <button type="button" className={tombol} onClick={() => buka((u) => `https://www.facebook.com/sharer/sharer.php?u=${u}`)}>
          Facebook
        </button>
        <button
          type="button"
          className={tombol}
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(location.href);
              setOk(true);
              setTimeout(() => setOk(false), 1800);
            } catch {
              /* papan klip tidak tersedia */
            }
          }}
        >
          {ok ? "Tersalin" : "Salin tautan"}
        </button>
        <button type="button" className={`${tombol} gap-1`} onClick={() => window.print()}>
          <IconPrint width={14} height={14} /> Cetak
        </button>
      </div>
    </div>
  );
}

export function ArtikelView({ id }: { id: string }) {
  const [data, setData] = useState<{ a: Artikel; t: Terbitan } | null | undefined>(undefined);

  useEffect(() => {
    let on = true;
    (async () => {
      try {
        const a = await getArtikel(id);
        const t = a ? await getTerbitan(a.terbitanId) : null;
        if (on) setData(a && t && a.terbit ? { a, t } : null);
      } catch {
        if (on) setData(null);
      }
    })();
    return () => {
      on = false;
    };
  }, [id]);

  if (data === undefined) return <Memuat />;
  if (!data) return <Kosong judul="Artikel tidak ditemukan" teks="Artikel ini tidak ada atau belum dipublikasikan." />;
  return <HalamanArtikel a={data.a} t={data.t} />;
}

/** Tampilan lengkap satu artikel. */
export function HalamanArtikel({ a, t }: { a: Artikel; t: Terbitan }) {
  const p = useProfilJurnal();
  const [gaya, setGaya] = useState<GayaSitasi>("apa");
  // Tambahan lokal agar angka langsung naik setelah tercatat
  const [plus, setPlus] = useState({ dilihat: 0, diunduh: 0 });
  useEffect(() => {
    let on = true;
    catatStatistik(a.id, "dilihat").then((ok) => on && ok && setPlus((x) => ({ ...x, dilihat: x.dilihat + 1 })));
    return () => {
      on = false;
    };
  }, [a.id]);
  const unduhPdf = () => {
    catatStatistik(a.id, "diunduh").then((ok) => ok && setPlus((x) => ({ ...x, diunduh: x.diunduh + 1 })));
  };
  // Afiliasi unik → nomor superskrip
  const afiliasi = [...new Set(a.penulis.map((x) => x.afiliasi).filter(Boolean))];
  const korespondensi = a.penulis.find((x) => x.email);
  const doi = doiUrl(a.doi);
  const sitasi = buatSitasi(gaya, a, t, p.nama);
  const referensi = a.referensi
    .split(/\n+/)
    .map((r) => r.trim())
    .filter(Boolean);
  const tanggal: [string, string][] = (
    [
      ["Diterima", a.diterima],
      ["Direvisi", a.direvisi],
      ["Disetujui", a.disetujui],
      ["Terbit", t.tanggalTerbit],
    ] as [string, string][]
  ).filter(([, v]) => v);

  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_300px]">
      <article className="min-w-0">
        <nav className="text-[13px] text-ink/50" aria-label="Remah roti">
          <Link href="/jurnal" className="hover:text-navy-800">
            Beranda Jurnal
          </Link>{" "}
          ›{" "}
          <Link href={`/jurnal/terbitan/${t.id}`} className="hover:text-navy-800">
            {labelTerbitan(t)}
          </Link>
        </nav>
        {a.bagian && (
          <p className="mt-5 font-sans text-[11px] font-bold tracking-[0.2em] text-gold-700 uppercase">{a.bagian}</p>
        )}
        <h2 className="mt-2 font-display text-[1.75rem] leading-[1.15] font-semibold text-balance text-navy-800 sm:text-4xl">{a.judul}</h2>
        {a.judulEn && <p className="mt-2 font-serif text-lg text-ink/60 italic">{a.judulEn}</p>}

        {/* Penulis & afiliasi */}
        <div className="mt-6 border-y border-ink/10 py-4">
          <p className="text-[15px] font-semibold text-ink">
            {a.penulis.map((x, i) => (
              <span key={i}>
                {x.nama}
                {x.afiliasi && <sup className="ml-0.5 text-[10px] text-gold-700">{afiliasi.indexOf(x.afiliasi) + 1}</sup>}
                {x.orcid && (
                  <a
                    href={`https://orcid.org/${x.orcid.replace(/^https?:\/\/orcid\.org\//, "")}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="ml-1 inline-flex h-4 w-4 translate-y-[-1px] items-center justify-center rounded-full bg-[#a6ce39] align-middle text-[8px] font-bold text-white"
                    title="Profil ORCID"
                  >
                    iD
                  </a>
                )}
                {i < a.penulis.length - 1 && ", "}
              </span>
            ))}
          </p>
          {afiliasi.length > 0 && (
            <ol className="mt-2 space-y-0.5 text-[13px] text-ink/60">
              {afiliasi.map((af, i) => (
                <li key={af}>
                  <sup className="mr-1 text-gold-700">{i + 1}</sup>
                  {af}
                </li>
              ))}
            </ol>
          )}
          {korespondensi && (
            <p className="mt-2 text-[13px] text-ink/60">
              Korespondensi:{" "}
              <a href={`mailto:${korespondensi.email}`} className="font-medium text-navy-800 hover:underline">
                {korespondensi.email}
              </a>
            </p>
          )}
        </div>

        {tanggal.length > 0 && (
          <dl className="mt-4 flex flex-wrap gap-x-6 gap-y-1 text-[12.5px] text-ink/55">
            {tanggal.map(([k, v]) => (
              <div key={k}>
                <dt className="inline">{k}: </dt>
                <dd className="inline font-medium text-ink/75">{formatTanggal(v)}</dd>
              </div>
            ))}
          </dl>
        )}

        <section className="mt-8">
          <h3 className="font-display text-xl font-semibold text-navy-800">Abstrak</h3>
          <p className="mt-3 font-serif text-[16.5px] leading-[1.8] whitespace-pre-line text-ink/85">{a.abstrak}</p>
          {daftarKata(a.kataKunci).length > 0 && (
            <p className="mt-4 text-[14px]">
              <span className="font-semibold text-ink">Kata kunci: </span>
              {daftarKata(a.kataKunci).map((k, i, arr) => (
                <span key={k}>
                  <Link href={`/jurnal/cari?q=${encodeURIComponent(k)}`} className="text-navy-800 underline decoration-ink/20 underline-offset-2 hover:decoration-gold-500">
                    {k}
                  </Link>
                  {i < arr.length - 1 && <span className="text-ink/40">; </span>}
                </span>
              ))}
            </p>
          )}
        </section>

        {a.abstract && (
          <section className="mt-8 border-t border-ink/10 pt-8">
            <h3 className="font-display text-xl font-semibold text-navy-800 italic">Abstract</h3>
            <p className="mt-3 font-serif text-[16.5px] leading-[1.8] whitespace-pre-line text-ink/85 italic">{a.abstract}</p>
            {daftarKata(a.keywords).length > 0 && (
              <p className="mt-4 text-[14px]">
                <span className="font-semibold text-ink">Keywords: </span>
                <span className="text-ink/70 italic">{daftarKata(a.keywords).join("; ")}</span>
              </p>
            )}
          </section>
        )}

        {referensi.length > 0 && (
          <section className="mt-10 border-t border-ink/10 pt-8">
            <h3 className="font-display text-xl font-semibold text-navy-800">Daftar Pustaka</h3>
            <ol className="mt-4 space-y-2.5 text-[14px] leading-relaxed text-ink/75">
              {referensi.map((r, i) => (
                <li key={i} className="pl-8 -indent-8 break-words">
                  {r}
                </li>
              ))}
            </ol>
          </section>
        )}
      </article>

      <aside className="space-y-5 lg:sticky lg:top-32 lg:self-start print:hidden">
        {a.pdf ? (
          <a href={a.pdf} target="_blank" rel="noopener noreferrer" onClick={unduhPdf} className="btn-primary w-full py-3 text-base">
            <IconDownload /> Unduh PDF
          </a>
        ) : (
          <p className="rounded-lg bg-ink/[0.04] px-4 py-3 text-center text-sm text-ink/55">Berkas PDF belum tersedia.</p>
        )}

        <div className="card rounded-xl p-4">
          <div className="flex items-center justify-between">
            <p className="font-sans text-[11px] font-bold tracking-[0.2em] text-navy-700 uppercase">Cara Mengutip</p>
            <SalinTombol teks={sitasi} label="Salin" />
          </div>
          <div className="mt-2 flex flex-wrap gap-1 text-[12px] font-semibold" role="tablist" aria-label="Gaya sitasi">
            {GAYA_SITASI.map((g) => (
              <button
                key={g.key}
                type="button"
                role="tab"
                aria-selected={gaya === g.key}
                onClick={() => setGaya(g.key)}
                className={`rounded px-2 py-1 ${gaya === g.key ? "bg-navy-800 text-white" : "text-ink/55 hover:bg-ink/5"}`}
              >
                {g.label}
              </button>
            ))}
          </div>
          <p className={`mt-3 text-[13px] leading-relaxed break-words text-ink/75 ${gaya === "bibtex" ? "font-mono text-[11.5px] whitespace-pre-wrap" : ""}`}>
            {sitasi}
          </p>
          <div className="mt-3 flex flex-wrap gap-2 border-t border-ink/10 pt-3 text-[12px]">
            <span className="self-center text-ink/45">Ekspor:</span>
            <button type="button" className="btn-ghost min-h-7 px-2 py-0.5 text-[12px]" onClick={() => unduhTeks(`${a.id}.ris`, risArtikel(a, t, p.nama), "application/x-research-info-systems")}>
              RIS
            </button>
            <button type="button" className="btn-ghost min-h-7 px-2 py-0.5 text-[12px]" onClick={() => unduhTeks(`${a.id}.bib`, sitasiBibtex(a, t, p.nama), "application/x-bibtex")}>
              BibTeX
            </button>
          </div>
        </div>

        <div className="card grid grid-cols-2 divide-x divide-ink/8 rounded-xl text-center">
          <div className="px-3 py-3">
            <p className="inline-flex items-center gap-1 font-display text-2xl font-semibold text-navy-800 tabular-nums">
              <IconEye width={16} height={16} className="text-ink/35" /> {(a.dilihat + plus.dilihat).toLocaleString("id-ID")}
            </p>
            <p className="text-[12px] text-ink/50">Dilihat</p>
          </div>
          <div className="px-3 py-3">
            <p className="inline-flex items-center gap-1 font-display text-2xl font-semibold text-navy-800 tabular-nums">
              <IconDownload width={16} height={16} className="text-ink/35" /> {(a.diunduh + plus.diunduh).toLocaleString("id-ID")}
            </p>
            <p className="text-[12px] text-ink/50">Unduhan PDF</p>
          </div>
        </div>

        <Bagikan judul={a.judul} />

        <dl className="card divide-y divide-ink/8 rounded-xl text-[13px]">
          {doi && (
            <div className="px-4 py-3">
              <dt className="text-ink/50">DOI</dt>
              <dd className="mt-0.5">
                <a href={doi} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-mono text-[12px] break-all text-navy-800 hover:underline">
                  {doi.replace("https://", "")} <IconExternal width={12} height={12} />
                </a>
              </dd>
            </div>
          )}
          <div className="px-4 py-3">
            <dt className="text-ink/50">Terbitan</dt>
            <dd className="mt-0.5 font-medium">
              <Link href={`/jurnal/terbitan/${t.id}`} className="text-navy-800 hover:underline">
                {labelTerbitan(t)}
              </Link>
            </dd>
          </div>
          {a.halaman && (
            <div className="px-4 py-3">
              <dt className="text-ink/50">Halaman</dt>
              <dd className="mt-0.5 font-medium text-ink/85">{a.halaman}</dd>
            </div>
          )}
          {p.lisensi && (
            <div className="px-4 py-3">
              <dt className="text-ink/50">Lisensi</dt>
              <dd className="mt-0.5 font-medium text-ink/85">{p.lisensi}</dd>
            </div>
          )}
        </dl>
      </aside>
    </div>
  );
}

/* ============================================================ kebijakan dll */

function BagianKebijakan({ k, i }: { k: KebijakanKey; i: number }) {
  const p = useProfilJurnal();
  const info = KEBIJAKAN.find((x) => x.key === k)!;
  return (
    <section id={info.anchor} className="scroll-mt-36 border-b border-ink/10 pb-10 last:border-0">
      <p className="font-mono text-[11px] tracking-[0.2em] text-gold-700">{String(i + 1).padStart(2, "0")}</p>
      <h2 className="mt-1 font-display text-2xl font-semibold text-navy-800 sm:text-[28px]">{info.label}</h2>
      <ArticleBody html={p.kebijakan[k]} className="mt-4" />
    </section>
  );
}

function HalamanKebijakan({ keys, intro, children }: { keys: KebijakanKey[]; intro?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="grid gap-10 lg:grid-cols-[220px_minmax(0,1fr)]">
      <nav className="hidden lg:sticky lg:top-32 lg:block lg:self-start" aria-label="Isi halaman">
        <p className="mb-3 font-sans text-[11px] font-bold tracking-[0.2em] text-ink/45 uppercase">Di halaman ini</p>
        <ul className="space-y-1 border-l border-ink/10 text-[14px]">
          {keys.map((k) => {
            const info = KEBIJAKAN.find((x) => x.key === k)!;
            return (
              <li key={k}>
                <a href={`#${info.anchor}`} className="-ml-px block border-l-2 border-transparent py-1 pl-4 text-ink/65 hover:border-gold-500 hover:text-navy-800">
                  {info.label}
                </a>
              </li>
            );
          })}
        </ul>
      </nav>
      <div className="min-w-0 space-y-10">
        {intro}
        {keys.map((k, i) => (
          <BagianKebijakan key={k} k={k} i={i} />
        ))}
        {children}
      </div>
    </div>
  );
}

function IdentitasJurnal() {
  const p = useProfilJurnal();
  const rows: [string, string][] = (
    [
      ["Nama", p.nama],
      ["Singkatan", p.singkatan],
      ["Akreditasi", p.akreditasi ? `${p.akreditasi}${p.skAkreditasi ? ` · SK ${p.skAkreditasi}` : ""}` : ""],
      ["Penerbit", p.penerbit],
      ["e-ISSN", p.issnOnline || "Dalam proses pengajuan"],
      ["p-ISSN", p.issnCetak || "Dalam proses pengajuan"],
      ["Frekuensi", p.frekuensi],
      ["Bahasa", p.bahasa],
      ["Lisensi", p.lisensi],
    ] as [string, string][]
  ).filter(([, v]) => v);
  return (
    <section className="card grid items-center gap-6 rounded-2xl p-5 sm:grid-cols-[180px_minmax(0,1fr)] sm:p-7">
      <Image src={logoVertikal} alt={`Logo ${p.nama}`} sizes="180px" className="mx-auto h-auto w-[150px] sm:w-[180px]" />
      <div className="min-w-0">
        <p className="eyebrow">Identitas Jurnal</p>
        <dl className="mt-3 grid gap-x-6 gap-y-2 text-[14px] sm:grid-cols-2">
          {rows.map(([k, v]) => (
            <div key={k} className="grid grid-cols-[88px_1fr] gap-2 border-b border-ink/8 pb-2">
              <dt className="text-ink/50">{k}</dt>
              <dd className="font-medium text-ink/85">{v}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

export function TentangView() {
  return <HalamanKebijakan keys={KEBIJAKAN_TENTANG} intro={<IdentitasJurnal />} />;
}

export function PedomanView() {
  return (
    <HalamanKebijakan keys={KEBIJAKAN_PEDOMAN} intro={<KartuTemplat lebar />}>
      <div className="rounded-2xl bg-navy-900 p-6 text-white sm:p-8">
        <p className="font-display text-2xl font-semibold">Siap mengirim naskah?</p>
        <p className="mt-2 max-w-xl text-white/70">Pastikan naskah sudah memenuhi daftar periksa di atas, lalu ikuti langkah pengiriman.</p>
        <Link href="/jurnal/kirim" className="btn-gold mt-5">
          Kirim Naskah <IconArrowRight />
        </Link>
      </div>
    </HalamanKebijakan>
  );
}

function TautanPeneliti({ t }: { t: AnggotaRedaksi }) {
  const l = (
    [
      ["sinta", "SINTA", "bg-[#1d3c84]"],
      ["scholar", "Scholar", "bg-[#4285f4]"],
      ["scopus", "Scopus", "bg-[#e9711c]"],
      ["orcid", "ORCID", "bg-[#a6ce39]"],
    ] as const
  ).filter(([k]) => t[k]);
  if (!l.length) return null;
  return (
    <div className="mt-2.5 flex flex-wrap gap-1.5">
      {l.map(([k, label, bg]) => (
        <a
          key={k}
          href={tautanProfil(k, t[k])}
          target="_blank"
          rel="noopener noreferrer"
          className={`rounded px-1.5 py-0.5 text-[10.5px] font-bold tracking-wide text-white hover:opacity-85 ${bg}`}
        >
          {label}
        </a>
      ))}
    </div>
  );
}

function KelompokTim({ list }: { list: AnggotaRedaksi[] }) {
  const peran = [...new Set(list.map((t) => t.peran || "Anggota Redaksi"))];
  return (
    <div className="space-y-10">
      {peran.map((r) => (
        <section key={r}>
          <h3 className="reveal mb-4 flex items-center gap-3 font-display text-xl font-semibold text-navy-800 sm:text-2xl">
            <span className="h-px w-6 bg-gold-500" aria-hidden />
            {r}
          </h3>
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {list
              .filter((t) => (t.peran || "Anggota Redaksi") === r)
              .map((t, i) => (
                <li key={`${t.nama}-${i}`} className="reveal card rounded-xl px-4 py-3.5">
                  <p className="font-semibold text-ink">{t.nama}</p>
                  {t.afiliasi && <p className="mt-0.5 text-[13px] text-ink/55">{t.afiliasi}</p>}
                  <TautanPeneliti t={t} />
                </li>
              ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

export function RedaksiView() {
  const p = useProfilJurnal();
  if (!p.tim.length) return <Kosong judul="Susunan redaksi segera diumumkan" teks="Daftar dewan redaksi dan mitra bestari sedang disiapkan." />;
  const redaksi = p.tim.filter((t) => !isPenelaah(t.peran));
  const penelaah = p.tim.filter((t) => isPenelaah(t.peran));
  const inst = (l: AnggotaRedaksi[]) => new Set(l.map((t) => t.afiliasi.trim().toLowerCase()).filter(Boolean)).size;
  return (
    <div className="space-y-14">
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {(
          [
            ["Dewan redaksi", redaksi.length],
            ["Institusi redaksi", inst(redaksi)],
            ["Mitra bestari", penelaah.length],
            ["Institusi penelaah", inst(penelaah)],
          ] as [string, number][]
        ).map(([k, v]) => (
          <div key={k} className="card rounded-xl px-4 py-3">
            <dd className="font-display text-2xl font-semibold text-navy-800 tabular-nums">{v}</dd>
            <dt className="text-[12px] text-ink/50">{k}</dt>
          </div>
        ))}
      </dl>
      {redaksi.length > 0 && (
        <section id="dewan-redaksi" className="scroll-mt-36">
          <Judul>Dewan Redaksi</Judul>
          <KelompokTim list={redaksi} />
        </section>
      )}
      {penelaah.length > 0 && (
        <section id="mitra-bestari" className="scroll-mt-36">
          <Judul sub="Penelaah naskah dari berbagai institusi, sesuai bidang keahliannya.">Mitra Bestari</Judul>
          <KelompokTim list={penelaah} />
        </section>
      )}
    </div>
  );
}

/* ==================================================================== kontak */

export function KontakView() {
  const p = useProfilJurnal();
  const wa = p.kontakTelepon.replace(/\D/g, "").replace(/^0/, "62");
  return (
    <div className="grid gap-6 md:grid-cols-2">
      <section className="card rounded-2xl p-6">
        <p className="eyebrow">Alamat Redaksi</p>
        <p className="mt-3 font-display text-xl font-semibold text-navy-800">{p.penerbit || p.nama}</p>
        <p className="mt-2 font-serif text-ink/75">{p.alamat || "Alamat redaksi belum diatur."}</p>
      </section>
      <section className="card rounded-2xl p-6">
        <p className="eyebrow">Kontak Utama</p>
        <p className="mt-3 font-display text-xl font-semibold text-navy-800">{p.kontakNama || `Redaksi ${p.nama}`}</p>
        <dl className="mt-3 space-y-2 text-[14px]">
          <div className="flex gap-3">
            <dt className="w-20 shrink-0 text-ink/50">Email</dt>
            <dd>
              {p.emailRedaksi ? (
                <a href={`mailto:${p.emailRedaksi}`} className="font-medium break-all text-navy-800 hover:underline">
                  {p.emailRedaksi}
                </a>
              ) : (
                <span className="text-ink/55">Belum diatur</span>
              )}
            </dd>
          </div>
          {p.kontakTelepon && (
            <div className="flex gap-3">
              <dt className="w-20 shrink-0 text-ink/50">WhatsApp</dt>
              <dd>
                <a href={`https://wa.me/${wa}`} target="_blank" rel="noopener noreferrer" className="font-medium text-navy-800 hover:underline">
                  {p.kontakTelepon}
                </a>
              </dd>
            </div>
          )}
        </dl>
      </section>
      <section className="rounded-2xl bg-navy-900 p-6 text-white md:col-span-2">
        <p className="font-display text-xl font-semibold">Pertanyaan seputar naskah?</p>
        <p className="mt-1 max-w-2xl text-white/70">Sertakan judul naskah dan nama penulis korespondensi agar redaksi dapat menanggapi lebih cepat.</p>
        <Link href="/jurnal/kirim" className="btn-gold mt-4">
          Langkah Pengiriman <IconArrowRight />
        </Link>
      </section>
    </div>
  );
}

/* ============================================================ indeks penulis */

export function PenulisView() {
  const artikel = useArtikelPublik();
  const terbitan = useTerbitanPublik();
  if (!artikel) return <Memuat />;
  if (!artikel.length) return <Kosong judul="Indeks penulis masih kosong" teks="Daftar penulis akan tersusun otomatis setelah artikel diterbitkan." />;
  const label = new Map((terbitan ?? []).map((t) => [t.id, labelTerbitan(t)]));
  const map = new Map<string, { nama: string; afiliasi: Set<string>; artikel: Artikel[] }>();
  for (const a of artikel)
    for (const x of a.penulis) {
      const key = x.nama.trim().toLowerCase();
      if (!key) continue;
      const v = map.get(key) ?? { nama: x.nama.trim(), afiliasi: new Set<string>(), artikel: [] };
      if (x.afiliasi) v.afiliasi.add(x.afiliasi);
      if (!v.artikel.includes(a)) v.artikel.push(a);
      map.set(key, v);
    }
  const list = [...map.values()].sort((a, b) => a.nama.localeCompare(b.nama, "id"));
  const huruf = [...new Set(list.map((x) => x.nama[0].toUpperCase()))];
  return (
    <div>
      <nav aria-label="Huruf awal" className="mb-8 flex flex-wrap gap-1.5">
        {huruf.map((h) => (
          <a key={h} href={`#huruf-${h}`} className="flex h-9 w-9 items-center justify-center rounded-lg border border-ink/12 font-semibold text-navy-800 hover:bg-navy-800 hover:text-white">
            {h}
          </a>
        ))}
      </nav>
      <div className="space-y-10">
        {huruf.map((h) => (
          <section key={h} id={`huruf-${h}`} className="scroll-mt-36">
            <h2 className="mb-3 flex items-center gap-4 font-display text-3xl font-semibold text-navy-800">
              {h} <span className="h-px flex-1 bg-ink/12" aria-hidden />
            </h2>
            <ul className="divide-y divide-ink/8">
              {list
                .filter((x) => x.nama[0].toUpperCase() === h)
                .map((x) => (
                  <li key={x.nama} className="grid gap-1 py-3 sm:grid-cols-[260px_minmax(0,1fr)] sm:gap-6">
                    <div>
                      <p className="font-semibold text-ink">{x.nama}</p>
                      {x.afiliasi.size > 0 && <p className="text-[12.5px] text-ink/50">{[...x.afiliasi].join("; ")}</p>}
                    </div>
                    <ul className="space-y-1">
                      {x.artikel.map((a) => (
                        <li key={a.id} className="text-[14px]">
                          <Link href={`/jurnal/artikel/${a.id}`} className="font-medium text-navy-800 hover:underline">
                            {a.judul}
                          </Link>
                          <span className="text-ink/45"> · {label.get(a.terbitanId) ?? ""}</span>
                        </li>
                      ))}
                    </ul>
                  </li>
                ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}

export function KirimView() {
  const p = useProfilJurnal();
  const templat = useTemplatUrl();
  const email = p.emailRedaksi.trim();
  const subjek = encodeURIComponent(`Pengiriman Naskah ${p.nama} - [Judul Naskah]`);
  const isi = encodeURIComponent(
    `Yth. Redaksi ${p.nama},\n\nBersama ini saya mengirimkan naskah untuk dipertimbangkan.\n\nJudul: \nPenulis: \nAfiliasi: \nBagian: ${p.bagian.join(" / ")}\n\nSaya menyatakan naskah ini orisinal, belum pernah diterbitkan, dan tidak sedang diajukan ke jurnal lain.\n\nHormat saya,\n`,
  );
  const langkah = [
    ["Unduh templat & siapkan naskah", "Tulis naskah di templat Journal Sahabat, lalu hapus identitas penulis dari naskah utama."],
    ["Periksa kelengkapan", "Pastikan setiap butir Daftar Periksa Pengiriman sudah terpenuhi."],
    ["Kirim ke redaksi", "Lampirkan naskah (.docx) dan lembar identitas penulis melalui email redaksi."],
    ["Pantau proses telaah", "Redaksi mengonfirmasi penerimaan dan menginformasikan hasil telaah lewat email."],
  ];
  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_340px]">
      <div className="min-w-0">
        <Judul sub="Pengiriman naskah tidak dipungut biaya.">Langkah Pengiriman</Judul>
        <ol className="space-y-4">
          {langkah.map(([j, t], i) => (
            <li key={j} className="reveal card flex gap-4 rounded-xl p-4 sm:p-5" style={{ "--i": i } as CSS}>
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-navy-800 font-display text-lg font-semibold text-gold-300">
                {i + 1}
              </span>
              <div>
                <p className="font-semibold text-ink">{j}</p>
                <p className="mt-0.5 text-[14px] text-ink/65">{t}</p>
                {i === 0 && (
                  <a href={templat} {...(templat.startsWith("/") ? { download: "Template-Journal-Sahabat.docx" } : { target: "_blank", rel: "noopener noreferrer" })} className="link-arrow mt-2 inline-flex items-center gap-1 text-[13px] font-semibold text-navy-800">
                    <IconDownload width={14} height={14} /> Unduh templat (.docx)
                  </a>
                )}
              </div>
            </li>
          ))}
        </ol>
        <section className="mt-10">
          <Judul>Daftar Periksa Pengiriman</Judul>
          <ArticleBody html={p.kebijakan.checklist} />
        </section>
      </div>
      <aside className="space-y-5 lg:sticky lg:top-32 lg:self-start">
        <div className="overflow-hidden rounded-2xl bg-navy-900 text-white">
          <div className="p-6">
            <p className="font-mono text-[11px] tracking-[0.2em] text-gold-300 uppercase">Email Redaksi</p>
            <p className="mt-2 font-display text-xl font-semibold break-all">{email || "Belum diatur"}</p>
            <p className="mt-2 text-[13px] text-white/65">
              Gunakan subjek: <span className="text-white/90">Pengiriman Naskah {p.nama} – [Judul Naskah]</span>
            </p>
          </div>
          <div className="border-t border-white/10 p-4">
            {email ? (
              <a href={`mailto:${email}?subject=${subjek}&body=${isi}`} className="btn-gold w-full">
                Tulis Email Pengiriman
              </a>
            ) : (
              <p className="text-center text-[13px] text-white/60">Redaksi belum mengatur alamat email pengiriman.</p>
            )}
          </div>
        </div>
        <KartuTemplat />
        <Link href="/jurnal/pedoman" className="link-arrow inline-flex text-sm font-semibold text-navy-800">
          Baca Pedoman Penulis <IconArrowRight />
        </Link>
      </aside>
    </div>
  );
}

/* ===================================================================== cari */

export function CariView() {
  const router = useRouter();
  const q = useSearchParams().get("q") ?? "";
  const p = useProfilJurnal();
  const artikel = useArtikelPublik();
  const terbitan = useTerbitanPublik();
  const [teks, setTeks] = useState(q);
  const [bagian, setBagian] = useState("");
  const [tahun, setTahun] = useState("");
  // Sinkronkan kotak isian saat ?q= berubah (mis. klik kata kunci)
  const [qLama, setQLama] = useState(q);
  if (q !== qLama) {
    setQLama(q);
    setTeks(q);
  }

  const tahunTerbitan = useMemo(() => new Map((terbitan ?? []).map((t) => [t.id, t.tahun])), [terbitan]);
  const daftarTahun = [...new Set((terbitan ?? []).map((t) => t.tahun))].sort((a, b) => b - a);
  const hasil = (artikel ?? [])
    .filter((a) => cocok(a, q))
    .filter((a) => !bagian || a.bagian === bagian)
    .filter((a) => !tahun || String(tahunTerbitan.get(a.terbitanId) ?? "") === tahun)
    .sort((a, b) => (tahunTerbitan.get(b.terbitanId) ?? 0) - (tahunTerbitan.get(a.terbitanId) ?? 0) || a.urutan - b.urutan);
  const saran = kataKunciTeratas(artikel ?? [], 8);

  return (
    <div className="mx-auto max-w-3xl">
      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          router.replace(teks.trim() ? `/jurnal/cari?q=${encodeURIComponent(teks.trim())}` : "/jurnal/cari", { scroll: false });
        }}
        className="flex gap-2"
      >
        <label className="relative flex-1">
          <span className="sr-only">Kata pencarian</span>
          <IconSearch className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-ink/40" />
          <input
            type="search"
            value={teks}
            onChange={(e) => setTeks(e.target.value)}
            placeholder="Judul, penulis, kata kunci, atau abstrak…"
            className="input pl-10"
            autoFocus
          />
        </label>
        <button type="submit" className="btn-primary shrink-0">
          Cari
        </button>
      </form>

      <div className="mt-3 grid grid-cols-2 gap-2 sm:flex">
        <select value={bagian} onChange={(e) => setBagian(e.target.value)} className="input sm:w-auto" aria-label="Rubrik">
          <option value="">Semua rubrik</option>
          {p.bagian.map((b) => (
            <option key={b}>{b}</option>
          ))}
        </select>
        <select value={tahun} onChange={(e) => setTahun(e.target.value)} className="input sm:w-auto" aria-label="Tahun terbit">
          <option value="">Semua tahun</option>
          {daftarTahun.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
      </div>

      {saran.length > 0 && !q && (
        <div className="mt-4 flex flex-wrap items-center gap-1.5 text-[12.5px]">
          <span className="text-ink/45">Populer:</span>
          {saran.map((k) => (
            <Link key={k.label} href={`/jurnal/cari?q=${encodeURIComponent(k.label)}`} className="rounded-full border border-ink/12 px-2.5 py-0.5 text-ink/70 hover:border-navy-800 hover:text-navy-800">
              {k.label}
            </Link>
          ))}
        </div>
      )}

      <div className="mt-8">
        {!artikel ? (
          <Memuat teks="Memuat artikel…" />
        ) : !artikel.length ? (
          <Kosong judul="Belum ada artikel terbit" teks="Pencarian akan tersedia setelah terbitan pertama dipublikasikan." />
        ) : (
          <>
            <p className="border-b border-ink/10 pb-3 text-[13px] text-ink/55" aria-live="polite">
              {q ? (
                <>
                  <span className="font-semibold text-ink">{hasil.length}</span> hasil untuk “{q}”
                </>
              ) : (
                <>
                  Menampilkan <span className="font-semibold text-ink">{hasil.length}</span> artikel
                </>
              )}
            </p>
            {hasil.length ? (
              hasil.map((a) => <ArtikelItem key={a.id} a={a} />)
            ) : (
              <p className="py-10 text-center font-serif text-ink/60">Tidak ada artikel yang cocok. Coba kata lain atau hapus saringan.</p>
            )}
          </>
        )}
      </div>
    </div>
  );
}
