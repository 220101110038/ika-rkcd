"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import FotoInput from "@/components/form/FotoInput";
import { IconDown, IconExternal, IconPlus, IconTrash, IconUp, Spinner } from "@/components/icons";
import { deleteFromCloudinary } from "@/lib/cloudinary";
import { firebaseErrorMessage } from "@/lib/data";
import { clearConfigCache } from "@/lib/hooks";
import {
  DIVISI_INTI,
  LABEL_INTI,
  MAX_PENGURUS,
  getStruktur,
  jumlahPengurus,
  newBidang,
  newPengurus,
  saveStruktur,
  urlsStruktur,
  type Bidang,
  type Pengurus,
  type Struktur,
} from "@/lib/struktur";
import { PageHeader } from "./ui";

/** Tukar posisi elemen i dengan i+dir. */
function geser<T>(list: T[], i: number, dir: -1 | 1): T[] {
  const j = i + dir;
  if (j < 0 || j >= list.length) return list;
  const next = [...list];
  [next[i], next[j]] = [next[j], next[i]];
  return next;
}

export default function StrukturAdminView() {
  const [data, setData] = useState<Struktur | null>(null);
  const [saved, setSaved] = useState<string[]>([]);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [open, setOpen] = useState<Set<string>>(new Set());

  useEffect(() => {
    getStruktur()
      .then((s) => {
        // Struktur baru: siapkan baris Ketua agar admin langsung bisa mengisi
        setData(s.inti.length || s.bidang.length ? s : { ...s, inti: [newPengurus("Ketua")] });
        setSaved(urlsStruktur(s));
      })
      .catch((e) => setMsg({ ok: false, text: firebaseErrorMessage(e) }));
  }, []);

  useEffect(() => {
    if (!dirty) return;
    const h = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [dirty]);

  if (!data) {
    return (
      <div className="card flex items-center justify-center gap-2 p-10 text-ink/55">
        {msg ? <span className="text-red-700">{msg.text}</span> : <Spinner />}
      </div>
    );
  }

  const change = (next: Struktur) => {
    setData(next);
    setDirty(true);
    setMsg(null);
  };

  /* --- daftar pengurus per kelompok (inti atau id divisi) --- */
  const ambil = (key: string): Pengurus[] => (key === DIVISI_INTI ? data.inti : (data.bidang.find((b) => b.id === key)?.anggota ?? []));
  const pasang = (d: Struktur, key: string, list: Pengurus[]): Struktur =>
    key === DIVISI_INTI ? { ...d, inti: list } : { ...d, bidang: d.bidang.map((b) => (b.id === key ? { ...b, anggota: list } : b)) };

  const ubahOrang = (key: string, id: string, patch: Partial<Pengurus>) =>
    change(pasang(data, key, ambil(key).map((p) => (p.id === id ? { ...p, ...patch } : p))));
  const tambahOrang = (key: string) => {
    if (jumlahPengurus(data) >= MAX_PENGURUS) return setMsg({ ok: false, text: `Maksimal ${MAX_PENGURUS} pengurus.` });
    change(pasang(data, key, [...ambil(key), newPengurus()]));
  };
  const hapusOrang = (key: string, p: Pengurus) => {
    if ((p.nama || p.foto) && !confirm(`Hapus ${p.nama || "pengurus ini"} dari struktur?`)) return;
    change(pasang(data, key, ambil(key).filter((x) => x.id !== p.id)));
  };
  const geserOrang = (key: string, i: number, dir: -1 | 1) => change(pasang(data, key, geser(ambil(key), i, dir)));
  const pindahOrang = (from: string, to: string, p: Pengurus) => {
    if (from === to) return;
    const lepas = pasang(data, from, ambil(from).filter((x) => x.id !== p.id));
    const tujuan = to === DIVISI_INTI ? lepas.inti : (lepas.bidang.find((b) => b.id === to)?.anggota ?? []);
    change(pasang(lepas, to, [...tujuan, p]));
    if (to !== DIVISI_INTI) setOpen((s) => new Set(s).add(to));
  };

  /* --- divisi --- */
  const ubahBidang = (id: string, patch: Partial<Bidang>) =>
    change({ ...data, bidang: data.bidang.map((b) => (b.id === id ? { ...b, ...patch } : b)) });
  const tambahBidang = () => {
    const b = newBidang(`Divisi ${data.bidang.length + 1}`);
    change({ ...data, bidang: [...data.bidang, b] });
    setOpen(new Set([b.id]));
    requestAnimationFrame(() => document.getElementById(`divisi-${b.id}`)?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };
  const hapusBidang = (b: Bidang) => {
    if (!confirm(`Hapus divisi "${b.nama || "tanpa nama"}" beserta ${b.anggota.length} pengurusnya?`)) return;
    change({ ...data, bidang: data.bidang.filter((x) => x.id !== b.id) });
  };
  const toggle = (id: string) =>
    setOpen((s) => {
      const next = new Set(s);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const pilihanDivisi = [{ value: DIVISI_INTI, label: LABEL_INTI }, ...data.bidang.map((b) => ({ value: b.id, label: b.nama || "Tanpa nama" }))];

  const simpan = async () => {
    const tanpaNamaDivisi = data.bidang.find((b) => !b.nama.trim() && b.anggota.some((p) => p.nama.trim()));
    if (tanpaNamaDivisi) return setMsg({ ok: false, text: "Setiap divisi yang berisi pengurus harus memiliki nama." });
    setBusy(true);
    setMsg(null);
    try {
      await saveStruktur(data);
      clearConfigCache();
      const now = urlsStruktur(data);
      saved.filter((u) => !now.includes(u)).forEach((u) => void deleteFromCloudinary(u));
      setSaved(now);
      setDirty(false);
      setMsg({ ok: true, text: "Struktur pengurus berhasil disimpan." });
    } catch (e) {
      setMsg({ ok: false, text: firebaseErrorMessage(e) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Struktur Pengurus"
        description="Atur nama, foto, jabatan, dan divisi pengurus yang tampil di halaman Struktur. Baris tanpa nama tidak ikut disimpan."
        actions={
          <Link href="/struktur" target="_blank" className="btn-outline">
            <IconExternal /> Lihat halaman
          </Link>
        }
      />

      <div className="space-y-6">
        {/* ------------------------------------------------ Informasi */}
        <section className="card grid gap-4 p-5 sm:grid-cols-[240px_1fr]">
          <div>
            <label className="label" htmlFor="st-periode">
              Masa khidmat / periode
            </label>
            <input
              id="st-periode"
              className="input"
              placeholder="mis. Masa Khidmat 2025–2027"
              value={data.periode}
              onChange={(e) => change({ ...data, periode: e.target.value })}
            />
          </div>
          <div>
            <label className="label" htmlFor="st-pengantar">
              Kalimat pengantar <span className="font-normal text-ink/45">(opsional)</span>
            </label>
            <textarea
              id="st-pengantar"
              className="input text-sm"
              rows={2}
              value={data.pengantar}
              onChange={(e) => change({ ...data, pengantar: e.target.value })}
            />
          </div>
        </section>

        {/* ------------------------------------------------ Pengurus harian */}
        <section className="card overflow-hidden">
          <header className="flex flex-wrap items-center justify-between gap-3 border-b border-ink/10 px-5 py-4">
            <div>
              <h2 className="font-display text-lg font-semibold text-navy-800">
                {LABEL_INTI} <span className="text-ink/40">({data.inti.length})</span>
              </h2>
              <p className="text-xs text-ink/55">Urutan pertama tampil paling atas sebagai pucuk pimpinan (Ketua).</p>
            </div>
            <button type="button" className="btn-outline" onClick={() => tambahOrang(DIVISI_INTI)}>
              <IconPlus /> Tambah
            </button>
          </header>
          <DaftarOrang
            list={data.inti}
            groupKey={DIVISI_INTI}
            pilihan={pilihanDivisi}
            sorotPertama="Pucuk pimpinan"
            onUbah={ubahOrang}
            onHapus={hapusOrang}
            onGeser={geserOrang}
            onPindah={pindahOrang}
            onTambah={() => tambahOrang(DIVISI_INTI)}
          />
        </section>

        {/* ------------------------------------------------ Divisi */}
        <div className="flex flex-wrap items-end justify-between gap-3 pt-2">
          <div>
            <h2 className="font-display text-xl font-semibold text-navy-800">
              Bidang &amp; Divisi <span className="text-ink/40">({data.bidang.length})</span>
            </h2>
            <p className="text-xs text-ink/55">Pengurus pertama di tiap divisi tampil sebagai koordinator.</p>
          </div>
          <button type="button" className="btn-primary" onClick={tambahBidang}>
            <IconPlus /> Tambah Divisi
          </button>
        </div>

        {data.bidang.length === 0 && (
          <div className="card border-dashed px-6 py-10 text-center text-sm text-ink/55">Belum ada divisi.</div>
        )}

        {data.bidang.map((b, i) => {
          const isOpen = open.has(b.id);
          return (
            <section key={b.id} id={`divisi-${b.id}`} className="card scroll-mt-4 overflow-hidden">
              <header className={`flex items-center gap-2 px-3 py-2.5 sm:px-5 ${isOpen ? "border-b border-ink/10" : ""}`}>
                <button
                  type="button"
                  onClick={() => toggle(b.id)}
                  aria-expanded={isOpen}
                  className="-mx-1 flex min-w-0 flex-1 items-center gap-3 rounded-md px-1 py-1 text-left hover:bg-ink/[0.03]"
                >
                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-ink/15 text-ink/60 transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`}
                    aria-hidden
                  >
                    <IconDown width={16} height={16} />
                  </span>
                  <span className="font-display text-lg font-semibold text-gold-500 tabular-nums">{String(i + 1).padStart(2, "0")}</span>
                  <span className="min-w-0">
                    <span className="block truncate text-[15px] font-semibold text-ink">{b.nama || "Tanpa nama"}</span>
                    <span className="block text-xs text-ink/50">{b.anggota.length} pengurus</span>
                  </span>
                </button>
                <button type="button" className="btn-ghost min-h-8 px-2" disabled={i === 0} onClick={() => change({ ...data, bidang: geser(data.bidang, i, -1) })} aria-label="Naikkan divisi">
                  <IconUp />
                </button>
                <button
                  type="button"
                  className="btn-ghost min-h-8 px-2"
                  disabled={i === data.bidang.length - 1}
                  onClick={() => change({ ...data, bidang: geser(data.bidang, i, 1) })}
                  aria-label="Turunkan divisi"
                >
                  <IconDown />
                </button>
                <button type="button" className="btn-ghost min-h-8 px-2 text-red-700" onClick={() => hapusBidang(b)} aria-label="Hapus divisi">
                  <IconTrash />
                </button>
              </header>

              <div hidden={!isOpen}>
                <div className="grid gap-4 border-b border-ink/10 bg-paper/50 px-5 py-4 sm:grid-cols-[260px_1fr]">
                  <div>
                    <label className="label" htmlFor={`bd-nama-${b.id}`}>
                      Nama divisi
                    </label>
                    <input id={`bd-nama-${b.id}`} className="input" value={b.nama} onChange={(e) => ubahBidang(b.id, { nama: e.target.value })} />
                  </div>
                  <div>
                    <label className="label" htmlFor={`bd-desk-${b.id}`}>
                      Deskripsi singkat <span className="font-normal text-ink/45">(opsional)</span>
                    </label>
                    <input
                      id={`bd-desk-${b.id}`}
                      className="input"
                      placeholder="mis. Mengelola kaderisasi dan pengembangan anggota"
                      value={b.deskripsi}
                      onChange={(e) => ubahBidang(b.id, { deskripsi: e.target.value })}
                    />
                  </div>
                </div>
                <DaftarOrang
                  list={b.anggota}
                  groupKey={b.id}
                  pilihan={pilihanDivisi}
                  sorotPertama="Koordinator"
                  onUbah={ubahOrang}
                  onHapus={hapusOrang}
                  onGeser={geserOrang}
                  onPindah={pindahOrang}
                  onTambah={() => tambahOrang(b.id)}
                />
              </div>
            </section>
          );
        })}
      </div>

      {/* ------------------------------------------------ Simpan */}
      <div className="sticky bottom-4 z-20 mt-6">
        <div className="card flex flex-col gap-3 p-3 shadow-xl shadow-ink/10 sm:flex-row sm:items-center sm:justify-between">
          <p className={`px-2 text-sm ${msg ? (msg.ok ? "text-emerald-700" : "text-red-700") : dirty ? "text-gold-700" : "text-ink/50"}`} role="status">
            {msg?.text ?? (dirty ? "Ada perubahan yang belum disimpan." : `${jumlahPengurus(data)} pengurus · ${data.bidang.length} divisi`)}
          </p>
          <button type="button" className="btn-primary" onClick={simpan} disabled={busy || !dirty}>
            {busy && <Spinner />} Simpan Struktur
          </button>
        </div>
      </div>
    </div>
  );
}

/* --------------------------------------------------------- baris pengurus --- */

function DaftarOrang({
  list,
  groupKey,
  pilihan,
  sorotPertama,
  onUbah,
  onHapus,
  onGeser,
  onPindah,
  onTambah,
}: {
  list: Pengurus[];
  groupKey: string;
  pilihan: { value: string; label: string }[];
  sorotPertama: string;
  onUbah: (key: string, id: string, patch: Partial<Pengurus>) => void;
  onHapus: (key: string, p: Pengurus) => void;
  onGeser: (key: string, i: number, dir: -1 | 1) => void;
  onPindah: (from: string, to: string, p: Pengurus) => void;
  onTambah: () => void;
}) {
  return (
    <div className="divide-y divide-ink/8">
      {list.map((p, i) => (
        <div key={p.id} className={`@container px-4 py-4 sm:px-5 ${i === 0 ? "bg-gold-200/20" : ""}`}>
          <div className="grid gap-4 @md:grid-cols-[96px_minmax(0,1fr)] @md:items-start">
            <div className="mx-auto w-[96px] @md:mx-0">
              <FotoInput id={`fp-${p.id}`} value={p.foto} onChange={(v) => onUbah(groupKey, p.id, { foto: v })} scope="pengaturan" stacked />
            </div>
            <div className="min-w-0 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold tracking-[0.14em] text-ink/45 uppercase">
                  #{i + 1}
                  {i === 0 && <span className="ml-2 rounded-full bg-gold-400 px-2 py-0.5 text-[10px] tracking-wide text-navy-900">{sorotPertama}</span>}
                </span>
                <span className="flex gap-0.5">
                  <button type="button" className="btn-ghost min-h-8 px-2" disabled={i === 0} onClick={() => onGeser(groupKey, i, -1)} aria-label="Naikkan">
                    <IconUp />
                  </button>
                  <button
                    type="button"
                    className="btn-ghost min-h-8 px-2"
                    disabled={i === list.length - 1}
                    onClick={() => onGeser(groupKey, i, 1)}
                    aria-label="Turunkan"
                  >
                    <IconDown />
                  </button>
                  <button type="button" className="btn-ghost min-h-8 px-2 text-red-700" onClick={() => onHapus(groupKey, p)} aria-label="Hapus pengurus">
                    <IconTrash />
                  </button>
                </span>
              </div>
              <div className="@container">
                <div className="grid gap-3 @lg:grid-cols-3">
                  <div>
                    <label className="label text-xs" htmlFor={`nm-${p.id}`}>
                      Nama
                    </label>
                    <input id={`nm-${p.id}`} className="input" value={p.nama} onChange={(e) => onUbah(groupKey, p.id, { nama: e.target.value })} />
                  </div>
                  <div>
                    <label className="label text-xs" htmlFor={`jb-${p.id}`}>
                      Jabatan
                    </label>
                    <input
                      id={`jb-${p.id}`}
                      className="input"
                      placeholder={i === 0 ? sorotPertama : "mis. Anggota"}
                      value={p.jabatan}
                      onChange={(e) => onUbah(groupKey, p.id, { jabatan: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="label text-xs" htmlFor={`dv-${p.id}`}>
                      Divisi
                    </label>
                    <select id={`dv-${p.id}`} className="input" value={groupKey} onChange={(e) => onPindah(groupKey, e.target.value, p)}>
                      {pilihan.map((o) => (
                        <option key={o.value} value={o.value}>
                          {o.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      ))}
      <div className="px-4 py-3 sm:px-5">
        <button type="button" className="btn-ghost w-full border border-dashed border-ink/20 text-ink/70" onClick={onTambah}>
          <IconPlus /> Tambah pengurus
        </button>
      </div>
    </div>
  );
}
