"use client";

import Link from "next/link";
import { useState } from "react";
import { Spinner } from "@/components/icons";
import { useArtikelPublik, useKunjunganJurnal, useProfilJurnal, useTerbitanPublik } from "@/lib/hooks";
import { labelTerbitan, urutTerbitan, type Artikel } from "@/lib/jurnal";

const fmt = (n: number) => n.toLocaleString("id-ID");

type Baris = { key: string; label: string; nilai: number; href?: string; sub?: string };

/** Kartu satu angka utama. */
function Ubin({ label, nilai, sub }: { label: string; nilai: string; sub?: string }) {
  return (
    <div className="card rounded-xl px-4 py-4">
      <p className="font-mono text-[10.5px] tracking-[0.18em] text-ink/50 uppercase">{label}</p>
      <p className="mt-1.5 font-display text-[2rem] leading-none font-semibold text-navy-800 tabular-nums">{nilai}</p>
      {sub && <p className="mt-1.5 text-[12px] text-ink/50">{sub}</p>}
    </div>
  );
}

/** Kontrol segmen untuk memilih ukuran (satu baris, di atas grafik). */
function Segmen<T extends string>({ value, onChange, opsi }: { value: T; onChange: (v: T) => void; opsi: [T, string][] }) {
  return (
    <div role="tablist" className="inline-flex rounded-lg bg-ink/[0.05] p-0.5 text-[12.5px] font-semibold">
      {opsi.map(([k, l]) => (
        <button
          key={k}
          type="button"
          role="tab"
          aria-selected={value === k}
          onClick={() => onChange(k)}
          className={`rounded-md px-2.5 py-1 transition-colors ${value === k ? "bg-white text-navy-800 shadow-sm" : "text-ink/55 hover:text-ink"}`}
        >
          {l}
        </button>
      ))}
    </div>
  );
}

/**
 * Batang horizontal satu seri: label di kiri, nilai di ujung batang.
 * Baris ini sekaligus menjadi tampilan tabel datanya.
 */
export function DaftarBatang({ data, satuan, kosong }: { data: Baris[]; satuan: string; kosong: string }) {
  const maks = Math.max(1, ...data.map((d) => d.nilai));
  const total = data.reduce((s, d) => s + d.nilai, 0);
  if (!data.length || total === 0) return <p className="py-8 text-center text-[13.5px] text-ink/50">{kosong}</p>;
  return (
    <ul className="space-y-1">
      {data.map((d) => {
        const isi = (
          <>
            <span className="min-w-0">
              <span className="block truncate text-[13.5px] font-medium text-ink/85">{d.label}</span>
              {d.sub && <span className="block truncate text-[11.5px] text-ink/45">{d.sub}</span>}
            </span>
            <span className="relative flex h-5 items-center">
              {/* garis dasar samar */}
              <span className="absolute inset-y-0 left-0 w-px bg-ink/15" aria-hidden />
              <span
                className="h-3.5 rounded-r-[4px] bg-navy-700 transition-[width] duration-700 ease-out group-hover:bg-navy-900"
                style={{ width: `${Math.max(d.nilai ? 1.5 : 0, (d.nilai / maks) * 100)}%` }}
                aria-hidden
              />
              <span className="ml-2 font-mono text-[12px] font-semibold text-ink/70 tabular-nums">{fmt(d.nilai)}</span>
            </span>
            {/* tooltip */}
            <span className="pointer-events-none absolute -top-2 right-2 z-10 -translate-y-full rounded-md bg-navy-900 px-2.5 py-1.5 text-[12px] whitespace-nowrap text-white opacity-0 shadow-lg transition-opacity group-hover:opacity-100">
              {fmt(d.nilai)} {satuan} · {total ? Math.round((d.nilai / total) * 100) : 0}% dari total
            </span>
          </>
        );
        const cls = "group relative grid grid-cols-[minmax(0,40%)_minmax(0,1fr)] items-center gap-3 rounded-md px-2 py-1.5 hover:bg-paper-2/60";
        return (
          <li key={d.key}>
            {d.href ? (
              <Link href={d.href} className={cls}>
                {isi}
              </Link>
            ) : (
              <div className={cls}>{isi}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

function Kartu({ judul, sub, aksi, children }: { judul: string; sub?: string; aksi?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="card rounded-2xl p-5">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-semibold text-navy-800">{judul}</h2>
          {sub && <p className="text-[12.5px] text-ink/50">{sub}</p>}
        </div>
        {aksi}
      </div>
      {children}
    </section>
  );
}

type Ukuran = "artikel" | "dilihat" | "diunduh";
const SATUAN: Record<Ukuran, string> = { artikel: "artikel", dilihat: "kali dilihat", diunduh: "unduhan" };

export function StatistikView() {
  const p = useProfilJurnal();
  const artikelRaw = useArtikelPublik();
  const terbitanRaw = useTerbitanPublik();
  const kunjungan = useKunjunganJurnal() ?? 0;
  const [perNomor, setPerNomor] = useState<Ukuran>("artikel");
  const [populer, setPopuler] = useState<Exclude<Ukuran, "artikel">>("dilihat");

  if (!artikelRaw || !terbitanRaw)
    return (
      <div className="flex items-center justify-center gap-3 py-20 text-ink/60">
        <Spinner /> Memuat statistik…
      </div>
    );

  const artikel: Artikel[] = artikelRaw;
  const terbitan = urutTerbitan(terbitanRaw).reverse(); // kronologis
  const dilihat = artikel.reduce((s, a) => s + a.dilihat, 0);
  const diunduh = artikel.reduce((s, a) => s + a.diunduh, 0);
  const penulis = new Set(artikel.flatMap((a) => a.penulis.map((x) => x.nama.trim().toLowerCase()).filter(Boolean)));
  const institusi = new Map<string, number>();
  for (const a of artikel)
    for (const af of new Set(a.penulis.map((x) => x.afiliasi.trim()).filter(Boolean))) institusi.set(af, (institusi.get(af) ?? 0) + 1);

  const nilai = (a: Artikel, u: Ukuran) => (u === "artikel" ? 1 : a[u]);
  const barisNomor: Baris[] = terbitan.map((t) => ({
    key: t.id,
    label: labelTerbitan(t),
    sub: [t.bulan, t.judul].filter(Boolean).join(" · ") || undefined,
    href: `/jurnal/terbitan/${t.id}`,
    nilai: artikel.filter((a) => a.terbitanId === t.id).reduce((s, a) => s + nilai(a, perNomor), 0),
  }));
  const label = new Map(terbitan.map((t) => [t.id, labelTerbitan(t)]));
  const barisPopuler: Baris[] = [...artikel]
    .sort((a, b) => b[populer] - a[populer])
    .slice(0, 10)
    .map((a) => ({ key: a.id, label: a.judul, sub: label.get(a.terbitanId), href: `/jurnal/artikel/${a.id}`, nilai: a[populer] }));
  const barisRubrik: Baris[] = p.bagian
    .map((b) => ({ key: b, label: b, nilai: artikel.filter((a) => a.bagian === b).length }))
    .filter((b) => b.nilai > 0)
    .sort((a, b) => b.nilai - a.nilai);
  const barisInstitusi: Baris[] = [...institusi]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([k, v]) => ({ key: k, label: k, nilai: v }));

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Ubin label="Terbitan" nilai={fmt(terbitan.length)} sub={terbitan.length ? `Sejak ${terbitan[0].tahun}` : "Belum ada"} />
        <Ubin label="Artikel" nilai={fmt(artikel.length)} sub={terbitan.length ? `Rata-rata ${(artikel.length / terbitan.length).toLocaleString("id-ID", { maximumFractionDigits: 1 })} per nomor` : undefined} />
        <Ubin label="Penulis" nilai={fmt(penulis.size)} sub={`${fmt(institusi.size)} institusi`} />
        <Ubin label="Pengunjung" nilai={fmt(kunjungan)} sub="Kunjungan unik per sesi" />
        <Ubin label="Dilihat" nilai={fmt(dilihat)} sub={artikel.length ? `${fmt(Math.round(dilihat / artikel.length))} per artikel` : undefined} />
        <Ubin label="Unduhan PDF" nilai={fmt(diunduh)} sub={artikel.length ? `${fmt(Math.round(diunduh / artikel.length))} per artikel` : undefined} />
        <Ubin label="Rasio unduh" nilai={dilihat ? `${Math.round((diunduh / dilihat) * 100)}%` : "–"} sub="Unduhan dibanding dilihat" />
        <Ubin label="Rubrik" nilai={fmt(barisRubrik.length)} sub={`dari ${p.bagian.length} rubrik tersedia`} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Kartu
          judul="Per terbitan"
          sub="Urut kronologis"
          aksi={
            <Segmen
              value={perNomor}
              onChange={setPerNomor}
              opsi={[
                ["artikel", "Artikel"],
                ["dilihat", "Dilihat"],
                ["diunduh", "Unduhan"],
              ]}
            />
          }
        >
          <DaftarBatang data={barisNomor} satuan={SATUAN[perNomor]} kosong="Belum ada terbitan yang dipublikasikan." />
        </Kartu>

        <Kartu
          judul="Artikel terpopuler"
          sub="10 teratas"
          aksi={
            <Segmen
              value={populer}
              onChange={setPopuler}
              opsi={[
                ["dilihat", "Dilihat"],
                ["diunduh", "Unduhan"],
              ]}
            />
          }
        >
          <DaftarBatang data={barisPopuler} satuan={SATUAN[populer]} kosong="Belum ada artikel yang dibaca." />
        </Kartu>

        <Kartu judul="Sebaran rubrik" sub="Jumlah artikel per rubrik">
          <DaftarBatang data={barisRubrik} satuan="artikel" kosong="Belum ada artikel terbit." />
        </Kartu>

        <Kartu judul="Institusi penulis" sub="8 institusi dengan artikel terbanyak">
          <DaftarBatang data={barisInstitusi} satuan="artikel" kosong="Belum ada data afiliasi penulis." />
        </Kartu>
      </div>

      <p className="text-[12px] text-ink/45">
        Dilihat dan unduhan dihitung satu kali per sesi peramban sejak fitur statistik aktif. Angka diperbarui otomatis.
      </p>
    </div>
  );
}
