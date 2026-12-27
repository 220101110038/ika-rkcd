"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import ArticleBody from "@/components/berita/ArticleBody";
import { Sampul } from "@/components/berita/BeritaCard";
import CoverInput from "@/components/berita/CoverInput";
import RichEditor from "@/components/berita/RichEditor";
import { IconCheck, IconEdit, IconExternal, IconEye, IconPlus, IconSearch, IconTrash, IconX, Spinner } from "@/components/icons";
import {
  BERITA_KATEGORI,
  BERITA_LIMIT,
  BERITA_STATUS,
  EMPTY_BERITA,
  getBeritaKontak,
  hapusBerita,
  listBeritaAdmin,
  setStatusBerita,
  simpanBerita,
  validateBerita,
  type Berita,
  type BeritaInput,
  type BeritaKontak,
  type BeritaStatus,
} from "@/lib/berita";
import { firebaseErrorMessage } from "@/lib/data";
import { formatDateTime, waLink } from "@/lib/format";
import { Modal, PageHeader } from "./ui";

const STATUS_STYLE: Record<BeritaStatus, string> = {
  Menunggu: "bg-gold-200/60 text-gold-700 ring-gold-500/40",
  Terbit: "bg-emerald-50 text-emerald-700 ring-emerald-600/25",
  Draf: "bg-ink/5 text-ink/60 ring-ink/15",
  Ditolak: "bg-red-50 text-red-700 ring-red-600/20",
};

const TAB_LABEL: Record<BeritaStatus, string> = {
  Menunggu: "Menunggu tinjauan",
  Terbit: "Terbit",
  Draf: "Draf",
  Ditolak: "Ditolak",
};

function Badge({ s }: { s: BeritaStatus }) {
  return <span className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ${STATUS_STYLE[s]}`}>{s}</span>;
}

export default function BeritaAdminView() {
  const [list, setList] = useState<Berita[] | null>(null);
  const [error, setError] = useState("");
  const [tab, setTab] = useState<BeritaStatus>("Menunggu");
  const [q, setQ] = useState("");
  const [editing, setEditing] = useState<Berita | "new" | null>(null);

  const reload = useCallback(async () => {
    try {
      setList(await listBeritaAdmin());
      setError("");
    } catch (e) {
      setError(firebaseErrorMessage(e));
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- muat data saat halaman dibuka
    void reload();
  }, [reload]);

  const counts = useMemo(() => {
    const c = { Menunggu: 0, Terbit: 0, Draf: 0, Ditolak: 0 } as Record<BeritaStatus, number>;
    for (const b of list ?? []) c[b.status]++;
    return c;
  }, [list]);

  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return (list ?? []).filter(
      (b) => b.status === tab && (!needle || [b.judul, b.penulis, b.tag].some((s) => s.toLowerCase().includes(needle))),
    );
  }, [list, tab, q]);

  return (
    <div>
      <PageHeader
        title="Berita"
        description="Meja redaksi: tinjau kiriman pengunjung, sunting, lalu terbitkan. Tulisan baru tampil di situs setelah berstatus Terbit."
        actions={
          <>
            <Link href="/berita" target="_blank" className="btn-outline">
              <IconExternal /> Lihat halaman
            </Link>
            <button type="button" className="btn-primary" onClick={() => setEditing("new")}>
              <IconPlus /> Tulis berita
            </button>
          </>
        }
      />

      {error && <p className="mb-4 rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-800">{error}</p>}

      <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="-mx-1 flex gap-1 overflow-x-auto px-1" role="tablist">
          {BERITA_STATUS.map((s) => (
            <button
              key={s}
              type="button"
              role="tab"
              aria-selected={tab === s}
              onClick={() => setTab(s)}
              className={`flex items-center gap-2 rounded-md px-3.5 py-2 text-sm font-semibold whitespace-nowrap transition ${
                tab === s ? "bg-navy-800 text-white" : "text-ink/60 hover:bg-ink/5 hover:text-ink"
              }`}
            >
              {TAB_LABEL[s]}
              <span
                className={`rounded-full px-1.5 text-[11px] ${
                  tab === s ? "bg-white/20" : s === "Menunggu" && counts[s] ? "bg-gold-400 text-navy-900" : "bg-ink/8"
                }`}
              >
                {counts[s]}
              </span>
            </button>
          ))}
        </div>
        <label className="relative md:w-72">
          <span className="sr-only">Cari</span>
          <IconSearch className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-ink/40" />
          <input className="input py-2 pl-9 text-sm" placeholder="Cari judul, penulis, tag…" value={q} onChange={(e) => setQ(e.target.value)} />
        </label>
      </div>

      <div className="card divide-y divide-ink/8">
        {list === null && !error ? (
          <div className="flex items-center gap-2 p-6 text-sm text-ink/60">
            <Spinner /> Memuat…
          </div>
        ) : shown.length === 0 ? (
          <p className="p-8 text-center text-sm text-ink/55">
            {tab === "Menunggu" ? "Tidak ada kiriman yang menunggu tinjauan." : "Belum ada tulisan di sini."}
          </p>
        ) : (
          shown.map((b) => (
            <button
              key={b.id}
              type="button"
              onClick={() => setEditing(b)}
              className="flex w-full items-center gap-4 p-4 text-left transition hover:bg-paper"
            >
              <Sampul b={b} width={240} className="aspect-video w-28 shrink-0 rounded sm:w-36" />
              <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-center gap-2 text-xs text-ink/55">
                  <Badge s={b.status} />
                  <span className="font-semibold tracking-wider text-gold-700 uppercase">{b.kategori}</span>
                  <span>{formatDateTime(b.updatedAt ?? b.createdAt)}</span>
                </span>
                <span className="mt-1 line-clamp-2 block font-display text-lg leading-snug text-navy-800">{b.judul}</span>
                <span className="mt-0.5 block text-sm text-ink/60">Oleh {b.penulis}</span>
                {b.status === "Ditolak" && b.catatan && (
                  <span className="mt-1 block text-xs text-red-700">Catatan: {b.catatan}</span>
                )}
              </span>
              <span className="hidden shrink-0 text-sm font-semibold text-navy-700 sm:block">
                {b.status === "Menunggu" ? "Tinjau" : "Buka"} →
              </span>
            </button>
          ))
        )}
      </div>

      {editing && (
        <Editor
          key={editing === "new" ? "new" : editing.id}
          berita={editing === "new" ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={async (status) => {
            setEditing(null);
            setTab(status);
            await reload();
          }}
        />
      )}
    </div>
  );
}

function Editor({
  berita,
  onClose,
  onSaved,
}: {
  berita: Berita | null;
  onClose: () => void;
  onSaved: (status: BeritaStatus) => void | Promise<void>;
}) {
  const [d, setD] = useState<BeritaInput>(() => (berita ? { ...berita } : { ...EMPTY_BERITA, penulis: "Redaksi IKA-PMII KAWAH" }));
  const [catatan, setCatatan] = useState(berita?.catatan ?? "");
  const [kontak, setKontak] = useState<BeritaKontak | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<string>("");
  const [fail, setFail] = useState("");
  const [preview, setPreview] = useState(false);
  const [rejecting, setRejecting] = useState(false);

  useEffect(() => {
    if (!berita) return;
    getBeritaKontak(berita.id)
      .then(setKontak)
      .catch(() => undefined);
  }, [berita]);

  const set = <K extends keyof BeritaInput>(k: K, v: BeritaInput[K]) => {
    setD((p) => ({ ...p, [k]: v }));
    if (errors[k]) setErrors((e) => ({ ...e, [k]: "" }));
  };

  async function save(status: BeritaStatus) {
    setFail("");
    if (status !== "Ditolak") {
      const errs = validateBerita(d);
      setErrors(errs);
      if (Object.keys(errs).length) {
        setPreview(false);
        setFail("Periksa kembali isian yang ditandai.");
        return;
      }
    } else if (!catatan.trim()) {
      setFail("Tuliskan alasan penolakan agar dapat disampaikan ke pengirim.");
      return;
    }
    setBusy(status);
    try {
      if (status === "Ditolak" && berita) await setStatusBerita(berita, "Ditolak", catatan);
      else await simpanBerita(berita, d, status, catatan);
      await onSaved(status);
    } catch (e) {
      setFail(firebaseErrorMessage(e));
    } finally {
      setBusy("");
    }
  }

  async function remove() {
    if (!berita || !confirm(`Hapus tulisan "${berita.judul}" secara permanen?`)) return;
    setBusy("hapus");
    try {
      await hapusBerita(berita);
      await onSaved(berita.status);
    } catch (e) {
      setFail(firebaseErrorMessage(e));
      setBusy("");
    }
  }

  const L = BERITA_LIMIT;
  const isPending = berita?.status === "Menunggu";
  const title = !berita ? "Tulis berita" : isPending ? "Tinjau kiriman" : "Sunting tulisan";
  const err = (k: string) => errors[k] && <p className="mt-1.5 text-xs font-medium text-red-700">{errors[k]}</p>;

  return (
    <Modal open onClose={onClose} title={title} wide>
      <div className="space-y-5">
        {berita && (
          <div className="flex flex-wrap items-start justify-between gap-3 rounded-md border border-ink/10 bg-white p-4 text-sm">
            <div className="space-y-1">
              <p className="flex items-center gap-2">
                <Badge s={berita.status} /> <span className="text-ink/55">dikirim {formatDateTime(berita.createdAt)}</span>
              </p>
              {kontak ? (
                <p className="text-ink/70">
                  Kontak pengirim: <span className="font-semibold text-ink">{kontak.kontak}</span>
                  {kontak.nia && (
                    <>
                      {" "}
                      · NIA <span className="font-mono">{kontak.nia}</span>
                    </>
                  )}
                </p>
              ) : (
                <p className="text-ink/45">Ditulis oleh pengurus.</p>
              )}
            </div>
            <div className="flex gap-2">
              {kontak && waLink(kontak.kontak) && /\d{8,}/.test(kontak.kontak.replace(/\D/g, "")) && (
                <a href={waLink(kontak.kontak)} target="_blank" rel="noreferrer" className="btn-outline min-h-9 px-3 text-xs">
                  WhatsApp
                </a>
              )}
              {berita.status === "Terbit" && (
                <Link href={`/berita/${berita.id}`} target="_blank" className="btn-outline min-h-9 px-3 text-xs">
                  <IconExternal /> Buka
                </Link>
              )}
            </div>
          </div>
        )}

        <div className="flex gap-1 border-b border-ink/10">
          {[
            [false, "Sunting"],
            [true, "Pratinjau"],
          ].map(([v, label]) => (
            <button
              key={String(label)}
              type="button"
              onClick={() => setPreview(v as boolean)}
              className={`-mb-px flex items-center gap-1.5 border-b-2 px-3 py-2 text-sm font-semibold ${
                preview === v ? "border-gold-500 text-navy-800" : "border-transparent text-ink/55 hover:text-ink"
              }`}
            >
              {v ? <IconEye /> : <IconEdit />} {label as string}
            </button>
          ))}
        </div>

        {preview ? (
          <article className="rounded-md bg-white p-5 sm:p-8">
            <p className="text-xs font-semibold tracking-[0.14em] text-gold-700 uppercase">{d.kategori}</p>
            <h1 className="mt-2 font-display text-3xl leading-tight font-semibold text-navy-800">{d.judul || "(Tanpa judul)"}</h1>
            {d.ringkasan && <p className="mt-3 font-serif text-lg text-ink/65">{d.ringkasan}</p>}
            <p className="mt-3 text-sm text-ink/55">Oleh {d.penulis}</p>
            <Sampul b={d} width={1200} className="mt-5 aspect-video w-full rounded-md" />
            {d.coverCaption && <p className="mt-1.5 text-sm text-ink/50 italic">{d.coverCaption}</p>}
            {d.dateline && <p className="mt-6 font-sans text-xs font-bold tracking-[0.18em] text-navy-800 uppercase">{d.dateline}</p>}
            <ArticleBody html={d.konten} className="mt-2" />
          </article>
        ) : (
          <div className="grid gap-5 lg:grid-cols-[1fr_260px]">
            <div className="space-y-4">
              <div>
                <label className="label" htmlFor="e-judul">
                  Judul
                </label>
                <input
                  id="e-judul"
                  className={`input font-display text-lg ${errors.judul ? "border-red-400" : ""}`}
                  maxLength={L.judul}
                  value={d.judul}
                  onChange={(e) => set("judul", e.target.value)}
                />
                {err("judul")}
              </div>
              <div>
                <label className="label" htmlFor="e-ringkasan">
                  Ringkasan
                </label>
                <textarea
                  id="e-ringkasan"
                  className="input text-sm"
                  rows={2}
                  maxLength={L.ringkasan}
                  value={d.ringkasan}
                  onChange={(e) => set("ringkasan", e.target.value)}
                />
                {err("ringkasan")}
              </div>
              <div>
                <span className="label">Isi tulisan</span>
                <RichEditor value={d.konten} onChange={(v) => set("konten", v)} invalid={!!errors.konten} />
                {err("konten")}
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <span className="label">Kategori</span>
                <select className="input text-sm" value={d.kategori} onChange={(e) => set("kategori", e.target.value as BeritaInput["kategori"])}>
                  {BERITA_KATEGORI.map((k) => (
                    <option key={k}>{k}</option>
                  ))}
                </select>
              </div>
              <div>
                <span className="label">Sampul</span>
                <CoverInput value={d.cover} onChange={(v) => set("cover", v)} scope="pengaturan" error={errors.cover} />
              </div>
              <div>
                <label className="label" htmlFor="e-cap">
                  Keterangan foto
                </label>
                <input
                  id="e-cap"
                  className="input text-sm"
                  maxLength={L.coverCaption}
                  value={d.coverCaption}
                  onChange={(e) => set("coverCaption", e.target.value)}
                />
              </div>
              <div>
                <label className="label" htmlFor="e-penulis">
                  Penulis
                </label>
                <input
                  id="e-penulis"
                  className={`input text-sm ${errors.penulis ? "border-red-400" : ""}`}
                  maxLength={L.penulis}
                  value={d.penulis}
                  onChange={(e) => set("penulis", e.target.value)}
                />
                {err("penulis")}
              </div>
              <div>
                <label className="label" htmlFor="e-dl">
                  Lokasi
                </label>
                <input
                  id="e-dl"
                  className="input text-sm uppercase"
                  maxLength={L.dateline}
                  value={d.dateline}
                  onChange={(e) => set("dateline", e.target.value)}
                />
              </div>
              <div>
                <label className="label" htmlFor="e-tag">
                  Tag
                </label>
                <input id="e-tag" className="input text-sm" maxLength={L.tag} value={d.tag} onChange={(e) => set("tag", e.target.value)} />
              </div>
            </div>
          </div>
        )}

        {(rejecting || berita?.status === "Ditolak") && (
          <div>
            <label className="label" htmlFor="e-catatan">
              Catatan redaktur / alasan penolakan
            </label>
            <textarea
              id="e-catatan"
              className="input text-sm"
              rows={2}
              value={catatan}
              onChange={(e) => setCatatan(e.target.value)}
              placeholder="mis. Mohon lengkapi foto kegiatan dan sumber kutipan."
            />
            <p className="mt-1 text-xs text-ink/50">Hanya terlihat oleh pengurus. Sampaikan ke pengirim lewat kontaknya.</p>
          </div>
        )}

        {fail && <p className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-800">{fail}</p>}

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-ink/10 pt-4">
          <div>
            {berita && (
              <button type="button" className="btn-ghost text-red-700 hover:text-red-700" onClick={remove} disabled={!!busy}>
                {busy === "hapus" ? <Spinner /> : <IconTrash />} Hapus
              </button>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            {berita && berita.status !== "Ditolak" && !rejecting && (
              <button type="button" className="btn-outline text-red-700" onClick={() => setRejecting(true)} disabled={!!busy}>
                <IconX /> Tolak
              </button>
            )}
            {rejecting && (
              <button type="button" className="btn-danger" onClick={() => save("Ditolak")} disabled={!!busy}>
                {busy === "Ditolak" ? <Spinner /> : <IconX />} Konfirmasi tolak
              </button>
            )}
            {berita?.status === "Terbit" ? (
              <button type="button" className="btn-outline" onClick={() => save("Draf")} disabled={!!busy}>
                {busy === "Draf" ? <Spinner /> : null} Tarik ke draf
              </button>
            ) : (
              <button type="button" className="btn-outline" onClick={() => save("Draf")} disabled={!!busy}>
                {busy === "Draf" ? <Spinner /> : null} Simpan draf
              </button>
            )}
            <button type="button" className="btn-primary" onClick={() => save("Terbit")} disabled={!!busy}>
              {busy === "Terbit" ? <Spinner /> : <IconCheck />}{" "}
              {berita?.status === "Terbit" ? "Simpan perubahan" : isPending ? "Setujui & terbitkan" : "Terbitkan"}
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
