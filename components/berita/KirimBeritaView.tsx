"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { IconCheck, IconEdit, Spinner } from "@/components/icons";
import {
  BERITA_KATEGORI,
  BERITA_LIMIT,
  EMPTY_BERITA,
  kirimBerita,
  validateBerita,
  type BeritaInput,
} from "@/lib/berita";
import { firebaseErrorMessage } from "@/lib/data";
import { isFirebaseConfigured } from "@/lib/firebase";
import { useSiteSettings } from "@/lib/hooks";
import CoverInput from "./CoverInput";
import RichEditor from "./RichEditor";

const DRAFT_KEY = "ika-kirim-berita";

type Draft = BeritaInput & { kontak: string; nia: string };

const EMPTY: Draft = { ...EMPTY_BERITA, kontak: "", nia: "" };

function Field({
  id,
  label,
  required,
  help,
  error,
  children,
}: {
  id?: string;
  label: string;
  required?: boolean;
  help?: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label htmlFor={id} className="label">
        {label}
        {required && <span className="ml-0.5 text-red-700">*</span>}
      </label>
      {children}
      {help && !error && <p className="mt-1.5 text-xs text-ink/55">{help}</p>}
      {error && (
        <p role="alert" className="mt-1.5 text-xs font-medium text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}

export default function KirimBeritaView() {
  const settings = useSiteSettings();
  const [d, setD] = useState<Draft>(EMPTY);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [fail, setFail] = useState("");
  const [done, setDone] = useState(false);
  const [restored, setRestored] = useState(false);
  const honeypot = useRef<HTMLInputElement>(null);

  // Pulihkan draf yang tersimpan di peramban ini
  useEffect(() => {
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (raw) {
        // eslint-disable-next-line react-hooks/set-state-in-effect -- memulihkan draf lokal sekali saat dibuka
        setD({ ...EMPTY, ...(JSON.parse(raw) as Partial<Draft>) });
        setRestored(true);
      }
    } catch {
      // abaikan draf rusak
    }
  }, []);

  useEffect(() => {
    if (done) return;
    const t = setTimeout(() => {
      try {
        if (d.judul || d.konten) localStorage.setItem(DRAFT_KEY, JSON.stringify(d));
      } catch {
        // penyimpanan penuh (mis. sampul data URL) — draf tidak disimpan
      }
    }, 600);
    return () => clearTimeout(t);
  }, [d, done]);

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => {
    setD((p) => ({ ...p, [k]: v }));
    if (errors[k as string]) setErrors((e) => ({ ...e, [k]: "" }));
  };

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setFail("");
    if (honeypot.current?.value) return; // bot
    const errs = validateBerita(d, d.kontak);
    setErrors(errs);
    if (Object.keys(errs).length) {
      document.getElementById(`b-${Object.keys(errs)[0]}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    if (!isFirebaseConfigured) {
      setFail("Database belum dikonfigurasi.");
      return;
    }
    setBusy(true);
    try {
      await kirimBerita(d, { kontak: d.kontak, nia: d.nia });
      localStorage.removeItem(DRAFT_KEY);
      setDone(true);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      const code = (err as { code?: string })?.code;
      setFail(
        code === "permission-denied"
          ? "Pengiriman ditolak. Pengiriman tulisan mungkin sedang ditutup, atau ada isian yang melebihi batas."
          : firebaseErrorMessage(err),
      );
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <div className="card mx-auto max-w-xl p-8 text-center">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-navy-800 text-gold-400">
          <IconCheck className="h-6 w-6" />
        </span>
        <h2 className="mt-5 font-display text-2xl font-semibold text-navy-800">Tulisan terkirim</h2>
        <p className="mt-3 font-serif text-ink/70">
          Terima kasih! Tulisan Anda masuk ke meja redaksi dan akan tampil di halaman Berita setelah disetujui redaktur. Bila
          perlu perbaikan, redaktur akan menghubungi kontak yang Anda cantumkan.
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-2">
          <Link href="/berita" className="btn-primary">
            Ke halaman Berita
          </Link>
          <button
            type="button"
            className="btn-outline"
            onClick={() => {
              setD(EMPTY);
              setDone(false);
            }}
          >
            Kirim tulisan lain
          </button>
        </div>
      </div>
    );
  }

  if (!settings.beritaOpen) {
    return (
      <div className="card mx-auto max-w-xl p-8 text-center">
        <h2 className="font-display text-2xl font-semibold text-navy-800">Pengiriman tulisan sedang ditutup</h2>
        <p className="mt-3 font-serif text-ink/70">Silakan hubungi pengurus untuk informasi lebih lanjut.</p>
        <Link href="/berita" className="btn-primary mt-6">
          Baca berita
        </Link>
      </div>
    );
  }

  const L = BERITA_LIMIT;

  return (
    <form onSubmit={submit} noValidate className="grid gap-8 lg:grid-cols-[1fr_300px]">
      <div className="space-y-6">
        {restored && (
          <p className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-gold-500/40 bg-gold-200/40 px-4 py-3 text-sm text-gold-700">
            Draf terakhir Anda dipulihkan dari peramban ini.
            <button
              type="button"
              className="font-semibold underline"
              onClick={() => {
                localStorage.removeItem(DRAFT_KEY);
                setD(EMPTY);
                setRestored(false);
              }}
            >
              Mulai dari awal
            </button>
          </p>
        )}

        <section className="card space-y-5 p-5 sm:p-7">
          <h2 className="font-display text-lg font-medium text-navy-800">Tulisan</h2>

          <Field label="Kategori" required>
            <div role="radiogroup" className="flex flex-wrap gap-2">
              {BERITA_KATEGORI.map((k) => (
                <button
                  key={k}
                  type="button"
                  role="radio"
                  aria-checked={d.kategori === k}
                  onClick={() => set("kategori", k)}
                  className={`rounded-md border px-4 py-2.5 text-sm font-semibold transition ${
                    d.kategori === k ? "border-navy-800 bg-navy-800 text-white" : "border-ink/20 bg-white text-ink/75 hover:border-ink/45"
                  }`}
                >
                  {k}
                </button>
              ))}
            </div>
          </Field>

          <Field id="b-judul" label="Judul" required error={errors.judul}>
            <input
              id="b-judul"
              className={`input font-display text-lg ${errors.judul ? "border-red-400" : ""}`}
              value={d.judul}
              maxLength={L.judul}
              onChange={(e) => set("judul", e.target.value)}
              placeholder="mis. Halal Bihalal Alumni KAWAH 2026 Pertemukan Lintas Angkatan"
            />
          </Field>

          <Field
            id="b-ringkasan"
            label="Ringkasan"
            help="Satu-dua kalimat inti tulisan. Boleh dikosongkan."
            error={errors.ringkasan}
          >
            <textarea
              id="b-ringkasan"
              className="input"
              rows={2}
              maxLength={L.ringkasan}
              value={d.ringkasan}
              onChange={(e) => set("ringkasan", e.target.value)}
            />
          </Field>

          <div id="b-konten">
            <Field label="Isi tulisan" required error={errors.konten}>
              <RichEditor
                value={d.konten}
                onChange={(v) => set("konten", v)}
                invalid={!!errors.konten}
                placeholder="Tuliskan kabar Anda di sini…"
              />
            </Field>
          </div>
        </section>

        <section className="card grid gap-5 p-5 sm:grid-cols-2 sm:p-7">
          <h2 className="font-display text-lg font-medium text-navy-800 sm:col-span-2">Penulis</h2>
          <Field id="b-penulis" label="Nama penulis" required error={errors.penulis} help="Ditampilkan bersama tulisan.">
            <input
              id="b-penulis"
              className={`input ${errors.penulis ? "border-red-400" : ""}`}
              autoComplete="name"
              maxLength={L.penulis}
              value={d.penulis}
              onChange={(e) => set("penulis", e.target.value)}
            />
          </Field>
          <Field
            id="b-kontak"
            label="No. WhatsApp / email"
            required
            error={errors.kontak}
            help="Hanya untuk redaktur, tidak ditampilkan."
          >
            <input
              id="b-kontak"
              className={`input ${errors.kontak ? "border-red-400" : ""}`}
              maxLength={L.kontak}
              value={d.kontak}
              onChange={(e) => set("kontak", e.target.value)}
            />
          </Field>
          <Field id="b-nia" label="NIA (bila anggota)" help="Opsional, membantu redaktur mengenali penulis.">
            <input
              id="b-nia"
              className="input font-mono tracking-wider uppercase"
              maxLength={40}
              value={d.nia}
              onChange={(e) => set("nia", e.target.value)}
            />
          </Field>
          <Field id="b-dateline" label="Lokasi peliputan" error={errors.dateline} help="mis. MALANG">
            <input
              id="b-dateline"
              className="input uppercase"
              maxLength={L.dateline}
              value={d.dateline}
              onChange={(e) => set("dateline", e.target.value)}
            />
          </Field>
        </section>
      </div>

      <aside className="space-y-6 lg:sticky lg:top-6 lg:self-start">
        <section className="card space-y-4 p-5">
          <h2 className="font-display text-lg font-medium text-navy-800">Sampul</h2>
          <div id="b-cover">
            <CoverInput value={d.cover} onChange={(v) => set("cover", v)} error={errors.cover} />
          </div>
          <Field id="b-coverCaption" label="Keterangan foto" error={errors.coverCaption}>
            <input
              id="b-coverCaption"
              className="input text-sm"
              maxLength={L.coverCaption}
              value={d.coverCaption}
              onChange={(e) => set("coverCaption", e.target.value)}
              placeholder="Foto: …"
            />
          </Field>
          <Field id="b-tag" label="Tag" help="Pisahkan dengan koma." error={errors.tag}>
            <input
              id="b-tag"
              className="input text-sm"
              maxLength={L.tag}
              value={d.tag}
              onChange={(e) => set("tag", e.target.value)}
              placeholder="alumni, kaderisasi"
            />
          </Field>
        </section>

        {/* Perangkap bot: tak terlihat oleh manusia */}
        <input ref={honeypot} type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />

        <div className="space-y-3">
          {fail && (
            <p role="alert" className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-800">
              {fail}
            </p>
          )}
          <button type="submit" className="btn-primary w-full" disabled={busy}>
            {busy ? <Spinner /> : <IconEdit />} {busy ? "Mengirim…" : "Kirim ke redaktur"}
          </button>
          <p className="text-xs leading-relaxed text-ink/55">
            Tulisan ditinjau redaktur sebelum terbit dan dapat disunting seperlunya. Dengan mengirim, Anda menyatakan tulisan ini
            karya sendiri dan foto boleh dipublikasikan.
          </p>
        </div>
      </aside>
    </form>
  );
}
