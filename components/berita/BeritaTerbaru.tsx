"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { IconArrowRight, IconEdit } from "@/components/icons";
import { listBeritaTerbit, type Berita } from "@/lib/berita";
import { isFirebaseConfigured } from "@/lib/firebase";
import BeritaCard from "./BeritaCard";

/** Tiga tulisan terbaru untuk beranda; selalu tampil (dengan ajakan menulis bila masih kosong). */
export default function BeritaTerbaru() {
  const [list, setList] = useState<Berita[] | null>(null);

  useEffect(() => {
    if (!isFirebaseConfigured) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- tanpa database: langsung kosong
      setList([]);
      return;
    }
    listBeritaTerbit()
      .then((l) => setList(l.slice(0, 3)))
      .catch((e) => {
        console.warn("Gagal memuat berita:", e);
        setList([]);
      });
  }, []);

  return (
    <section className="mx-auto mt-20 max-w-6xl px-4 sm:px-6" aria-labelledby="berita-terbaru">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-ink/10 pb-5">
        <div>
          <p className="eyebrow">Kabar keluarga besar</p>
          <h2 id="berita-terbaru" className="mt-4 font-display text-3xl font-medium text-navy-800 sm:text-4xl">
            Berita <em className="italic">terbaru</em>
          </h2>
        </div>
        <div className="flex gap-2">
          <Link href="/berita/kirim" className="btn-outline min-h-10 px-3.5 text-sm">
            <IconEdit /> Kirim tulisan
          </Link>
          <Link href="/berita" className="btn-primary min-h-10 px-3.5 text-sm">
            Semua berita <IconArrowRight />
          </Link>
        </div>
      </div>

      {list === null ? (
        <div className="mt-8 grid gap-8 sm:grid-cols-2 lg:grid-cols-3" aria-busy>
          {Array.from({ length: 3 }, (_, i) => (
            <div key={i} className={`animate-pulse ${i === 2 ? "hidden lg:block" : i === 1 ? "hidden sm:block" : ""}`}>
              <div className="aspect-video rounded-md bg-ink/8" />
              <div className="mt-4 h-3 w-1/3 rounded bg-ink/8" />
              <div className="mt-3 h-5 w-4/5 rounded bg-ink/8" />
            </div>
          ))}
        </div>
      ) : list.length === 0 ? (
        <div className="mt-8 rounded-md border border-dashed border-ink/20 px-6 py-10 text-center">
          <p className="font-display text-xl text-navy-800">Belum ada berita yang terbit.</p>
          <p className="mx-auto mt-2 max-w-md font-serif text-ink/65">
            Punya kabar kegiatan, liputan, atau gagasan? Kirim tulisan — redaktur meninjau sebelum terbit di sini.
          </p>
        </div>
      ) : (
        <div className="mt-8 grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((b, idx) => (
            <BeritaCard key={b.id} b={b} i={idx} />
          ))}
        </div>
      )}
    </section>
  );
}
