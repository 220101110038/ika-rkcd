"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { IconArrowRight, IconSearch } from "@/components/icons";
import BeritaTerbaru from "@/components/berita/BeritaTerbaru";
import KartuAnggota from "@/components/kta/KartuAnggota";
import CountUp from "@/components/motion/CountUp";
import TiltCard from "@/components/motion/TiltCard";
import { MountainEdge } from "@/components/site/Kawah";
import { pilihBlanko } from "@/lib/blanko";
import { useDaftarBlanko, useNiaConfig, useSiteSettings, useStats } from "@/lib/hooks";
import { DEFAULT_NIA, SAMPLE_PARTS, SCOPE_INFO, renderNia } from "@/lib/nia";
import type { PublicAnggota } from "@/lib/types";

const TOKEN_LABEL: Record<string, string> = {
  ANGKATAN: "Angkatan",
  ANGKATAN2: "Angkatan",
  LAHIR: "Tahun lahir",
  LAHIR2: "Tahun lahir",
  BLNLAHIR: "Bulan lahir",
  TGLLAHIR: "Tgl. lahir",
  DAFTAR: "Tahun daftar",
  DAFTAR2: "Tahun daftar",
  JK: "Jenis kelamin",
  URUT: "Nomor urut",
};

/** Pecah NIA contoh menjadi bagian-bagian bertanda sesuai token rumus. */
function niaParts(format: string) {
  const out: { text: string; label?: string }[] = [];
  const re = /\{([A-Z0-9]+)(?::(\d+))?\}/g;
  let last = 0;
  for (const m of format.matchAll(re)) {
    if (m.index > last) out.push({ text: format.slice(last, m.index) });
    const v = renderNia(m[0], SAMPLE_PARTS, 7);
    out.push({ text: typeof v === "string" ? v : "?", label: TOKEN_LABEL[m[1]] ?? m[1] });
    last = m.index + m[0].length;
  }
  if (last < format.length) out.push({ text: format.slice(last) });
  return out;
}

export default function HomeView() {
  const s = useSiteSettings();
  const nia = useNiaConfig() ?? DEFAULT_NIA;
  const stats = useStats();
  // Contoh kartu memakai blanko periode berjalan bila admin sudah mengunggahnya
  const daftarBlanko = useDaftarBlanko();
  const blanko = daftarBlanko ? pilihBlanko(daftarBlanko.daftar, String(new Date().getFullYear())) : null;
  const contohNia = renderNia(nia.format, SAMPLE_PARTS, 7);
  const contoh: PublicAnggota = {
    nia: typeof contohNia === "string" ? contohNia : "20192001007",
    // Anggota fiktif ("Fulan" = nama samaran lazim) — hanya contoh tampilan kartu
    nama: "Muhammad Fulan Hakim",
    status: "Terverifikasi",
    data: {
      angkatan: SAMPLE_PARTS.angkatan,
      tempatLahir: "Malang",
      tanggalLahir: SAMPLE_PARTS.tanggalLahir,
      alamat: "Karangbesuki, Sukun, Kota Malang",
      foto: "/contoh-pasfoto.svg",
    },
    diverifikasi: null,
    updatedAt: null,
  };

  return (
    <>
      {/* ---------------------------------------------------------------- Pembuka */}
      <section className="mx-auto grid max-w-6xl items-center gap-12 overflow-x-clip px-5 pt-8 pb-16 sm:pb-20 sm:px-6 md:pt-10 lg:grid-cols-[1fr_1.1fr] lg:gap-14 lg:pt-8 lg:pb-24">
        <div>
          <p className="eyebrow enter" style={{ "--i": 0 } as React.CSSProperties}>
            Database Alumni &amp; Kader
          </p>
          <h1 style={{ "--i": 1 } as React.CSSProperties} className="enter mt-4 font-display text-[2.6rem] leading-[1.04] sm:mt-5 font-semibold tracking-tight text-balance text-navy-800 sm:text-6xl lg:text-7xl">
            Satu KAWAH sejuta{" "}
            <em className="draw-underline font-medium text-navy-700 italic">
              Kiprah.
            </em>
          </h1>
          <p style={{ "--i": 2 } as React.CSSProperties} className="enter mt-5 max-w-lg font-serif text-[16.5px] leading-[1.7] text-ink/75 sm:mt-7 sm:text-lg sm:leading-relaxed">{s.deskripsi}</p>
          <div style={{ "--i": 3 } as React.CSSProperties} className="enter mt-7 grid grid-cols-[1.35fr_1fr] gap-2.5 sm:mt-9 sm:flex sm:flex-wrap sm:items-center sm:gap-3">
            <Link href="/daftar" className="btn-primary min-h-12 px-4 py-3 text-[15px] sm:px-6 sm:text-base">
              Mulai pendataan <IconArrowRight />
            </Link>
            <Link href="/cek-data" className="btn-outline min-h-12 px-4 py-3 text-[15px] sm:px-6 sm:text-base">
              <IconSearch /> Cek KTA
            </Link>
          </div>
          <ul
            style={{ "--i": 4 } as React.CSSProperties}
            className="enter mt-6 flex flex-wrap gap-x-5 gap-y-2 text-[13px] font-semibold text-ink/60 sm:mt-8 sm:text-sm"
          >
            {["NIA otomatis", "KTA digital", "Cek kapan saja"].map((t) => (
              <li key={t} className="flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rotate-45 bg-gold-500" aria-hidden />
                {t}
              </li>
            ))}
          </ul>
        </div>

        {/* Contoh KTA sisi depan dengan data anggota fiktif */}
        <figure className="relative mx-auto w-full max-w-[560px] px-1.5 sm:px-0 md:max-w-none" aria-label="Contoh KTA digital">
          <div
            className="enter absolute -inset-x-1 -inset-y-5 -z-10 rotate-[-3deg] rounded-[22px] bg-navy-800/[0.06] sm:-inset-x-4 sm:-inset-y-6 sm:rotate-[-4deg] sm:rounded-[28px]"
            style={{ "--i": 1 } as React.CSSProperties}
            aria-hidden
          />
          <div className="kta-drop">
            <div className="kta-float drop-shadow-[0_22px_34px_rgb(11_22_71/0.25)]">
              <TiltCard>
                <KartuAnggota data={contoh} settings={s} origin="" blanko={blanko} />
                <span className="kta-sheen" aria-hidden />
              </TiltCard>
            </div>
          </div>
          <figcaption className="enter mt-5 text-center font-serif text-sm text-ink/55 italic sm:text-right" style={{ "--i": 5 } as React.CSSProperties}>
            Contoh KTA digital — data anggota fiktif
          </figcaption>
        </figure>
      </section>

      {/* ------------------------------------------------------- Anatomi NIA & alur */}
      <section className="text-white">
        <MountainEdge className="text-navy-900" />
        <div className="bg-navy-900">
          <div className="mx-auto max-w-6xl px-4 pt-10 pb-20">
            <p className="reveal font-sans text-xs tracking-[0.22em] text-gold-400 uppercase">Membaca sebuah NIA</p>
            <h2 className="reveal reveal-2 mt-3 max-w-2xl font-display text-3xl font-medium sm:text-4xl">
              Nomor Induk Anggota disusun otomatis oleh sistem.
            </h2>

            <div className="nia-track mt-12 overflow-x-auto pb-2">
              <div className="flex min-w-max items-start gap-x-2 font-display text-5xl font-semibold sm:gap-x-3 sm:text-7xl">
                {niaParts(nia.format).map((p, i) =>
                  p.label ? (
                    <div key={i} className={`nia-part flex flex-col nia-part-${Math.min(4, i + 1)}`}>
                      <span>{p.text}</span>
                      <span className="nia-line mt-3 block h-0.5 bg-gold-400" aria-hidden />
                      <span className="pt-2 font-sans text-xs font-semibold tracking-[0.14em] text-white/70 uppercase sm:text-sm">
                        {p.label}
                      </span>
                    </div>
                  ) : (
                    <span key={i} className="nia-part px-1 text-gold-400 sm:px-2">
                      {p.text}
                    </span>
                  ),
                )}
              </div>
            </div>
            <p className="reveal mt-8 max-w-2xl font-serif text-base leading-relaxed text-white/70">
              Rumus resmi pengurus: <span className="font-mono text-sm text-gold-300">{nia.format}</span>.{" "}
              {SCOPE_INFO[nia.scope].desc} Anda tidak perlu mengisi nomor sendiri.
            </p>

            <ol className="mt-16 grid gap-10 border-t border-white/15 pt-10 md:grid-cols-3 md:gap-0 md:divide-x md:divide-white/15">
              {[
                ["Isi pendataan", "Lengkapi biodata, tahun angkatan, alamat, dan pas foto melalui formulir daring."],
                ["NIA terbit", "Begitu data terkirim, sistem memberi NIA sesuai rumus dan nomor urut angkatan Anda."],
                ["Verifikasi & KTA", "Setelah pengurus memverifikasi, KTA dapat dicek, dipindai, dan diunduh sebagai PDF."],
              ].map(([t, d], i) => (
                <li key={t} className={`reveal reveal-${i + 2} md:px-8 md:first:pl-0 md:last:pr-0`}>
                  <span className="font-display text-4xl font-semibold text-gold-400">0{i + 1}</span>
                  <h3 className="mt-3 font-display text-xl">{t}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-white/65">{d}</p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* ---------------------------------------------------------- Berita terbaru */}
      <BeritaTerbaru />

      {/* ----------------------------------------------------------------- Angka */}
      {stats && stats.total > 0 && (
        <section className="mx-auto mt-16 max-w-6xl px-4">
          <dl className="grid grid-cols-3 border-y border-ink/15">
            {[
              ["Anggota terdata", stats.total],
              ["Terverifikasi", stats.terverifikasi],
              ["Angkatan", stats.angkatan],
            ].map(([l, v], i) => (
              <div key={l} className={`reveal reveal-${i + 1} py-8 ${i ? "border-l border-ink/15 pl-5 sm:pl-8" : ""}`}>
                <dd className="font-display text-4xl font-semibold text-navy-800 tabular-nums sm:text-6xl">
                  <CountUp value={Number(v)} />
                </dd>
                <dt className="mt-1 text-sm text-ink/60">{l}</dt>
              </div>
            ))}
          </dl>
        </section>
      )}

      {/* ------------------------------------------------------------- Cek cepat */}
      <section className="mx-auto mt-20 grid max-w-6xl items-end gap-8 px-4 md:grid-cols-2">
        <div className="reveal">
          <p className="eyebrow">Cek data</p>
          <h2 className="mt-4 font-display text-3xl font-medium text-navy-800 sm:text-4xl">Sudah punya NIA?</h2>
          <p className="mt-3 max-w-md font-serif text-ink/70">
            Masukkan nomor Anda untuk melihat status verifikasi dan menampilkan KTA digital.
          </p>
        </div>
        <div className="reveal reveal-2">
          <QuickSearch />
        </div>
      </section>

      {/* ------------------------------------------------------- Sebaran angkatan */}
      {stats && Object.keys(stats.perAngkatan).filter((k) => k !== "-").length > 1 && (
        <section className="mx-auto mt-24 max-w-6xl px-4">
          <p className="reveal eyebrow">Lintas generasi</p>
          <h2 className="reveal reveal-2 mt-4 font-display text-3xl font-medium text-navy-800">Anggota per angkatan</h2>
          <AngkatanChart data={stats.perAngkatan} nama={stats.namaPerAngkatan} />
        </section>
      )}
    </>
  );
}

function QuickSearch() {
  const router = useRouter();
  const [q, setQ] = useState("");
  return (
    <form
      className="flex gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (q.trim()) router.push(`/cek-data?nia=${encodeURIComponent(q.trim())}`);
      }}
    >
      <label htmlFor="quick-nia" className="sr-only">
        Nomor Induk Anggota
      </label>
      <input
        id="quick-nia"
        className="input py-3 font-mono text-lg tracking-wider uppercase"
        placeholder="NIA Anda"
        autoCapitalize="characters"
        autoComplete="off"
        value={q}
        onChange={(e) => setQ(e.target.value)}
      />
      <button type="submit" className="btn-primary shrink-0 px-5" aria-label="Cari">
        <IconSearch /> <span className="hidden sm:inline">Cari</span>
      </button>
    </form>
  );
}

function AngkatanChart({ data, nama }: { data: Record<string, number>; nama: Record<string, string[]> }) {
  const rows = Object.entries(data)
    .filter(([k]) => k !== "-")
    .sort(([a], [b]) => a.localeCompare(b));
  const max = Math.max(1, ...rows.map(([, v]) => v));
  const [pilih, setPilih] = useState<string | null>(null);
  const daftar = pilih ? (nama[pilih] ?? []) : [];
  return (
    <>
      <div className="chart-track mt-8 overflow-x-auto">
        <div className="flex h-52 min-w-fit items-end gap-2 border-b border-ink/20">
          {rows.map(([k, v]) => {
            const aktif = pilih === k;
            return (
              <button
                key={k}
                type="button"
                onClick={() => setPilih(aktif ? null : k)}
                aria-pressed={aktif}
                aria-label={`Angkatan ${k}: ${v} anggota. Tampilkan nama`}
                title={`Angkatan ${k}: ${v} anggota`}
                className="group flex h-full w-11 shrink-0 cursor-pointer flex-col items-center justify-end gap-1.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-500"
              >
                <span className={`text-xs font-semibold tabular-nums ${aktif ? "text-navy-800" : "text-ink/70"}`}>{v}</span>
                <span
                  className={`grow-bar block w-full origin-bottom transition-colors ${aktif ? "bg-gold-500" : "bg-navy-700 group-hover:bg-navy-600"}`}
                  style={{ height: `${Math.max(3, (v / max) * 160)}px` }}
                />
              </button>
            );
          })}
        </div>
        <div className="mt-2 flex min-w-fit gap-2">
          {rows.map(([k]) => (
            <span
              key={k}
              className={`w-11 shrink-0 text-center font-mono text-[11px] ${pilih === k ? "font-semibold text-navy-800" : "text-ink/55"}`}
            >
              {k}
            </span>
          ))}
        </div>
      </div>

      {!pilih && <p className="mt-4 text-sm text-ink/55">Klik batang untuk melihat nama anggota angkatan tersebut.</p>}

      {pilih && (
        <div className="mt-2 border-t border-ink/15 pt-6" aria-live="polite">
          <div className="flex items-baseline justify-between gap-4">
            <h3 className="font-display text-xl font-medium text-navy-800">
              Angkatan {pilih}{" "}
              <span className="font-sans text-sm font-normal text-ink/55">· {data[pilih]} anggota</span>
            </h3>
            <button type="button" onClick={() => setPilih(null)} className="text-sm font-semibold text-navy-700 hover:underline">
              Tutup
            </button>
          </div>
          {daftar.length ? (
            <ol className="mt-4 grid gap-x-8 gap-y-2 font-serif text-ink/80 sm:grid-cols-2 lg:grid-cols-3">
              {daftar.map((n, i) => (
                <li key={`${n}-${i}`} className="flex gap-3">
                  <span className="w-6 shrink-0 text-right font-mono text-xs leading-6 text-ink/40">{i + 1}</span>
                  <span>{n}</span>
                </li>
              ))}
            </ol>
          ) : (
            <p className="mt-4 text-sm text-ink/55">Daftar nama belum tersedia.</p>
          )}
        </div>
      )}
    </>
  );
}
