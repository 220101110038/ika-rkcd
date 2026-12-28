"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import RichEditor from "@/components/berita/RichEditor";
import { IconCheck, IconDown, IconEdit, IconExternal, IconPlus, IconRefresh, IconTrash, IconUp, IconX, Spinner } from "@/components/icons";
import { SampulTerbitan } from "@/components/jurnal/shared";
import { firebaseErrorMessage } from "@/lib/data";
import { clearConfigCache } from "@/lib/hooks";
import {
  ANGGOTA_KOSONG,
  BULAN,
  EMPTY_ARTIKEL,
  KEBIJAKAN,
  TEMPLAT_BAWAAN,
  getProfilJurnal,
  hapusArtikel,
  hapusTerbitan,
  labelTerbitan,
  listArtikelAdmin,
  listTerbitanAdmin,
  newId,
  saveArtikel,
  saveProfilJurnal,
  saveTerbitan,
  setTerbitTerbitan,
  cekKesiapan,
  urutArtikel,
  validateArtikel,
  type ButirKesiapan,
  type Artikel,
  type Penulis,
  type ProfilJurnal,
  type Terbitan,
} from "@/lib/jurnal";
import ImageInput from "./ImageInput";
import { PageHeader } from "./ui";

type Msg = { ok: boolean; text: string } | null;

function Pesan({ msg }: { msg: Msg }) {
  if (!msg) return null;
  return (
    <p role="status" className={`rounded-md px-3 py-2 text-sm font-medium ${msg.ok ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-700"}`}>
      {msg.text}
    </p>
  );
}

function F({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) {
  return (
    <label className="block min-w-0">
      <span className="label text-xs">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-[11.5px] text-ink/50">{hint}</span>}
    </label>
  );
}

export default function JurnalAdminView() {
  const [tab, setTab] = useState<"terbitan" | "profil" | "kesiapan">("terbitan");
  const [profil, setProfil] = useState<ProfilJurnal | null>(null);
  useEffect(() => {
    getProfilJurnal().then(setProfil);
  }, []);

  return (
    <div>
      <PageHeader
        title="Journal Sahabat"
        description="Kelola terbitan (volume & nomor), artikel, serta profil dan kebijakan jurnal."
        actions={
          <Link href="/jurnal" target="_blank" className="btn-outline">
            <IconExternal /> Lihat jurnal
          </Link>
        }
      />
      <div className="no-scrollbar mb-6 flex gap-1 overflow-x-auto border-b border-ink/10">
        {(
          [
            ["terbitan", "Terbitan & Artikel"],
            ["profil", "Profil & Kebijakan"],
            ["kesiapan", "Kesiapan Akreditasi"],
          ] as const
        ).map(([k, l]) => (
          <button
            key={k}
            type="button"
            onClick={() => setTab(k)}
            className={`-mb-px shrink-0 border-b-2 px-4 py-2.5 text-sm font-semibold ${tab === k ? "border-gold-500 text-navy-800" : "border-transparent text-ink/55 hover:text-ink"}`}
          >
            {l}
          </button>
        ))}
      </div>
      {!profil ? (
        <div className="card flex justify-center p-10">
          <Spinner />
        </div>
      ) : tab === "terbitan" ? (
        <TerbitanTab profil={profil} />
      ) : tab === "profil" ? (
        <ProfilTab profil={profil} onSaved={setProfil} />
      ) : (
        <KesiapanTab profil={profil} />
      )}
    </div>
  );
}

/* ========================================================= terbitan */

const terbitanBaru = (list: Terbitan[]): Terbitan => {
  const last = list[0];
  const tahun = new Date().getFullYear();
  return {
    id: "",
    volume: last ? (last.tahun < tahun ? last.volume + 1 : last.volume) : 1,
    nomor: last ? (last.tahun < tahun ? 1 : last.nomor + 1) : 1,
    tahun,
    bulan: "",
    judul: "",
    sampul: "",
    terbit: false,
    tanggalTerbit: "",
  };
};

function TerbitanTab({ profil }: { profil: ProfilJurnal }) {
  const [list, setList] = useState<Terbitan[] | null>(null);
  const [pilih, setPilih] = useState<string | null>(null);
  const [draft, setDraft] = useState<Terbitan | null>(null);
  const [msg, setMsg] = useState<Msg>(null);

  const muat = useCallback(async (selectId?: string) => {
    try {
      const l = await listTerbitanAdmin();
      setList(l);
      setPilih((p) => selectId ?? p ?? l[0]?.id ?? null);
    } catch (e) {
      setMsg({ ok: false, text: firebaseErrorMessage(e) });
      setList([]);
    }
  }, []);
  useEffect(() => {
    listTerbitanAdmin()
      .then((l) => {
        setList(l);
        setPilih((p) => p ?? l[0]?.id ?? null);
      })
      .catch((e) => {
        setMsg({ ok: false, text: firebaseErrorMessage(e) });
        setList([]);
      });
  }, []);

  if (!list) {
    return (
      <div className="card flex justify-center p-10">
        <Spinner />
      </div>
    );
  }
  const aktif = list.find((t) => t.id === pilih) ?? null;

  return (
    <div className="grid gap-6 lg:grid-cols-[260px_minmax(0,1fr)]">
      <aside className="space-y-3">
        <button type="button" className="btn-primary w-full" onClick={() => setDraft(terbitanBaru(list))}>
          <IconPlus /> Terbitan Baru
        </button>
        <Pesan msg={msg} />
        {list.length === 0 && !draft && <p className="card p-4 text-sm text-ink/55">Belum ada terbitan. Buat nomor perdana terlebih dahulu.</p>}
        <ul className="space-y-2">
          {list.map((t) => (
            <li key={t.id}>
              <button
                type="button"
                onClick={() => {
                  setPilih(t.id);
                  setDraft(null);
                }}
                className={`card flex w-full items-center gap-3 p-2.5 text-left transition ${pilih === t.id && !draft ? "ring-2 ring-navy-800" : "hover:border-ink/25"}`}
              >
                <SampulTerbitan t={t} nama={profil.nama} className="w-11 shrink-0 rounded-sm" />
                <span className="min-w-0">
                  <span className="block text-[14px] font-semibold text-ink">{labelTerbitan(t)}</span>
                  <span className={`mt-0.5 inline-block rounded-full px-2 py-0.5 text-[11px] font-semibold ${t.terbit ? "bg-emerald-50 text-emerald-700" : "bg-ink/5 text-ink/55"}`}>
                    {t.terbit ? "Terbit" : "Draf"}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </aside>

      <div className="min-w-0">
        {draft ? (
          <FormTerbitan
            awal={draft}
            onBatal={() => setDraft(null)}
            onSimpan={async (t) => {
              const id = t.id || newId();
              await saveTerbitan({ ...t, id });
              clearConfigCache();
              setDraft(null);
              await muat(id);
            }}
          />
        ) : aktif ? (
          <DetailTerbitan
            key={aktif.id}
            t={aktif}
            profil={profil}
            onEdit={() => setDraft(aktif)}
            onChanged={() => muat()}
            onDeleted={() => {
              setPilih(null);
              void muat();
            }}
          />
        ) : null}
      </div>
    </div>
  );
}

function FormTerbitan({
  awal,
  onSimpan,
  onBatal,
}: {
  awal: Terbitan;
  onSimpan: (t: Terbitan) => Promise<void>;
  onBatal: () => void;
}) {
  const [t, setT] = useState(awal);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<Msg>(null);
  const n = (v: string) => Math.max(0, parseInt(v, 10) || 0);

  return (
    <section className="card space-y-5 p-5">
      <h2 className="font-display text-xl font-semibold text-navy-800">{awal.id ? `Ubah ${labelTerbitan(awal)}` : "Terbitan baru"}</h2>
      <div className="grid gap-5 sm:grid-cols-[160px_minmax(0,1fr)]">
        <div className="space-y-2">
          <span className="label text-xs">Sampul (3:4)</span>
          <ImageInput value={t.sampul} onChange={(v) => setT({ ...t, sampul: v })} aspect="aspect-[210/297]" label="Unggah sampul (A4)" maxDim={1600} />
          <p className="text-[11.5px] text-ink/50">Kosongkan untuk memakai sampul otomatis.</p>
        </div>
        <div className="grid content-start gap-4 sm:grid-cols-3">
          <F label="Volume">
            <input className="input" inputMode="numeric" value={t.volume || ""} onChange={(e) => setT({ ...t, volume: n(e.target.value) })} />
          </F>
          <F label="Nomor">
            <input className="input" inputMode="numeric" value={t.nomor || ""} onChange={(e) => setT({ ...t, nomor: n(e.target.value) })} />
          </F>
          <F label="Tahun">
            <input className="input" inputMode="numeric" maxLength={4} value={t.tahun || ""} onChange={(e) => setT({ ...t, tahun: n(e.target.value) })} />
          </F>
          <F label="Bulan terbit">
            <select className="input" value={t.bulan} onChange={(e) => setT({ ...t, bulan: e.target.value })}>
              <option value="">—</option>
              {BULAN.map((b) => (
                <option key={b}>{b}</option>
              ))}
            </select>
          </F>
          <F label="Tanggal terbit">
            <input type="date" className="input" value={t.tanggalTerbit} onChange={(e) => setT({ ...t, tanggalTerbit: e.target.value })} />
          </F>
          <div className="sm:col-span-3">
            <F label="Judul tematik (opsional)">
              <input className="input" placeholder="mis. Integrasi Sains dan Nilai Keislaman" value={t.judul} onChange={(e) => setT({ ...t, judul: e.target.value })} />
            </F>
          </div>
        </div>
      </div>
      <Pesan msg={msg} />
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className="btn-primary"
          disabled={busy}
          onClick={async () => {
            if (!t.volume || !t.nomor || t.tahun < 1900) return setMsg({ ok: false, text: "Volume, nomor, dan tahun wajib diisi dengan benar." });
            setBusy(true);
            try {
              await onSimpan(t);
            } catch (e) {
              setMsg({ ok: false, text: firebaseErrorMessage(e) });
              setBusy(false);
            }
          }}
        >
          {busy && <Spinner />} Simpan Terbitan
        </button>
        <button type="button" className="btn-ghost" onClick={onBatal}>
          Batal
        </button>
      </div>
    </section>
  );
}

function DetailTerbitan({
  t,
  profil,
  onEdit,
  onChanged,
  onDeleted,
}: {
  t: Terbitan;
  profil: ProfilJurnal;
  onEdit: () => void;
  onChanged: () => void;
  onDeleted: () => void;
}) {
  const [artikel, setArtikel] = useState<Artikel[] | null>(null);
  const [edit, setEdit] = useState<Artikel | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<Msg>(null);

  const muat = useCallback(async () => {
    try {
      setArtikel(urutArtikel(await listArtikelAdmin(t.id), profil.bagian));
    } catch (e) {
      setMsg({ ok: false, text: firebaseErrorMessage(e) });
      setArtikel([]);
    }
  }, [t.id, profil.bagian]);
  useEffect(() => {
    listArtikelAdmin(t.id)
      .then((l) => setArtikel(urutArtikel(l, profil.bagian)))
      .catch((e) => {
        setMsg({ ok: false, text: firebaseErrorMessage(e) });
        setArtikel([]);
      });
  }, [t.id, profil.bagian]);

  const terbitkan = async (v: boolean) => {
    if (!artikel) return;
    if (v && !artikel.length && !confirm("Terbitan ini belum memiliki artikel. Tetap terbitkan?")) return;
    if (!v && !confirm(`Tarik ${labelTerbitan(t)} dari publik? Seluruh artikelnya ikut tersembunyi.`)) return;
    setBusy(true);
    try {
      await setTerbitTerbitan(t, v, artikel);
      clearConfigCache();
      setMsg({ ok: true, text: v ? "Terbitan berhasil dipublikasikan." : "Terbitan ditarik dari publik." });
      onChanged();
      await muat();
    } catch (e) {
      setMsg({ ok: false, text: firebaseErrorMessage(e) });
    } finally {
      setBusy(false);
    }
  };

  const geser = async (i: number, dir: -1 | 1) => {
    if (!artikel) return;
    const j = i + dir;
    if (j < 0 || j >= artikel.length) return;
    const next = [...artikel];
    [next[i], next[j]] = [next[j], next[i]];
    setArtikel(next);
    try {
      await Promise.all(next.map((a, k) => (a.urutan === k ? null : saveArtikel({ ...a, urutan: k }))));
      await muat();
    } catch (e) {
      setMsg({ ok: false, text: firebaseErrorMessage(e) });
    }
  };

  if (edit) {
    return (
      <FormArtikel
        awal={edit}
        profil={profil}
        terbitan={t}
        onBatal={() => setEdit(null)}
        onSimpan={async () => {
          setEdit(null);
          setMsg({ ok: true, text: "Artikel tersimpan." });
          await muat();
        }}
      />
    );
  }

  return (
    <div className="space-y-5">
      <section className="card flex flex-col gap-4 p-5 sm:flex-row sm:items-center">
        <SampulTerbitan t={t} nama={profil.nama} className="w-20 shrink-0 rounded-md" />
        <div className="min-w-0 flex-1">
          <h2 className="font-display text-xl font-semibold text-navy-800">{labelTerbitan(t)}</h2>
          <p className="text-sm text-ink/55">
            {[t.judul, t.bulan && `${t.bulan} ${t.tahun}`].filter(Boolean).join(" · ") || "Tanpa judul tematik"}
          </p>
          <p className={`mt-1 text-[12.5px] font-semibold ${t.terbit ? "text-emerald-700" : "text-ink/50"}`}>
            {t.terbit ? "● Terbit — dapat dilihat publik" : "○ Draf — belum terlihat publik"}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn-outline" onClick={onEdit}>
            <IconEdit /> Ubah
          </button>
          <button type="button" className={t.terbit ? "btn-outline" : "btn-gold"} disabled={busy} onClick={() => terbitkan(!t.terbit)}>
            {busy && <Spinner />} {t.terbit ? "Tarik dari publik" : "Terbitkan"}
          </button>
          <button
            type="button"
            className="btn-ghost text-red-700"
            aria-label="Hapus terbitan"
            onClick={async () => {
              if (artikel?.length) return setMsg({ ok: false, text: "Hapus semua artikel di terbitan ini terlebih dahulu." });
              if (!confirm(`Hapus ${labelTerbitan(t)}?`)) return;
              try {
                await hapusTerbitan(t.id);
                clearConfigCache();
                onDeleted();
              } catch (e) {
                setMsg({ ok: false, text: firebaseErrorMessage(e) });
              }
            }}
          >
            <IconTrash />
          </button>
        </div>
      </section>
      <Pesan msg={msg} />

      <section className="card overflow-hidden">
        <header className="flex items-center justify-between gap-3 border-b border-ink/10 px-5 py-3.5">
          <h3 className="font-display text-lg font-semibold text-navy-800">
            Artikel <span className="text-ink/40">({artikel?.length ?? 0})</span>
          </h3>
          <button
            type="button"
            className="btn-primary"
            onClick={() => setEdit({ ...EMPTY_ARTIKEL(t.id, t.terbit, profil.bagian[0] ?? ""), urutan: artikel?.length ?? 0 })}
          >
            <IconPlus /> Tambah Artikel
          </button>
        </header>
        {!artikel ? (
          <div className="flex justify-center p-8">
            <Spinner />
          </div>
        ) : artikel.length === 0 ? (
          <p className="px-5 py-8 text-center text-sm text-ink/55">Belum ada artikel.</p>
        ) : (
          <ol className="divide-y divide-ink/8">
            {artikel.map((a, i) => (
              <li key={a.id} className="flex items-start gap-3 px-5 py-4">
                <span className="mt-0.5 font-mono text-xs text-ink/40">{String(i + 1).padStart(2, "0")}</span>
                <div className="min-w-0 flex-1">
                  {a.bagian && <p className="text-[10.5px] font-bold tracking-[0.16em] text-gold-700 uppercase">{a.bagian}</p>}
                  <p className="font-semibold text-ink">{a.judul}</p>
                  <p className="mt-0.5 text-[13px] text-ink/55">
                    {a.penulis.map((p) => p.nama).join(", ")}
                    {a.halaman && ` · hlm. ${a.halaman}`}
                    {!a.pdf && <span className="ml-2 text-gold-700">· PDF belum ada</span>}
                  </p>
                  {(a.dilihat > 0 || a.diunduh > 0) && (
                    <p className="mt-1 font-mono text-[11.5px] text-ink/45">
                      {a.dilihat.toLocaleString("id-ID")} dilihat · {a.diunduh.toLocaleString("id-ID")} unduhan
                    </p>
                  )}
                </div>
                <div className="flex shrink-0 gap-0.5">
                  <button type="button" className="btn-ghost min-h-8 px-2" disabled={i === 0} onClick={() => geser(i, -1)} aria-label="Naikkan">
                    <IconUp />
                  </button>
                  <button type="button" className="btn-ghost min-h-8 px-2" disabled={i === artikel.length - 1} onClick={() => geser(i, 1)} aria-label="Turunkan">
                    <IconDown />
                  </button>
                  <button type="button" className="btn-ghost min-h-8 px-2" onClick={() => setEdit(a)} aria-label="Ubah artikel">
                    <IconEdit />
                  </button>
                  <button
                    type="button"
                    className="btn-ghost min-h-8 px-2 text-red-700"
                    aria-label="Hapus artikel"
                    onClick={async () => {
                      if (!confirm(`Hapus artikel "${a.judul}"?`)) return;
                      try {
                        await hapusArtikel(a.id);
                        await muat();
                      } catch (e) {
                        setMsg({ ok: false, text: firebaseErrorMessage(e) });
                      }
                    }}
                  >
                    <IconTrash />
                  </button>
                </div>
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}

/* ========================================================== artikel */

function FormArtikel({
  awal,
  profil,
  terbitan,
  onSimpan,
  onBatal,
}: {
  awal: Artikel;
  profil: ProfilJurnal;
  terbitan: Terbitan;
  onSimpan: () => Promise<void>;
  onBatal: () => void;
}) {
  const [a, setA] = useState<Artikel>(awal);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<Msg>(null);
  const set = (patch: Partial<Artikel>) => setA((x) => ({ ...x, ...patch }));
  const setPenulis = (i: number, patch: Partial<Penulis>) => set({ penulis: a.penulis.map((p, j) => (j === i ? { ...p, ...patch } : p)) });

  const simpan = async () => {
    const err = validateArtikel(a);
    if (err) return setMsg({ ok: false, text: err });
    setBusy(true);
    setMsg(null);
    try {
      await saveArtikel({ ...a, terbit: terbitan.terbit, terbitanId: terbitan.id });
      await onSimpan();
    } catch (e) {
      setMsg({ ok: false, text: firebaseErrorMessage(e) });
      setBusy(false);
    }
  };

  const bagian = profil.bagian.includes(a.bagian) || !a.bagian ? profil.bagian : [...profil.bagian, a.bagian];

  return (
    <section className="card space-y-6 p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display text-xl font-semibold text-navy-800">{awal.id ? "Ubah artikel" : "Artikel baru"}</h2>
        <span className="text-sm text-ink/50">{labelTerbitan(terbitan)}</span>
      </div>

      <div className="grid gap-4 sm:grid-cols-[220px_minmax(0,1fr)]">
        <F label="Bagian">
          <select className="input" value={a.bagian} onChange={(e) => set({ bagian: e.target.value })}>
            <option value="">—</option>
            {bagian.map((b) => (
              <option key={b}>{b}</option>
            ))}
          </select>
        </F>
        <F label="Judul (Indonesia) *">
          <input className="input" value={a.judul} onChange={(e) => set({ judul: e.target.value })} />
        </F>
        <div className="sm:col-span-2">
          <F label="Judul (Inggris)">
            <input className="input" value={a.judulEn} onChange={(e) => set({ judulEn: e.target.value })} />
          </F>
        </div>
      </div>

      <fieldset className="space-y-3">
        <legend className="label">Penulis *</legend>
        {a.penulis.map((p, i) => (
          <div key={i} className="@container rounded-lg border border-ink/10 bg-paper/50 p-3">
            <div className="grid gap-3 @2xl:grid-cols-[1.2fr_1.4fr_1fr_0.9fr_auto] @2xl:items-end">
              <F label={`Nama penulis ${i + 1}`}>
                <input className="input" value={p.nama} onChange={(e) => setPenulis(i, { nama: e.target.value })} />
              </F>
              <F label="Afiliasi">
                <input className="input" placeholder="mis. UIN Maulana Malik Ibrahim Malang" value={p.afiliasi} onChange={(e) => setPenulis(i, { afiliasi: e.target.value })} />
              </F>
              <F label="Email">
                <input className="input" type="email" value={p.email} onChange={(e) => setPenulis(i, { email: e.target.value })} />
              </F>
              <F label="ORCID">
                <input className="input font-mono text-sm" placeholder="0000-0000-0000-0000" value={p.orcid} onChange={(e) => setPenulis(i, { orcid: e.target.value })} />
              </F>
              <div className="flex gap-0.5">
                <button
                  type="button"
                  className="btn-ghost min-h-11 px-2"
                  disabled={i === 0}
                  aria-label="Naikkan penulis"
                  onClick={() => {
                    const n = [...a.penulis];
                    [n[i - 1], n[i]] = [n[i], n[i - 1]];
                    set({ penulis: n });
                  }}
                >
                  <IconUp />
                </button>
                <button
                  type="button"
                  className="btn-ghost min-h-11 px-2 text-red-700"
                  disabled={a.penulis.length === 1}
                  aria-label="Hapus penulis"
                  onClick={() => set({ penulis: a.penulis.filter((_, j) => j !== i) })}
                >
                  <IconTrash />
                </button>
              </div>
            </div>
          </div>
        ))}
        <button
          type="button"
          className="btn-ghost border border-dashed border-ink/20"
          onClick={() => set({ penulis: [...a.penulis, { nama: "", afiliasi: "", email: "", orcid: "" }] })}
        >
          <IconPlus /> Tambah penulis
        </button>
        <p className="text-[11.5px] text-ink/50">Email penulis pertama yang diisi tampil sebagai alamat korespondensi.</p>
      </fieldset>

      <div className="grid gap-4 lg:grid-cols-2">
        <F label="Abstrak (Indonesia) *">
          <textarea className="input text-sm leading-relaxed" rows={8} value={a.abstrak} onChange={(e) => set({ abstrak: e.target.value })} />
        </F>
        <F label="Abstract (Inggris)">
          <textarea className="input text-sm leading-relaxed" rows={8} value={a.abstract} onChange={(e) => set({ abstract: e.target.value })} />
        </F>
        <F label="Kata kunci" hint="Pisahkan dengan titik koma (;)">
          <input className="input" value={a.kataKunci} onChange={(e) => set({ kataKunci: e.target.value })} />
        </F>
        <F label="Keywords" hint="Separate with semicolons (;)">
          <input className="input" value={a.keywords} onChange={(e) => set({ keywords: e.target.value })} />
        </F>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <F label="Halaman">
          <input className="input" placeholder="1–12" value={a.halaman} onChange={(e) => set({ halaman: e.target.value })} />
        </F>
        <div className="lg:col-span-3">
          <F label="DOI" hint={profil.doiPrefix ? `Prefiks DOI jurnal: ${profil.doiPrefix}` : undefined}>
            <input className="input font-mono text-sm" placeholder="10.xxxx/sahabat.v1i1.1" value={a.doi} onChange={(e) => set({ doi: e.target.value })} />
          </F>
        </div>
        <div className="sm:col-span-2 lg:col-span-4">
          <F label="Tautan PDF" hint="Unggah PDF ke Google Drive (akses: siapa saja yang memiliki link) atau penyimpanan lain, lalu tempel tautannya di sini.">
            <input className="input" placeholder="https://drive.google.com/…" value={a.pdf} onChange={(e) => set({ pdf: e.target.value })} />
          </F>
        </div>
        <F label="Diterima">
          <input type="date" className="input" value={a.diterima} onChange={(e) => set({ diterima: e.target.value })} />
        </F>
        <F label="Direvisi">
          <input type="date" className="input" value={a.direvisi} onChange={(e) => set({ direvisi: e.target.value })} />
        </F>
        <F label="Disetujui">
          <input type="date" className="input" value={a.disetujui} onChange={(e) => set({ disetujui: e.target.value })} />
        </F>
      </div>

      <F label="Daftar pustaka" hint="Satu rujukan per baris, format APA 7.">
        <textarea className="input font-mono text-[12.5px] leading-relaxed" rows={8} value={a.referensi} onChange={(e) => set({ referensi: e.target.value })} />
      </F>

      <Pesan msg={msg} />
      <div className="sticky bottom-4 z-10 flex flex-wrap gap-2 rounded-lg bg-white/90 p-2 shadow-lg ring-1 ring-ink/10 backdrop-blur">
        <button type="button" className="btn-primary" disabled={busy} onClick={simpan}>
          {busy && <Spinner />} Simpan Artikel
        </button>
        <button type="button" className="btn-ghost" onClick={onBatal}>
          Batal
        </button>
      </div>
    </section>
  );
}

/* ========================================================= profil */

function ProfilTab({ profil, onSaved }: { profil: ProfilJurnal; onSaved: (p: ProfilJurnal) => void }) {
  const [p, setP] = useState(profil);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<Msg>(null);
  const [buka, setBuka] = useState<string | null>(null);
  const set = (patch: Partial<ProfilJurnal>) => {
    setP((x) => ({ ...x, ...patch }));
    setMsg(null);
  };

  const simpan = async () => {
    if (!p.nama.trim()) return setMsg({ ok: false, text: "Nama jurnal wajib diisi." });
    setBusy(true);
    try {
      await saveProfilJurnal(p);
      clearConfigCache();
      onSaved(p);
      setMsg({ ok: true, text: "Profil & kebijakan jurnal tersimpan." });
    } catch (e) {
      setMsg({ ok: false, text: firebaseErrorMessage(e) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <section className="card grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-3">
        <F label="Nama jurnal *">
          <input className="input" value={p.nama} onChange={(e) => set({ nama: e.target.value })} />
        </F>
        <F label="Singkatan">
          <input className="input" value={p.singkatan} onChange={(e) => set({ singkatan: e.target.value })} />
        </F>
        <F label="Tagline">
          <input className="input" value={p.tagline} onChange={(e) => set({ tagline: e.target.value })} />
        </F>
        <F label="e-ISSN (online)" hint="Kosongkan bila belum terbit">
          <input className="input font-mono" placeholder="xxxx-xxxx" value={p.issnOnline} onChange={(e) => set({ issnOnline: e.target.value })} />
        </F>
        <F label="p-ISSN (cetak)">
          <input className="input font-mono" placeholder="xxxx-xxxx" value={p.issnCetak} onChange={(e) => set({ issnCetak: e.target.value })} />
        </F>
        <F label="Prefiks DOI">
          <input className="input font-mono" placeholder="10.xxxxx" value={p.doiPrefix} onChange={(e) => set({ doiPrefix: e.target.value })} />
        </F>
        <F label="Penerbit">
          <input className="input" value={p.penerbit} onChange={(e) => set({ penerbit: e.target.value })} />
        </F>
        <F label="Frekuensi terbit">
          <input className="input" value={p.frekuensi} onChange={(e) => set({ frekuensi: e.target.value })} />
        </F>
        <F label="Bahasa">
          <input className="input" value={p.bahasa} onChange={(e) => set({ bahasa: e.target.value })} />
        </F>
        <F label="Lisensi">
          <input className="input" value={p.lisensi} onChange={(e) => set({ lisensi: e.target.value })} />
        </F>
        <F label="Email redaksi" hint="Tujuan pengiriman naskah">
          <input className="input" type="email" value={p.emailRedaksi} onChange={(e) => set({ emailRedaksi: e.target.value })} />
        </F>
        <F label="Alamat redaksi" hint="Tampil di halaman Kontak dan kaki jurnal">
          <input className="input" value={p.alamat} onChange={(e) => set({ alamat: e.target.value })} />
        </F>
        <F label="Kontak utama (nama)">
          <input className="input" value={p.kontakNama} onChange={(e) => set({ kontakNama: e.target.value })} />
        </F>
        <F label="Telepon/WhatsApp redaksi">
          <input className="input" inputMode="tel" value={p.kontakTelepon} onChange={(e) => set({ kontakTelepon: e.target.value })} />
        </F>
        <F label="Peringkat akreditasi" hint="Isi hanya setelah SK terbit, mis. SINTA 3. Kosong = tidak ditampilkan">
          <select className="input" value={p.akreditasi} onChange={(e) => set({ akreditasi: e.target.value })}>
            <option value="">Belum terakreditasi</option>
            {["SINTA 1", "SINTA 2", "SINTA 3", "SINTA 4", "SINTA 5", "SINTA 6"].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </F>
        <F label="Nomor SK akreditasi">
          <input className="input" value={p.skAkreditasi} onChange={(e) => set({ skAkreditasi: e.target.value })} />
        </F>
        <F label="Tautan sertifikat akreditasi">
          <input className="input" type="url" value={p.sertifikatUrl} onChange={(e) => set({ sertifikatUrl: e.target.value })} />
        </F>
        <F label="Tautan templat naskah" hint="Kosongkan untuk memakai templat bawaan Journal Sahabat (.docx)">
          <input className="input" type="url" placeholder={TEMPLAT_BAWAAN} value={p.templatUrl} onChange={(e) => set({ templatUrl: e.target.value })} />
        </F>
        <F label="Bagian / rubrik" hint="Satu per baris">
          <textarea className="input text-sm" rows={3} value={p.bagian.join("\n")} onChange={(e) => set({ bagian: e.target.value.split("\n") })} />
        </F>
        <div className="sm:col-span-2 lg:col-span-3">
          <F label="Deskripsi jurnal">
            <textarea className="input text-sm leading-relaxed" rows={3} value={p.deskripsi} onChange={(e) => set({ deskripsi: e.target.value })} />
          </F>
        </div>
      </section>

      <section className="card overflow-hidden">
        <header className="flex items-center justify-between gap-3 border-b border-ink/10 px-5 py-3.5">
          <div>
            <h3 className="font-display text-lg font-semibold text-navy-800">Tim Redaksi</h3>
            <p className="text-xs text-ink/55">Dikelompokkan otomatis berdasarkan peran (Ketua Dewan Redaksi, Editor, Mitra Bestari, …).</p>
          </div>
          <button type="button" className="btn-outline" onClick={() => set({ tim: [...p.tim, { ...ANGGOTA_KOSONG }] })}>
            <IconPlus /> Tambah
          </button>
        </header>
        <div className="divide-y divide-ink/8">
          {p.tim.length === 0 && <p className="px-5 py-6 text-center text-sm text-ink/55">Belum ada anggota redaksi.</p>}
          {p.tim.map((t, i) => (
            <div key={i} className="grid gap-3 px-5 py-3 sm:grid-cols-[1fr_1fr_1.3fr_auto] sm:items-end">
              <F label="Nama">
                <input className="input" value={t.nama} onChange={(e) => set({ tim: p.tim.map((x, j) => (j === i ? { ...x, nama: e.target.value } : x)) })} />
              </F>
              <F label="Peran">
                <input
                  className="input"
                  list="peran-redaksi"
                  value={t.peran}
                  onChange={(e) => set({ tim: p.tim.map((x, j) => (j === i ? { ...x, peran: e.target.value } : x)) })}
                />
              </F>
              <F label="Afiliasi">
                <input className="input" value={t.afiliasi} onChange={(e) => set({ tim: p.tim.map((x, j) => (j === i ? { ...x, afiliasi: e.target.value } : x)) })} />
              </F>
              <button type="button" className="btn-ghost min-h-11 px-2 text-red-700" aria-label="Hapus" onClick={() => set({ tim: p.tim.filter((_, j) => j !== i) })}>
                <IconTrash />
              </button>
              <div className="grid grid-cols-2 gap-3 sm:col-span-4 lg:grid-cols-4">
                {(
                  [
                    ["sinta", "ID SINTA"],
                    ["scholar", "ID Google Scholar"],
                    ["scopus", "ID Scopus"],
                    ["orcid", "ORCID"],
                  ] as const
                ).map(([k, l]) => (
                  <F key={k} label={l}>
                    <input
                      className="input font-mono text-[13px]"
                      placeholder="ID atau tautan"
                      value={t[k]}
                      onChange={(e) => set({ tim: p.tim.map((x, j) => (j === i ? { ...x, [k]: e.target.value } : x)) })}
                    />
                  </F>
                ))}
              </div>
            </div>
          ))}
          <datalist id="peran-redaksi">
            {["Penanggung Jawab", "Ketua Dewan Redaksi", "Redaktur Pelaksana", "Dewan Editor", "Mitra Bestari", "Penyunting Bahasa", "Tata Letak"].map((r) => (
              <option key={r} value={r} />
            ))}
          </datalist>
        </div>
      </section>

      <section className="card overflow-hidden">
        <header className="flex items-center justify-between gap-3 border-b border-ink/10 px-5 py-3.5">
          <div>
            <h3 className="font-display text-lg font-semibold text-navy-800">Pengumuman</h3>
            <p className="text-xs text-ink/55">Tampil di beranda jurnal (3 terbaru di atas), misalnya panggilan naskah (call for papers).</p>
          </div>
          <button
            type="button"
            className="btn-outline"
            onClick={() => set({ pengumuman: [{ judul: "", tanggal: new Date().toISOString().slice(0, 10), isi: "" }, ...p.pengumuman] })}
          >
            <IconPlus /> Tambah
          </button>
        </header>
        <div className="divide-y divide-ink/8">
          {p.pengumuman.length === 0 && <p className="px-5 py-6 text-center text-sm text-ink/55">Belum ada pengumuman.</p>}
          {p.pengumuman.map((x, i) => (
            <div key={i} className="grid gap-3 px-5 py-3 sm:grid-cols-[1fr_160px_auto] sm:items-end">
              <F label="Judul">
                <input className="input" value={x.judul} onChange={(e) => set({ pengumuman: p.pengumuman.map((y, j) => (j === i ? { ...y, judul: e.target.value } : y)) })} />
              </F>
              <F label="Tanggal">
                <input className="input" type="date" value={x.tanggal} onChange={(e) => set({ pengumuman: p.pengumuman.map((y, j) => (j === i ? { ...y, tanggal: e.target.value } : y)) })} />
              </F>
              <button type="button" className="btn-ghost min-h-11 px-2 text-red-700" aria-label="Hapus" onClick={() => set({ pengumuman: p.pengumuman.filter((_, j) => j !== i) })}>
                <IconTrash />
              </button>
              <div className="sm:col-span-3">
                <F label="Isi">
                  <textarea className="input text-sm" rows={2} value={x.isi} onChange={(e) => set({ pengumuman: p.pengumuman.map((y, j) => (j === i ? { ...y, isi: e.target.value } : y)) })} />
                </F>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="card overflow-hidden">
        <header className="flex items-center justify-between gap-3 border-b border-ink/10 px-5 py-3.5">
          <div>
            <h3 className="font-display text-lg font-semibold text-navy-800">Pengindeks</h3>
            <p className="text-xs text-ink/55">Isi hanya layanan yang benar-benar sudah mengindeks jurnal (Google Scholar, GARUDA, SINTA, DOAJ, …).</p>
          </div>
          <button type="button" className="btn-outline" onClick={() => set({ pengindeks: [...p.pengindeks, { nama: "", url: "" }] })}>
            <IconPlus /> Tambah
          </button>
        </header>
        <div className="divide-y divide-ink/8">
          {p.pengindeks.length === 0 && <p className="px-5 py-6 text-center text-sm text-ink/55">Belum ada pengindeks. Blok “Diindeks Oleh” disembunyikan.</p>}
          {p.pengindeks.map((x, i) => (
            <div key={i} className="grid gap-3 px-5 py-3 sm:grid-cols-[1fr_1.5fr_auto] sm:items-end">
              <F label="Nama layanan">
                <input className="input" list="nama-pengindeks" value={x.nama} onChange={(e) => set({ pengindeks: p.pengindeks.map((y, j) => (j === i ? { ...y, nama: e.target.value } : y)) })} />
              </F>
              <F label="Tautan profil jurnal">
                <input className="input" type="url" value={x.url} onChange={(e) => set({ pengindeks: p.pengindeks.map((y, j) => (j === i ? { ...y, url: e.target.value } : y)) })} />
              </F>
              <button type="button" className="btn-ghost min-h-11 px-2 text-red-700" aria-label="Hapus" onClick={() => set({ pengindeks: p.pengindeks.filter((_, j) => j !== i) })}>
                <IconTrash />
              </button>
            </div>
          ))}
          <datalist id="nama-pengindeks">
            {["Google Scholar", "GARUDA", "SINTA", "DOAJ", "Crossref", "Dimensions", "BASE", "Moraref"].map((r) => (
              <option key={r} value={r} />
            ))}
          </datalist>
        </div>
      </section>

      <section className="card overflow-hidden">
        <header className="border-b border-ink/10 px-5 py-3.5">
          <h3 className="font-display text-lg font-semibold text-navy-800">Kebijakan & Pedoman</h3>
          <p className="text-xs text-ink/55">Sudah terisi teks bawaan yang lazim dipakai jurnal ilmiah; sesuaikan dengan kebijakan redaksi.</p>
        </header>
        <div className="divide-y divide-ink/8">
          {KEBIJAKAN.map((k) => (
            <div key={k.key}>
              <button
                type="button"
                onClick={() => setBuka(buka === k.key ? null : k.key)}
                aria-expanded={buka === k.key}
                className="flex w-full items-center justify-between px-5 py-3.5 text-left text-[15px] font-semibold text-ink hover:bg-ink/[0.02]"
              >
                {k.label}
                <IconDown className={`transition-transform ${buka === k.key ? "rotate-180" : ""}`} />
              </button>
              {buka === k.key && (
                <div className="px-5 pb-5">
                  <RichEditor value={p.kebijakan[k.key]} onChange={(html) => set({ kebijakan: { ...p.kebijakan, [k.key]: html } })} />
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      <div className="sticky bottom-4 z-20">
        <div className="card flex flex-col gap-3 p-3 shadow-xl shadow-ink/10 sm:flex-row sm:items-center sm:justify-between">
          <div className="px-2">
            <Pesan msg={msg} />
          </div>
          <button type="button" className="btn-primary" disabled={busy} onClick={simpan}>
            {busy && <Spinner />} Simpan Profil
          </button>
        </div>
      </div>
    </div>
  );
}

/* ================================================= kesiapan akreditasi */

function DaftarKesiapan({ judul, list }: { judul: string; list: ButirKesiapan[] }) {
  return (
    <section className="card overflow-hidden">
      <h3 className="border-b border-ink/10 px-5 py-3.5 font-display text-lg font-semibold text-navy-800">{judul}</h3>
      <ul className="divide-y divide-ink/8">
        {list.map((b) => (
          <li key={b.judul} className="flex items-start gap-3 px-5 py-3">
            <span
              className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${b.ok ? "bg-emerald-100 text-emerald-700" : b.wajib ? "bg-red-100 text-red-700" : "bg-amber-100 text-amber-700"}`}
            >
              {b.ok ? <IconCheck width={14} height={14} /> : <IconX width={14} height={14} />}
            </span>
            <div className="min-w-0">
              <p className="font-semibold text-ink">{b.judul}</p>
              <p className="text-[13px] text-ink/60">{b.catatan}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}

function KesiapanTab({ profil }: { profil: ProfilJurnal }) {
  const [data, setData] = useState<{ butir: ButirKesiapan[] } | null>(null);
  const [n, setN] = useState(0);
  useEffect(() => {
    let on = true;
    (async () => {
      const terbitan = await listTerbitanAdmin();
      const artikel = (await Promise.all(terbitan.map((t) => listArtikelAdmin(t.id)))).flat();
      if (on) setData({ butir: cekKesiapan(profil, terbitan, artikel) });
    })().catch(() => on && setData({ butir: [] }));
    return () => {
      on = false;
    };
  }, [profil, n]);

  if (!data)
    return (
      <div className="card flex justify-center p-10">
        <Spinner />
      </div>
    );
  const wajib = data.butir.filter((b) => b.wajib);
  const lain = data.butir.filter((b) => !b.wajib);
  const skor = data.butir.length ? Math.round((data.butir.filter((b) => b.ok).length / data.butir.length) * 100) : 0;

  return (
    <div className="space-y-6">
      <section className="card flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="font-display text-3xl font-semibold text-navy-800">{skor}%</p>
          <p className="text-sm text-ink/60">
            butir terpenuhi · {wajib.filter((b) => !b.ok).length} syarat wajib belum terpenuhi
          </p>
          <p className="mt-2 max-w-2xl text-[12.5px] text-ink/50">
            Pemeriksaan mandiri berdasarkan syarat dan unsur penilaian akreditasi yang umum dipakai ARJUNA (SINTA). Ini bukan nilai resmi; nilai
            SINTA juga menilai mutu substansi artikel, penyuntingan, dan keteraturan terbit. Cocokkan dengan petunjuk teknis akreditasi terbaru di
            arjuna.kemdiktisaintek.go.id sebelum mengajukan.
          </p>
        </div>
        <button type="button" className="btn-outline shrink-0" onClick={() => { setData(null); setN((x) => x + 1); }}>
          <IconRefresh /> Periksa ulang
        </button>
      </section>
      <DaftarKesiapan judul="Syarat pengajuan (wajib)" list={wajib} />
      <DaftarKesiapan judul="Unsur penilaian & praktik baik" list={lain} />
    </div>
  );
}
