"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { IconArrowRight, IconCopy, IconEdit } from "@/components/icons";
import { getBerita, listBeritaTerbit, readingTime, tagList, type Berita } from "@/lib/berita";
import { firebaseErrorMessage } from "@/lib/data";
import { isFirebaseConfigured } from "@/lib/firebase";
import { formatTanggal } from "@/lib/format";
import ArticleBody from "./ArticleBody";
import BeritaCard, { Sampul } from "./BeritaCard";

type State = { kind: "loading" } | { kind: "missing" } | { kind: "error"; message: string } | { kind: "ok"; b: Berita };

export default function BeritaDetailView({ id }: { id: string }) {
  const [state, setState] = useState<State>({ kind: "loading" });
  const [lain, setLain] = useState<Berita[]>([]);
  const [copied, setCopied] = useState(false);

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
        setState(b ? { kind: "ok", b } : { kind: "missing" });
        if (b) {
          document.title = `${b.judul} — Berita IKA-PMII Rayon KAWAH`;
          listBeritaTerbit()
            .then((all) => live && setLain(all.filter((x) => x.id !== b.id).slice(0, 3)))
            .catch(() => undefined);
        }
      })
      .catch((e) => live && setState({ kind: "error", message: firebaseErrorMessage(e) }));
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

  const b = state.b;
  const tags = tagList(b.tag);

  async function share() {
    const url = window.location.href;
    if (navigator.share) {
      await navigator.share({ title: b.judul, url }).catch(() => undefined);
      return;
    }
    await navigator.clipboard.writeText(url).catch(() => undefined);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  return (
    <article className="pb-24">
      <header className="mx-auto max-w-3xl animate-rise px-4 pt-8 sm:pt-10">
        <nav className="text-xs text-ink/50" aria-label="Remah roti">
          <Link href="/berita" className="hover:text-navy-700">
            Berita
          </Link>{" "}
          / <span className="text-gold-700">{b.kategori}</span>
        </nav>
        <h1 className="mt-4 font-display text-4xl leading-[1.08] font-semibold tracking-tight text-navy-800 sm:text-5xl">{b.judul}</h1>
        {b.ringkasan && <p className="mt-5 font-serif text-xl leading-relaxed text-ink/65">{b.ringkasan}</p>}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-y border-ink/10 py-3 text-sm">
          <p className="text-ink/60">
            Oleh <span className="font-semibold text-ink">{b.penulis}</span> · {formatTanggal(b.terbitAt ?? b.createdAt)} ·{" "}
            {readingTime(b.konten)} menit baca
          </p>
          <button type="button" className="btn-ghost min-h-9 px-3 text-xs" onClick={share}>
            <IconCopy /> {copied ? "Tautan disalin" : "Bagikan"}
          </button>
        </div>
      </header>

      <figure className="mx-auto mt-8 max-w-4xl px-4">
        <Sampul b={b} width={1400} className="aspect-video w-full rounded-md" />
        {b.coverCaption && <figcaption className="mt-2 text-sm text-ink/50 italic">{b.coverCaption}</figcaption>}
      </figure>

      <div className="mx-auto mt-10 max-w-3xl px-4">
        {b.dateline && (
          <p className="mb-3 font-sans text-sm font-semibold tracking-[0.18em] text-navy-800 uppercase">{b.dateline}</p>
        )}
        <ArticleBody html={b.konten} />

        {tags.length > 0 && (
          <div className="mt-10 flex flex-wrap gap-2 border-t border-ink/10 pt-6">
            {tags.map((t) => (
              <span key={t} className="rounded-full border border-ink/15 px-3 py-1 text-xs text-ink/60">
                #{t}
              </span>
            ))}
          </div>
        )}

        <aside className="mt-12 flex flex-col items-start justify-between gap-4 rounded-md bg-navy-800 p-6 text-white sm:flex-row sm:items-center">
          <div>
            <p className="font-display text-lg">Punya kabar dari keluarga besar KAWAH?</p>
            <p className="mt-1 text-sm text-white/70">Kirim tulisan Anda — redaktur akan meninjau sebelum terbit.</p>
          </div>
          <Link href="/berita/kirim" className="btn-gold shrink-0">
            <IconEdit /> Kirim tulisan
          </Link>
        </aside>
      </div>

      {lain.length > 0 && (
        <section className="mx-auto mt-20 max-w-6xl px-4">
          <div className="flex items-end justify-between border-b border-ink/10 pb-3">
            <h2 className="font-display text-2xl font-semibold text-navy-800">Tulisan lainnya</h2>
            <Link href="/berita" className="inline-flex items-center gap-1 text-sm font-semibold text-navy-700 hover:underline">
              Semua <IconArrowRight />
            </Link>
          </div>
          <div className="mt-8 grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
            {lain.map((x, idx) => (
              <BeritaCard key={x.id} b={x} i={idx} />
            ))}
          </div>
        </section>
      )}
    </article>
  );
}
