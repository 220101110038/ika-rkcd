"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { IconEdit, IconSearch, IconX } from "@/components/icons";
import { BERITA_KATEGORI, excerpt, keBerita, listBeritaTerbit, tagList, tagPopuler, type Berita, type BeritaServer } from "@/lib/berita";
import { firebaseErrorMessage } from "@/lib/data";
import { isFirebaseConfigured } from "@/lib/firebase";
import { BeritaBaris, BeritaRingkas, Meta, Sampul } from "./BeritaCard";

const PAGE = 10;
type Urut = "baru" | "lama";

export default function BeritaListView({ awal }: { awal?: BeritaServer[] | null }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  // Filter disimpan di URL agar hasil dapat dibagikan / dikembalikan dengan tombol Back
  const kat = params.get("kategori") ?? "Semua";
  const tag = params.get("tag") ?? "";
  const urut: Urut = params.get("urut") === "lama" ? "lama" : "baru";
  const [q, setQ] = useState(params.get("q") ?? "");

  // Daftar dari server tampil seketika; klien tetap memuat ulang untuk versi terbaru
  const [list, setList] = useState<Berita[] | null>(() => (awal ? awal.map(keBerita) : null));
  const [error, setError] = useState("");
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
        if (awal) return; // tetap pakai data server
        setError(firebaseErrorMessage(e));
        setList([]);
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- cukup sekali saat dibuka
  }, []);

  function setParam(next: Record<string, string | null>) {
    const sp = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(next)) {
      if (v) sp.set(k, v);
      else sp.delete(k);
    }
    const s = sp.toString();
    router.replace(s ? `${pathname}?${s}` : pathname, { scroll: false });
    setShown(PAGE);
  }

  // Kata kunci ditulis ke URL setelah pengguna berhenti mengetik
  useEffect(() => {
    const cur = params.get("q") ?? "";
    if (q.trim() === cur) return;
    const t = setTimeout(() => setParam({ q: q.trim() || null }), 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- hanya bereaksi pada ketikan
  }, [q]);

  const all = useMemo(() => list ?? [], [list]);
  const jumlahKat = useMemo(() => {
    const m: Record<string, number> = { Semua: all.length };
    for (const b of all) m[b.kategori] = (m[b.kategori] ?? 0) + 1;
    return m;
  }, [all]);
  const populer = useMemo(() => tagPopuler(all, 14), [all]);

  const needle = q.trim().toLowerCase();
  const filtered = useMemo(() => {
    const out = all.filter((b) => {
      if (kat !== "Semua" && b.kategori !== kat) return false;
      if (tag && !tagList(b.tag).some((t) => t.toLowerCase() === tag.toLowerCase())) return false;
      if (!needle) return true;
      return [b.judul, b.penulis, b.tag, b.ringkasan, b.dateline].some((s) => s.toLowerCase().includes(needle));
    });
    return urut === "lama" ? [...out].reverse() : out;
  }, [all, kat, tag, needle, urut]);

  const adaFilter = kat !== "Semua" || !!tag || !!needle || urut === "lama";
  // Tampilan redaksi (utama + sorotan) hanya pada halaman awal tanpa filter
  const utama = !adaFilter ? filtered[0] : undefined;
  const sorotan = !adaFilter ? filtered.slice(1, 5) : [];
  const rest = !adaFilter ? filtered.slice(5) : filtered;

  function resetSemua() {
    setQ("");
    router.replace(pathname, { scroll: false });
    setShown(PAGE);
  }

  return (
    <div className="mx-auto max-w-6xl px-4 pb-24">
      {/* -------------------------------------------------------- Bilah filter */}
      <div className="sticky top-[calc(3.5rem+env(safe-area-inset-top))] z-20 -mx-4 border-y border-ink/10 bg-paper/95 px-4 py-3 backdrop-blur-sm sm:top-16">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="-mx-1 flex gap-1 overflow-x-auto px-1" role="tablist" aria-label="Kategori">
            {["Semua", ...BERITA_KATEGORI].map((k) => (
              <button
                key={k}
                type="button"
                role="tab"
                aria-selected={kat === k}
                onClick={() => setParam({ kategori: k === "Semua" ? null : k })}
                className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-sm font-semibold whitespace-nowrap transition ${
                  kat === k ? "bg-navy-800 text-white" : "text-ink/60 hover:bg-ink/5 hover:text-ink"
                }`}
              >
                {k}
                {list && (
                  <span className={`text-xs font-normal tabular-nums ${kat === k ? "text-white/60" : "text-ink/40"}`}>
                    {jumlahKat[k] ?? 0}
                  </span>
                )}
              </button>
            ))}
          </div>
          <div className="flex gap-2">
            <label className="relative flex-1 md:w-64">
              <span className="sr-only">Cari tulisan</span>
              <IconSearch className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-ink/40" />
              <input
                type="search"
                className="input py-2 pr-9 pl-9 text-sm [&::-webkit-search-cancel-button]:hidden"
                placeholder="Cari judul, penulis, tag…"
                value={q}
                onChange={(e) => setQ(e.target.value)}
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
            <label className="sr-only" htmlFor="urut-berita">
              Urutkan
            </label>
            <select
              id="urut-berita"
              className="input w-auto py-2 pr-8 text-sm"
              value={urut}
              onChange={(e) => setParam({ urut: e.target.value === "lama" ? "lama" : null })}
            >
              <option value="baru">Terbaru</option>
              <option value="lama">Terlama</option>
            </select>
          </div>
        </div>
      </div>

      {error && <p className="mt-6 rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-800">{error}</p>}

      {list === null ? (
        <Kerangka />
      ) : all.length === 0 ? (
        <Kosong />
      ) : (
        <>
          {/* ------------------------------------------- Utama + sorotan */}
          {utama && (
            <section className="mt-10 grid gap-10 lg:grid-cols-[1.65fr_1fr]" aria-label="Berita utama">
              <Link href={`/berita/${utama.id}`} className="group enter block">
                <div className="overflow-hidden rounded-md bg-ink/5">
                  <Sampul b={utama} width={1400} className="aspect-[16/9] w-full transition duration-700 group-hover:scale-[1.02]" />
                </div>
                <Meta b={utama} className="mt-5" />
                <h2 className="mt-3 font-display text-3xl leading-[1.12] font-semibold tracking-tight text-balance text-navy-800 group-hover:underline group-hover:decoration-gold-500 group-hover:underline-offset-[6px] sm:text-[2.6rem]">
                  {utama.judul}
                </h2>
                <p className="mt-4 line-clamp-3 max-w-2xl font-serif text-lg leading-relaxed text-ink/70">
                  {utama.ringkasan || excerpt(utama.konten, 240)}
                </p>
                <p className="mt-4 text-sm text-ink/55">
                  Oleh <span className="font-semibold text-ink/80">{utama.penulis}</span>
                  {utama.dateline && <> · {utama.dateline}</>}
                </p>
              </Link>

              {sorotan.length > 0 && (
                <aside className="lg:border-l lg:border-ink/10 lg:pl-8">
                  <h2 className="eyebrow">Sorotan</h2>
                  <ol className="mt-2 divide-y divide-ink/10">
                    {sorotan.map((b, i) => (
                      <li key={b.id}>
                        <BeritaRingkas b={b} nomor={i + 1} />
                      </li>
                    ))}
                  </ol>
                </aside>
              )}
            </section>
          )}

          {/* --------------------------------------------- Daftar + sidebar */}
          <div className={`grid gap-12 lg:grid-cols-[1fr_17rem] ${utama ? "mt-14 border-t border-ink/10 pt-10" : "mt-8"}`}>
            <section aria-label="Daftar tulisan">
              <div className="mb-8 flex flex-wrap items-center justify-between gap-3 border-b border-ink/10 pb-4">
                <h2 className="font-display text-2xl font-semibold text-navy-800">
                  {adaFilter ? "Hasil" : "Terbaru"}
                  <span className="ml-2 font-sans text-sm font-normal text-ink/50 tabular-nums">{filtered.length} tulisan</span>
                </h2>
                {adaFilter && (
                  <div className="flex flex-wrap items-center gap-2 text-sm">
                    {kat !== "Semua" && <Saring label={kat} onClear={() => setParam({ kategori: null })} />}
                    {tag && <Saring label={`#${tag}`} onClear={() => setParam({ tag: null })} />}
                    {needle && <Saring label={`“${q.trim()}”`} onClear={() => setQ("")} />}
                    <button type="button" onClick={resetSemua} className="font-semibold text-navy-700 hover:underline">
                      Hapus semua
                    </button>
                  </div>
                )}
              </div>

              {filtered.length === 0 ? (
                <div className="rounded-md border border-dashed border-ink/20 px-6 py-14 text-center">
                  <p className="font-display text-xl text-navy-800">Tidak ada tulisan yang cocok.</p>
                  <p className="mt-2 font-serif text-ink/60">Coba kata kunci, kategori, atau tag lain.</p>
                </div>
              ) : rest.length === 0 ? (
                <p className="font-serif text-ink/55">Semua tulisan sudah tampil di atas.</p>
              ) : (
                <ol className="-mt-6 divide-y divide-ink/10">
                  {rest.slice(0, shown).map((b) => (
                    <li key={b.id}>
                      <BeritaBaris b={b} />
                    </li>
                  ))}
                </ol>
              )}

              {rest.length > shown && (
                <div className="mt-12 flex flex-col items-center gap-2">
                  <button type="button" className="btn-outline" onClick={() => setShown((n) => n + PAGE)}>
                    Muat lebih banyak
                  </button>
                  <p className="text-xs text-ink/45 tabular-nums">
                    Menampilkan {Math.min(shown, rest.length)} dari {rest.length}
                  </p>
                </div>
              )}
            </section>

            <aside className="space-y-10 lg:sticky lg:top-36 lg:self-start">
              {populer.length > 0 && (
                <div>
                  <h2 className="eyebrow">Tag populer</h2>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {populer.map((t) => {
                      const aktif = tag.toLowerCase() === t.tag.toLowerCase();
                      return (
                        <button
                          key={t.tag}
                          type="button"
                          onClick={() => setParam({ tag: aktif ? null : t.tag })}
                          aria-pressed={aktif}
                          className={`rounded-full border px-3 py-1 text-xs transition ${
                            aktif
                              ? "border-navy-800 bg-navy-800 text-white"
                              : "border-ink/15 text-ink/65 hover:border-navy-700 hover:text-navy-800"
                          }`}
                        >
                          #{t.tag} <span className={aktif ? "text-white/60" : "text-ink/35"}>{t.jumlah}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="rounded-md bg-navy-800 p-6 text-white">
                <p className="font-display text-lg leading-snug">Punya kabar dari keluarga besar KAWAH?</p>
                <p className="mt-2 text-sm leading-relaxed text-white/70">
                  Liputan kegiatan, kabar alumni, atau gagasan. Redaktur meninjau setiap kiriman sebelum terbit.
                </p>
                <Link href="/berita/kirim" className="btn-gold mt-5 w-full">
                  <IconEdit /> Kirim tulisan
                </Link>
              </div>
            </aside>
          </div>
        </>
      )}
    </div>
  );
}

function Saring({ label, onClear }: { label: string; onClear: () => void }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-navy-800/8 py-1 pr-1 pl-3 text-navy-800">
      {label}
      <button type="button" onClick={onClear} className="rounded-full p-0.5 hover:bg-navy-800/10" aria-label={`Hapus filter ${label}`}>
        <IconX width={14} height={14} />
      </button>
    </span>
  );
}

function Kerangka() {
  return (
    <div className="mt-10 animate-pulse" aria-busy>
      <div className="grid gap-10 lg:grid-cols-[1.65fr_1fr]">
        <div>
          <div className="aspect-[16/9] rounded-md bg-ink/8" />
          <div className="mt-5 h-3 w-1/4 rounded bg-ink/8" />
          <div className="mt-4 h-8 w-4/5 rounded bg-ink/8" />
          <div className="mt-3 h-8 w-3/5 rounded bg-ink/8" />
        </div>
        <div className="space-y-6">
          {Array.from({ length: 3 }, (_, i) => (
            <div key={i} className="flex gap-4">
              <div className="flex-1 space-y-2">
                <div className="h-3 w-1/3 rounded bg-ink/8" />
                <div className="h-4 w-full rounded bg-ink/8" />
                <div className="h-4 w-2/3 rounded bg-ink/8" />
              </div>
              <div className="aspect-[4/3] w-28 rounded bg-ink/8" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function Kosong() {
  return (
    <div className="mx-auto mt-16 max-w-md text-center">
      <p className="font-display text-2xl text-navy-800">Belum ada berita.</p>
      <p className="mt-2 font-serif text-ink/60">
        Punya kabar kegiatan, liputan, atau gagasan? Kirimkan tulisan Anda untuk ditinjau redaktur.
      </p>
      <Link href="/berita/kirim" className="btn-primary mt-6">
        <IconEdit /> Kirim tulisan pertama
      </Link>
    </div>
  );
}
