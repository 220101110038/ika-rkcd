"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { IconArrowRight, IconCopy, IconEdit, IconPrint, IconShare, IconUp } from "@/components/icons";
import { beritaTerkait, getBerita, keBerita, listBeritaTerbit, readingTime, tagList, type Berita, type BeritaServer } from "@/lib/berita";
import { firebaseErrorMessage } from "@/lib/data";
import { isFirebaseConfigured } from "@/lib/firebase";
import { formatTanggal } from "@/lib/format";
import { useArticle, type TocItem } from "./ArticleBody";
import BeritaCard, { Sampul } from "./BeritaCard";

type State = { kind: "loading" } | { kind: "missing" } | { kind: "error"; message: string } | { kind: "ok"; b: Berita };

export default function BeritaDetailView({ id, awal }: { id: string; awal?: BeritaServer | null }) {
  // Data server tampil seketika; klien tetap mengambil versi terbaru (cache server berumur beberapa menit)
  const [state, setState] = useState<State>(() => (awal ? { kind: "ok", b: keBerita(awal) } : { kind: "loading" }));
  const [semua, setSemua] = useState<Berita[]>([]);

  useEffect(() => {
    if (!isFirebaseConfigured) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- status awal tanpa database
      setState({ kind: "missing" });
      return;
    }
    let live = true;
    getBerita(id)
      .then((b) => {
        if (!live) return;
        setState((cur) => (b ? { kind: "ok", b } : cur.kind === "ok" ? cur : { kind: "missing" }));
        if (b) {
          document.title = `${b.judul} — Berita IKA-PMII Rayon KAWAH`;
          listBeritaTerbit()
            .then((all) => live && setSemua(all))
            .catch(() => undefined);
        }
      })
      .catch((e) => live && setState((cur) => (cur.kind === "ok" ? cur : { kind: "error", message: firebaseErrorMessage(e) })));
    return () => {
      live = false;
    };
  }, [id]);

  if (state.kind === "loading") {
    return (
      <div className="mx-auto max-w-3xl animate-pulse px-4 pt-10" aria-busy>
        <div className="h-3 w-40 rounded bg-ink/8" />
        <div className="mt-5 h-10 w-full rounded bg-ink/8" />
        <div className="mt-3 h-10 w-2/3 rounded bg-ink/8" />
        <div className="mt-6 h-12 w-full rounded bg-ink/8" />
        <div className="mt-10 aspect-video rounded-md bg-ink/8" />
      </div>
    );
  }

  if (state.kind !== "ok") {
    return (
      <div className="mx-auto max-w-lg px-4 py-24 text-center">
        <p className="eyebrow justify-center">Berita</p>
        <h1 className="mt-4 font-display text-3xl font-semibold text-navy-800">
          {state.kind === "error" ? "Gagal memuat tulisan" : "Tulisan tidak ditemukan"}
        </h1>
        <p className="mt-3 font-serif text-ink/65">
          {state.kind === "error" ? state.message : "Tulisan ini belum terbit, sudah dihapus, atau alamatnya keliru."}
        </p>
        <Link href="/berita" className="btn-primary mt-8">
          Kembali ke Berita
        </Link>
      </div>
    );
  }

  return <Artikel b={state.b} semua={semua} />;
}

function Artikel({ b, semua }: { b: Berita; semua: Berita[] }) {
  const { html, toc } = useArticle(b.konten);
  const tags = tagList(b.tag);
  const terbit = b.terbitAt ?? b.createdAt;
  // Tampilkan "diperbarui" hanya bila disunting lebih dari sehari setelah terbit
  const diperbarui = b.updatedAt && terbit && b.updatedAt.getTime() - terbit.getTime() > 86_400_000 ? b.updatedAt : null;

  const idx = semua.findIndex((x) => x.id === b.id);
  const lebihBaru = idx > 0 ? semua[idx - 1] : undefined;
  const lebihLama = idx >= 0 && idx < semua.length - 1 ? semua[idx + 1] : undefined;
  const terkait = beritaTerkait(b, semua, 3);

  const articleRef = useRef<HTMLElement>(null);

  return (
    <>
      <ProgresBaca target={articleRef} />
      <article ref={articleRef} className="pb-24">
        <header className="mx-auto max-w-3xl animate-rise px-4 pt-8 sm:pt-10">
          <nav className="flex flex-wrap items-center gap-1.5 text-xs text-ink/50 print:hidden" aria-label="Remah roti">
            <Link href="/" className="hover:text-navy-700">
              Beranda
            </Link>
            <span aria-hidden>/</span>
            <Link href="/berita" className="hover:text-navy-700">
              Berita
            </Link>
            <span aria-hidden>/</span>
            <Link href={`/berita?kategori=${encodeURIComponent(b.kategori)}`} className="text-gold-700 hover:underline">
              {b.kategori}
            </Link>
          </nav>

          <h1 className="mt-5 font-display text-[2.2rem] leading-[1.08] font-semibold tracking-tight text-balance text-navy-800 sm:text-5xl">
            {b.judul}
          </h1>
          {b.ringkasan && <p className="mt-5 font-serif text-xl leading-relaxed text-ink/65">{b.ringkasan}</p>}

          <div className="mt-7 flex flex-wrap items-center justify-between gap-4 border-y border-ink/10 py-4">
            <div className="flex items-center gap-3">
              <span
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-navy-800 font-display text-base font-semibold text-gold-300"
                aria-hidden
              >
                {inisial(b.penulis)}
              </span>
              <div className="text-sm leading-tight">
                <p className="font-semibold text-ink">{b.penulis}</p>
                <p className="mt-1 text-ink/55">
                  <time dateTime={terbit?.toISOString()}>{formatTanggal(terbit)}</time> · {readingTime(b.konten)} menit baca
                  {diperbarui && (
                    <>
                      {" "}
                      · Diperbarui <time dateTime={diperbarui.toISOString()}>{formatTanggal(diperbarui)}</time>
                    </>
                  )}
                </p>
              </div>
            </div>
            <BagikanBaris judul={b.judul} />
          </div>
        </header>

        <figure className="mx-auto mt-8 max-w-5xl px-4">
          <div className="overflow-hidden rounded-md bg-ink/5">
            <Sampul b={b} width={1600} className="aspect-[16/9] w-full" />
          </div>
          {b.coverCaption && <figcaption className="mt-2.5 text-sm text-ink/55 italic">{b.coverCaption}</figcaption>}
        </figure>

        <div className="mx-auto mt-10 grid max-w-6xl gap-10 px-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,44rem)_minmax(0,1fr)]">
          {/* Kiri: bagikan (layar lebar) */}
          <div className="hidden lg:block print:hidden">
            <div className="sticky top-28 flex flex-col items-end gap-2">
              <span className="mb-1 text-[11px] font-bold tracking-[0.2em] text-ink/40 uppercase">Bagikan</span>
              <TombolBagikan judul={b.judul} vertikal />
            </div>
          </div>

          <div className="min-w-0">
            {toc.length >= 2 && <DaftarIsiRingkas toc={toc} />}

            {b.dateline && (
              <p className="mb-3 font-sans text-sm font-semibold tracking-[0.18em] text-navy-800 uppercase">{b.dateline} —</p>
            )}
            <div className="prose-berita" dangerouslySetInnerHTML={{ __html: html }} />

            {tags.length > 0 && (
              <div className="mt-12 flex flex-wrap items-center gap-2 border-t border-ink/10 pt-6">
                <span className="mr-1 text-xs font-bold tracking-[0.2em] text-ink/40 uppercase">Tag</span>
                {tags.map((t) => (
                  <Link
                    key={t}
                    href={`/berita?tag=${encodeURIComponent(t)}`}
                    className="rounded-full border border-ink/15 px-3 py-1 text-xs text-ink/65 transition hover:border-navy-700 hover:text-navy-800"
                  >
                    #{t}
                  </Link>
                ))}
              </div>
            )}

            <div className="mt-8 flex flex-wrap items-center justify-between gap-3 rounded-md border border-ink/10 bg-white px-5 py-4 print:hidden">
              <p className="text-sm font-semibold text-ink/70">Bermanfaat? Bagikan tulisan ini.</p>
              <TombolBagikan judul={b.judul} />
            </div>

            {(lebihBaru || lebihLama) && (
              <nav className="mt-10 grid gap-4 sm:grid-cols-2 print:hidden" aria-label="Tulisan sebelum dan sesudahnya">
                {lebihLama ? <TautanSebelah b={lebihLama} arah="Sebelumnya" /> : <span />}
                {lebihBaru && <TautanSebelah b={lebihBaru} arah="Berikutnya" kanan />}
              </nav>
            )}

            <aside className="mt-12 flex flex-col items-start justify-between gap-4 rounded-md bg-navy-800 p-6 text-white sm:flex-row sm:items-center print:hidden">
              <div>
                <p className="font-display text-lg">Punya kabar dari keluarga besar KAWAH?</p>
                <p className="mt-1 text-sm text-white/70">Kirim tulisan Anda — redaktur akan meninjau sebelum terbit.</p>
              </div>
              <Link href="/berita/kirim" className="btn-gold shrink-0">
                <IconEdit /> Kirim tulisan
              </Link>
            </aside>
          </div>

          {/* Kanan: daftar isi (layar lebar) */}
          <div className="hidden lg:block print:hidden">
            {toc.length >= 2 && <DaftarIsi toc={toc} />}
          </div>
        </div>

        {terkait.length > 0 && (
          <section className="mx-auto mt-20 max-w-6xl px-4 print:hidden">
            <div className="flex items-end justify-between border-b border-ink/10 pb-3">
              <h2 className="font-display text-2xl font-semibold text-navy-800">Tulisan terkait</h2>
              <Link href="/berita" className="inline-flex items-center gap-1 text-sm font-semibold text-navy-700 hover:underline">
                Semua berita <IconArrowRight />
              </Link>
            </div>
            <div className="mt-8 grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
              {terkait.map((x, i) => (
                <BeritaCard key={x.id} b={x} i={i} />
              ))}
            </div>
          </section>
        )}
      </article>
      <KeAtas />
    </>
  );
}

/* ------------------------------------------------------------- Komponen --- */

function inisial(nama: string): string {
  const p = nama.trim().split(/\s+/).filter(Boolean);
  return ((p[0]?.[0] ?? "") + (p.length > 1 ? p[p.length - 1][0] : "")).toUpperCase() || "?";
}

function ProgresBaca({ target }: { target: React.RefObject<HTMLElement | null> }) {
  const [p, setP] = useState(0);
  useEffect(() => {
    let raf = 0;
    const hitung = () => {
      raf = 0;
      const el = target.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const total = r.height - window.innerHeight;
      setP(total > 0 ? Math.min(1, Math.max(0, -r.top / total)) : 1);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(hitung);
    };
    hitung();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [target]);
  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-50 h-[3px] print:hidden" aria-hidden>
      <div className="h-full origin-left bg-gold-500" style={{ transform: `scaleX(${p})` }} />
    </div>
  );
}

function useBagikan(judul: string) {
  const [url, setUrl] = useState("");
  const [disalin, setDisalin] = useState(false);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- alamat halaman hanya ada di peramban
    setUrl(window.location.href.split("#")[0]);
  }, []);
  const u = encodeURIComponent(url);
  const t = encodeURIComponent(judul);
  return {
    url,
    disalin,
    tautan: [
      { nama: "WhatsApp", href: `https://wa.me/?text=${t}%20${u}`, ikon: <IkonWa /> },
      { nama: "Facebook", href: `https://www.facebook.com/sharer/sharer.php?u=${u}`, ikon: <IkonFb /> },
      { nama: "X", href: `https://x.com/intent/post?text=${t}&url=${u}`, ikon: <IkonX /> },
      { nama: "Telegram", href: `https://t.me/share/url?url=${u}&text=${t}`, ikon: <IkonTg /> },
    ],
    async salin() {
      await navigator.clipboard.writeText(url).catch(() => undefined);
      setDisalin(true);
      setTimeout(() => setDisalin(false), 1800);
    },
  };
}

const bulat =
  "flex h-9 w-9 items-center justify-center rounded-full border border-ink/15 bg-white text-ink/65 transition hover:border-navy-700 hover:bg-navy-800 hover:text-white";

function TombolBagikan({ judul, vertikal }: { judul: string; vertikal?: boolean }) {
  const s = useBagikan(judul);
  return (
    <div className={`flex gap-2 ${vertikal ? "flex-col" : "flex-wrap"}`}>
      {s.tautan.map((l) => (
        <a key={l.nama} href={l.href} target="_blank" rel="noopener noreferrer" className={bulat} aria-label={`Bagikan ke ${l.nama}`} title={l.nama}>
          {l.ikon}
        </a>
      ))}
      <button type="button" onClick={s.salin} className={bulat} aria-label="Salin tautan" title={s.disalin ? "Tautan disalin" : "Salin tautan"}>
        {s.disalin ? <span className="text-[10px] font-bold">OK</span> : <IconCopy width={16} height={16} />}
      </button>
      <button type="button" onClick={() => window.print()} className={bulat} aria-label="Cetak tulisan" title="Cetak">
        <IconPrint width={16} height={16} />
      </button>
    </div>
  );
}

/** Baris bagikan di bawah judul: tombol bawaan perangkat bila ada, selain itu ikon. */
function BagikanBaris({ judul }: { judul: string }) {
  const [native, setNative] = useState(false);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- dukungan Web Share hanya diketahui di peramban
    setNative(typeof navigator.share === "function" && window.matchMedia("(pointer: coarse)").matches);
  }, []);
  if (native) {
    return (
      <button
        type="button"
        className="btn-outline min-h-9 px-3.5 text-sm print:hidden"
        onClick={() => navigator.share({ title: judul, url: window.location.href.split("#")[0] }).catch(() => undefined)}
      >
        <IconShare width={16} height={16} /> Bagikan
      </button>
    );
  }
  return (
    <div className="lg:hidden print:hidden">
      <TombolBagikan judul={judul} />
    </div>
  );
}

function useBagianAktif(toc: TocItem[]): string {
  const [aktif, setAktif] = useState("");
  useEffect(() => {
    const els = toc.map((t) => document.getElementById(t.id)).filter((e): e is HTMLElement => !!e);
    if (!els.length) return;
    const io = new IntersectionObserver(
      (entries) => {
        const terlihat = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (terlihat[0]) setAktif(terlihat[0].target.id);
      },
      { rootMargin: "-90px 0px -65% 0px" },
    );
    els.forEach((e) => io.observe(e));
    return () => io.disconnect();
  }, [toc]);
  return aktif;
}

function DaftarIsi({ toc }: { toc: TocItem[] }) {
  const aktif = useBagianAktif(toc);
  return (
    <nav className="sticky top-28" aria-label="Daftar isi">
      <p className="text-[11px] font-bold tracking-[0.2em] text-ink/40 uppercase">Daftar isi</p>
      <ol className="mt-3 space-y-0.5 border-l border-ink/10">
        {toc.map((t) => (
          <li key={t.id}>
            <a
              href={`#${t.id}`}
              className={`-ml-px block border-l-2 py-1.5 text-[13px] leading-snug transition ${t.level === 3 ? "pl-6" : "pl-3"} ${
                aktif === t.id ? "border-gold-500 font-semibold text-navy-800" : "border-transparent text-ink/55 hover:text-ink"
              }`}
            >
              {t.text}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}

function DaftarIsiRingkas({ toc }: { toc: TocItem[] }) {
  return (
    <details className="group mb-8 rounded-md border border-ink/10 bg-white lg:hidden print:hidden">
      <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3 text-sm font-semibold text-navy-800">
        Daftar isi <span className="text-xs font-normal text-ink/45 group-open:hidden">{toc.length} bagian</span>
      </summary>
      <ol className="border-t border-ink/10 px-4 py-3">
        {toc.map((t) => (
          <li key={t.id}>
            <a href={`#${t.id}`} className={`block py-1.5 text-sm text-ink/70 hover:text-navy-800 ${t.level === 3 ? "pl-4" : ""}`}>
              {t.text}
            </a>
          </li>
        ))}
      </ol>
    </details>
  );
}

function TautanSebelah({ b, arah, kanan }: { b: Berita; arah: string; kanan?: boolean }) {
  return (
    <Link
      href={`/berita/${b.id}`}
      className={`group rounded-md border border-ink/10 bg-white p-4 transition hover:border-navy-700 ${kanan ? "sm:text-right" : ""}`}
    >
      <span className="text-[11px] font-bold tracking-[0.2em] text-ink/40 uppercase">
        {kanan ? `${arah} →` : `← ${arah}`}
      </span>
      <span className="mt-1.5 line-clamp-2 block font-display text-base leading-snug font-medium text-navy-800 group-hover:underline group-hover:decoration-gold-500 group-hover:underline-offset-4">
        {b.judul}
      </span>
    </Link>
  );
}

function KeAtas() {
  const [tampil, setTampil] = useState(false);
  useEffect(() => {
    const onScroll = () => setTampil(window.scrollY > 900);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  return (
    <button
      type="button"
      onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
      aria-label="Kembali ke atas"
      className={`fixed right-4 bottom-[calc(6.5rem+env(safe-area-inset-bottom))] z-30 lg:right-6 lg:bottom-6 flex h-11 w-11 items-center justify-center rounded-full bg-navy-800 text-white shadow-lg transition duration-300 hover:bg-navy-700 print:hidden ${
        tampil ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-3 opacity-0"
      }`}
    >
      <IconUp />
    </button>
  );
}

/* Ikon berbagi sederhana bergaya garis, selaras dengan set ikon situs */
const ik = { width: 16, height: 16, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const IkonWa = () => (
  <svg {...ik}>
    <path d="M3.5 20.5 5 16a8.5 8.5 0 1 1 3.2 3.2z" />
    <path d="M9 9.5c0 3 2.5 5.5 5.5 5.5l1-1.5-2-1-1 .8a4 4 0 0 1-2-2l.8-1-1-2z" />
  </svg>
);
const IkonFb = () => (
  <svg {...ik}>
    <path d="M14 21v-7.5h2.6l.4-3H14V8.7c0-.9.3-1.5 1.6-1.5H17V4.5a19 19 0 0 0-2.3-.1C12.4 4.4 11 5.8 11 8.3v2.2H8.5v3H11V21" />
  </svg>
);
const IkonX = () => (
  <svg {...ik}>
    <path d="M4 4l16 16M20 4 4 20" />
  </svg>
);
const IkonTg = () => (
  <svg {...ik}>
    <path d="M21 4 3 11.5l6 2.2L18 7l-7 8 6.5 5z" />
  </svg>
);
