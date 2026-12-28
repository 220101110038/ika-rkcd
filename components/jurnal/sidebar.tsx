"use client";

import Image from "next/image";
import Link from "next/link";
import { IconArrowRight, IconChart, IconDownload, IconExternal, IconEye } from "@/components/icons";
import { useArtikelPublik, useKunjunganJurnal, useProfilJurnal, useTerbitanPublik } from "@/lib/hooks";
import { KEBIJAKAN, KEBIJAKAN_PEDOMAN, TEMPLAT_BAWAAN, daftarKata, namaPenulis, type Artikel } from "@/lib/jurnal";
import ikonJurnal from "@/public/jurnal/Ikon_Journal_Sahabat.png";
import { InfoJurnal } from "./shared";

/** Judul kecil seragam untuk setiap widget samping. */
function JudulWidget({ children }: { children: React.ReactNode }) {
  return (
    <p className="border-b border-ink/10 bg-paper-2/40 px-4 py-3 font-sans text-[11px] font-bold tracking-[0.2em] text-navy-700 uppercase">{children}</p>
  );
}

export function useTemplatUrl() {
  const p = useProfilJurnal();
  return p.templatUrl.trim() || TEMPLAT_BAWAAN;
}

/** Pratinjau mini halaman templat (bukan gambar, agar selalu tajam). */
function MiniHalaman() {
  return (
    <div aria-hidden className="relative h-[92px] w-[70px] shrink-0 rotate-[-4deg] rounded-[3px] bg-white p-2 shadow-[0_10px_24px_-12px_rgb(11_22_71/0.6)] ring-1 ring-ink/10">
      <div className="flex items-center gap-1">
        <Image src={ikonJurnal} alt="" sizes="20px" className="h-2.5 w-2.5 object-contain" />
        <span className="h-1 w-8 rounded bg-navy-800" />
      </div>
      <span className="mt-1 block h-[2px] w-full bg-gold-500" />
      <span className="mt-1.5 block h-1.5 w-11/12 rounded-sm bg-navy-800/80" />
      <span className="mt-0.5 block h-1.5 w-2/3 rounded-sm bg-navy-800/80" />
      <div className="mt-1.5 grid grid-cols-[1fr_2fr] gap-1">
        <span className="h-5 rounded-sm bg-[#f6f2e9]" />
        <span className="space-y-0.5">
          {[0, 1, 2].map((i) => (
            <span key={i} className="block h-[2px] rounded bg-ink/25" />
          ))}
        </span>
      </div>
      {[0, 1, 2].map((i) => (
        <span key={i} className={`mt-1 block h-[2px] rounded bg-ink/20 ${i === 2 ? "w-2/3" : ""}`} />
      ))}
      <span className="absolute right-1 bottom-1 rounded-[2px] bg-[#2b579a] px-1 font-mono text-[6px] font-bold text-white">DOCX</span>
    </div>
  );
}

/** Kartu unduh templat naskah. `lebar` dipakai di halaman Pedoman & Kirim. */
export function KartuTemplat({ lebar = false }: { lebar?: boolean }) {
  const url = useTemplatUrl();
  const lokal = url.startsWith("/");
  return (
    <div
      className={`relative overflow-hidden rounded-xl border border-gold-500/40 bg-[linear-gradient(135deg,#fffaf0,#f6f2e9)] ${lebar ? "p-5 sm:p-6" : "p-4"}`}
    >
      <div className={`flex gap-4 ${lebar ? "items-center" : "items-start"}`}>
        <MiniHalaman />
        <div className="min-w-0">
          <p className="font-mono text-[10.5px] tracking-[0.2em] text-gold-700 uppercase">Templat Naskah</p>
          <p className={`mt-1 font-display font-semibold text-navy-800 ${lebar ? "text-xl sm:text-2xl" : "text-[17px] leading-snug"}`}>
            Tulis langsung di format Journal Sahabat
          </p>
          <p className="mt-1 text-[12.5px] text-ink/60">
            Microsoft Word (.docx) · gaya judul, abstrak dwibahasa, tabel, dan lembar identitas penulis sudah siap.
          </p>
          {lebar && (
            <a href={url} {...(lokal ? { download: "Template-Journal-Sahabat.docx" } : { target: "_blank", rel: "noopener noreferrer" })} className="btn-primary mt-4">
              <IconDownload /> Unduh Templat
            </a>
          )}
        </div>
      </div>
      {!lebar && (
        <a href={url} {...(lokal ? { download: "Template-Journal-Sahabat.docx" } : { target: "_blank", rel: "noopener noreferrer" })} className="btn-primary mt-4 w-full">
          <IconDownload /> Unduh Templat
        </a>
      )}
    </div>
  );
}

function MenuKebijakan() {
  return (
    <nav className="card overflow-hidden rounded-xl text-[14px]" aria-label="Kebijakan jurnal">
      <JudulWidget>Kebijakan Jurnal</JudulWidget>
      <div className="p-2">
        {KEBIJAKAN.map((k) => (
          <Link
            key={k.key}
            href={KEBIJAKAN_PEDOMAN.includes(k.key) ? `/jurnal/pedoman#${k.anchor}` : `/jurnal/tentang#${k.anchor}`}
            className="flex items-center justify-between rounded-md px-3 py-2 font-medium text-ink/75 hover:bg-paper-2/60 hover:text-navy-800"
          >
            {k.label} <span className="text-ink/30">›</span>
          </Link>
        ))}
      </div>
    </nav>
  );
}

function Pengindeks() {
  const p = useProfilJurnal();
  if (!p.pengindeks.length) return null;
  return (
    <div className="card overflow-hidden rounded-xl">
      <JudulWidget>Diindeks Oleh</JudulWidget>
      <ul className="divide-y divide-ink/8 text-[13.5px]">
        {p.pengindeks.map((x) => (
          <li key={x.nama}>
            {x.url ? (
              <a href={x.url} target="_blank" rel="noopener noreferrer" className="flex items-center justify-between gap-2 px-4 py-2.5 font-medium text-navy-800 hover:bg-paper-2/50">
                {x.nama} <IconExternal width={12} height={12} className="text-ink/35" />
              </a>
            ) : (
              <span className="block px-4 py-2.5 font-medium text-ink/80">{x.nama}</span>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Kata kunci terbanyak dari artikel terbit, menuju halaman pencarian. */
export function kataKunciTeratas(list: Artikel[], max = 18) {
  const hitung = new Map<string, { label: string; n: number }>();
  for (const a of list)
    for (const k of daftarKata(a.kataKunci)) {
      const key = k.toLowerCase();
      const v = hitung.get(key);
      if (v) v.n++;
      else hitung.set(key, { label: k, n: 1 });
    }
  return [...hitung.values()].sort((a, b) => b.n - a.n || a.label.localeCompare(b.label)).slice(0, max);
}

function AwanKataKunci({ list }: { list: Artikel[] }) {
  const kata = kataKunciTeratas(list);
  if (!kata.length) return null;
  const maks = kata[0].n;
  return (
    <div className="card overflow-hidden rounded-xl">
      <JudulWidget>Kata Kunci</JudulWidget>
      <div className="flex flex-wrap gap-1.5 p-4">
        {kata.map((k) => (
          <Link
            key={k.label}
            href={`/jurnal/cari?q=${encodeURIComponent(k.label)}`}
            className={`rounded-full border px-2.5 py-1 transition-colors hover:border-navy-800 hover:bg-navy-800 hover:text-white ${
              k.n === maks && maks > 1 ? "border-gold-500/60 bg-gold-500/15 text-[13px] font-semibold text-navy-800" : "border-ink/12 text-[12.5px] text-ink/70"
            }`}
          >
            {k.label}
          </Link>
        ))}
      </div>
    </div>
  );
}

function Terpopuler({ list }: { list: Artikel[] }) {
  const top = [...list]
    .filter((a) => a.dilihat > 0)
    .sort((a, b) => b.dilihat - a.dilihat)
    .slice(0, 5);
  if (!top.length) return null;
  return (
    <div className="card overflow-hidden rounded-xl">
      <JudulWidget>Paling Banyak Dibaca</JudulWidget>
      <ol className="divide-y divide-ink/8">
        {top.map((a, i) => (
          <li key={a.id}>
            <Link href={`/jurnal/artikel/${a.id}`} className="group flex gap-3 px-4 py-3">
              <span className="font-display text-2xl leading-none font-semibold text-gold-500">{i + 1}</span>
              <span className="min-w-0">
                <span className="line-clamp-2 text-[13.5px] leading-snug font-semibold text-navy-800 group-hover:underline">{a.judul}</span>
                <span className="mt-0.5 block truncate text-[12px] text-ink/50">{namaPenulis(a).join(", ")}</span>
                <span className="mt-1 inline-flex items-center gap-1 text-[11.5px] text-ink/45">
                  <IconEye width={12} height={12} /> {a.dilihat.toLocaleString("id-ID")} kali dibaca
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ol>
    </div>
  );
}

function Statistik({ list }: { list: Artikel[] }) {
  const terbitan = useTerbitanPublik();
  const kunjungan = useKunjunganJurnal() ?? 0;
  const penulis = new Set(list.flatMap((a) => namaPenulis(a).map((n) => n.toLowerCase())));
  const angka: [string, number][] = [
    ["Terbitan", terbitan?.length ?? 0],
    ["Artikel", list.length],
    ["Penulis", penulis.size],
    ["Dibaca", list.reduce((s, a) => s + a.dilihat, 0)],
    ["Diunduh", list.reduce((s, a) => s + a.diunduh, 0)],
    ["Pengunjung", kunjungan],
  ];
  return (
    <div className="card overflow-hidden rounded-xl">
      <JudulWidget>
        <span className="inline-flex items-center gap-1.5">
          <IconChart width={13} height={13} /> Statistik Jurnal
        </span>
      </JudulWidget>
      <dl className="grid grid-cols-2 divide-x divide-y divide-ink/8">
        {angka.map(([k, v]) => (
          <div key={k} className="px-4 py-3">
            <dd className="font-display text-2xl font-semibold text-navy-800 tabular-nums">{v.toLocaleString("id-ID")}</dd>
            <dt className="text-[12px] text-ink/50">{k}</dt>
          </div>
        ))}
      </dl>
    </div>
  );
}

/** Kolom samping standar jurnal (seperti blok samping OJS). */
export function JurnalSidebar() {
  const list = useArtikelPublik() ?? [];
  return (
    <aside className="space-y-5 lg:sticky lg:top-32 lg:self-start print:hidden">
      <Link
        href="/jurnal/kirim"
        className="lift group flex items-center justify-between gap-3 rounded-xl bg-navy-900 px-5 py-4 text-white shadow-[0_18px_36px_-24px_rgb(11_22_71/0.9)]"
      >
        <span>
          <span className="block font-mono text-[10.5px] tracking-[0.2em] text-gold-300 uppercase">Make a Submission</span>
          <span className="mt-0.5 block font-display text-lg font-semibold">Kirim Naskah</span>
        </span>
        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gold-500 text-navy-900 transition-transform group-hover:translate-x-1">
          <IconArrowRight />
        </span>
      </Link>
      <KartuTemplat />
      <InfoJurnal tombol={false} />
      <Pengindeks />
      <Terpopuler list={list} />
      <AwanKataKunci list={list} />
      <MenuKebijakan />
      <Statistik list={list} />
    </aside>
  );
}
