"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { IconEdit, IconSearch, IconX } from "@/components/icons";
import { BERITA_KATEGORI, excerpt, listBeritaTerbit, tagList, type Berita } from "@/lib/berita";
import { firebaseErrorMessage } from "@/lib/data";
import { isFirebaseConfigured } from "@/lib/firebase";
import BeritaCard, { Meta, Sampul } from "./BeritaCard";

const PAGE = 9;

export default function BeritaListView() {
  const [list, setList] = useState<Berita[] | null>(null);
  const [error, setError] = useState("");
  const [kat, setKat] = useState<string>("Semua");
  const [q, setQ] = useState("");
  const [shown, setShown] = useState(PAGE);

  useEffect(() => {
    if (!isFirebaseConfigured) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- status awal tanpa database
      setList([]);
      return;
    }
    listBeritaTerbit()
      .then(setList)
      .catch((e) => {
        setError(firebaseErrorMessage(e));
        setList([]);
      });
  }, []);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return (list ?? []).filter((b) => {
      if (kat !== "Semua" && b.kategori !== kat) return false;
      if (!needle) return true;
      return [b.judul, b.penulis, b.tag, b.ringkasan].some((s) => s.toLowerCase().includes(needle));
    });
  }, [list, kat, q]);

  const featured = !q && kat === "Semua" ? filtered[0] : undefined;
  const rest = featured ? filtered.slice(1) : filtered;

  return (
    <div className="mx-auto max-w-6xl px-4 pb-24">
      <div className="flex flex-col gap-4 border-y border-ink/10 py-4 md:flex-row md:items-center md:justify-between">
        <div className="-mx-1 flex gap-1 overflow-x-auto px-1" role="tablist" aria-label="Kategori">
          {["Semua", ...BERITA_KATEGORI].map((k) => (
            <button
              key={k}
              type="button"
              role="tab"
              aria-selected={kat === k}
              onClick={() => {
                setKat(k);
                setShown(PAGE);
              }}
              className={`rounded-md px-3.5 py-2 text-sm font-semibold whitespace-nowrap transition ${
                kat === k ? "bg-navy-800 text-white" : "text-ink/60 hover:bg-ink/5 hover:text-ink"
              }`}
            >
              {k}
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          <label className="relative flex-1 md:w-72">
            <span className="sr-only">Cari tulisan</span>
            <IconSearch className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-ink/40" />
            <input
              className="input py-2 pr-9 pl-9 text-sm"
              placeholder="Cari judul, penulis, tag…"
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setShown(PAGE);
              }}
            />
            {q && (
              <button
                type="button"
                className="absolute top-1/2 right-2 -translate-y-1/2 p-1 text-ink/45 hover:text-ink"
                onClick={() => setQ("")}
                aria-label="Hapus pencarian"
              >
                <IconX />
              </button>
            )}
          </label>
          <Link href="/berita/kirim" className="btn-gold shrink-0 px-3.5 text-sm">
            <IconEdit /> <span className="hidden sm:inline">Kirim tulisan</span>
          </Link>
        </div>
      </div>

      {error && <p className="mt-6 rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-800">{error}</p>}

      {list === null ? (
        <div className="mt-10 grid gap-10 sm:grid-cols-2 lg:grid-cols-3" aria-busy>
          {Array.from({ length: 3 }, (_, i) => (
            <div key={i} className="animate-pulse">
              <div className="aspect-video rounded-md bg-ink/8" />
              <div className="mt-4 h-3 w-1/3 rounded bg-ink/8" />
              <div className="mt-3 h-5 w-4/5 rounded bg-ink/8" />
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="mx-auto mt-16 max-w-md text-center">
          <p className="font-display text-2xl text-navy-800">{list.length ? "Tidak ada tulisan yang cocok." : "Belum ada berita."}</p>
          <p className="mt-2 font-serif text-ink/60">
            {list.length
              ? "Coba kata kunci atau kategori lain."
              : "Punya kabar kegiatan, liputan, atau gagasan? Kirimkan tulisan Anda untuk ditinjau redaktur."}
          </p>
          {!list.length && (
            <Link href="/berita/kirim" className="btn-primary mt-6">
              <IconEdit /> Kirim tulisan pertama
            </Link>
          )}
        </div>
      ) : (
        <>
          {featured && (
            <Link href={`/berita/${featured.id}`} className="group enter mt-10 grid items-center gap-6 md:grid-cols-[1.35fr_1fr] md:gap-10">
              <div className="overflow-hidden rounded-md">
                <Sampul b={featured} width={1200} className="aspect-video w-full transition duration-700 group-hover:scale-[1.02]" />
              </div>
              <div>
                <Meta b={featured} />
                <h2 className="mt-3 font-display text-3xl leading-tight font-semibold text-navy-800 group-hover:underline group-hover:decoration-gold-500 group-hover:underline-offset-[6px] sm:text-4xl">
                  {featured.judul}
                </h2>
                <p className="mt-4 line-clamp-4 font-serif text-lg leading-relaxed text-ink/70">
                  {featured.ringkasan || excerpt(featured.konten, 240)}
                </p>
                <p className="mt-5 text-sm text-ink/55">
                  Oleh <span className="font-semibold text-ink/80">{featured.penulis}</span>
                  {tagList(featured.tag).length > 0 && <> · {tagList(featured.tag).slice(0, 3).join(", ")}</>}
                </p>
              </div>
            </Link>
          )}

          {rest.length > 0 && (
            <div className={`grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3 ${featured ? "mt-14 border-t border-ink/10 pt-12" : "mt-10"}`}>
              {rest.slice(0, shown).map((b, idx) => (
                <BeritaCard key={b.id} b={b} i={idx} />
              ))}
            </div>
          )}

          {rest.length > shown && (
            <div className="mt-12 text-center">
              <button type="button" className="btn-outline" onClick={() => setShown((n) => n + PAGE)}>
                Muat lebih banyak
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
