"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import FieldInput from "@/components/form/FieldInput";
import { IconArrowRight, IconCard, IconCheck, Spinner } from "@/components/icons";
import KtaViewer from "@/components/kta/KtaViewer";
import { firebaseErrorMessage, registerAnggota } from "@/lib/data";
import { isFirebaseConfigured } from "@/lib/firebase";
import { useFormFields, useNiaConfig, useSiteSettings } from "@/lib/hooks";
import type { FieldValues, FormField, PublicAnggota } from "@/lib/types";
import { validateValues } from "@/lib/validate";

const SECTIONS = [
  { key: "diri", title: "Data Diri", hint: "Identitas sesuai KTP" },
  { key: "kontak", title: "Studi & Kontak", hint: "Program studi dan cara menghubungi Anda" },
  { key: "alamat", title: "Domisili", hint: "Tempat tinggal saat ini" },
  { key: "lain", title: "Data Tambahan", hint: "Isian lain dari pengurus" },
] as const;

const SECTION_OF: Record<string, (typeof SECTIONS)[number]["key"]> = {
  nama: "diri",
  angkatan: "diri",
  tempatLahir: "diri",
  tanggalLahir: "diri",
  jenisKelamin: "diri",
  foto: "diri",
  prodi: "kontak",
  noWa: "kontak",
  email: "kontak",
  pekerjaan: "kontak",
  domisili: "alamat",
  alamat: "alamat",
};

export default function DaftarView() {
  const settings = useSiteSettings();
  const fields = useFormFields();
  const nia = useNiaConfig();
  const [values, setValues] = useState<FieldValues>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<PublicAnggota | null>(null);
  const topRef = useRef<HTMLDivElement>(null);

  if (!isFirebaseConfigured) {
    return (
      <Notice title="Database belum terhubung" text="Isi konfigurasi Firebase pada .env.local untuk mengaktifkan pendataan." />
    );
  }
  if (!fields || !nia) {
    return (
      <div className="card flex items-center justify-center gap-3 p-10 text-ink/60">
        <Spinner /> Memuat formulir…
      </div>
    );
  }
  if (!settings.formOpen) return <Notice title="Pendataan ditutup" text={settings.pesanFormTutup} />;

  if (done) {
    return (
      <div ref={topRef} className="animate-rise space-y-10">
        <div className="border-l-4 border-gold-400 bg-white px-6 py-7 sm:px-8">
          <p className="flex items-center gap-2 font-semibold text-emerald-700">
            <IconCheck strokeWidth={2.4} /> Pendataan berhasil dikirim
          </p>
          <p className="mt-2 max-w-xl font-serif text-ink/70">{settings.pesanSukses}</p>
          <p className="mt-6 text-sm text-ink/60">Nomor Induk Anggota Anda</p>
          <p className="mt-1 font-display text-4xl font-semibold text-navy-800 sm:text-5xl">{done.nia}</p>
        </div>
        <KtaViewer data={done} />
        <div className="flex flex-wrap justify-center gap-3">
          <Link href={`/cek-data?nia=${encodeURIComponent(done.nia)}`} className="btn-primary">
            <IconCard /> Buka halaman Cek KTA
          </Link>
          <button
            type="button"
            className="btn-outline"
            onClick={() => {
              setDone(null);
              setValues({});
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
          >
            Daftarkan anggota lain
          </button>
        </div>
      </div>
    );
  }

  const set = (id: string, v: string) => {
    setValues((s) => ({ ...s, [id]: v }));
    if (errors[id])
      setErrors((e) => {
        const next = { ...e };
        delete next[id];
        return next;
      });
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const errs = validateValues(fields, values, nia.format);
    setErrors(errs);
    const first = Object.keys(errs)[0];
    if (first) {
      document.getElementById(`f-${first}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    setBusy(true);
    try {
      const clean: FieldValues = {};
      for (const f of fields) if (values[f.id]?.trim()) clean[f.id] = values[f.id].trim();
      const { nia: niaBaru } = await registerAnggota(fields, clean);
      const pub: FieldValues = {};
      for (const f of fields) if (clean[f.id] && f.id !== "nama") pub[f.id] = clean[f.id];
      setDone({ nia: niaBaru, nama: clean.nama, status: "Menunggu Verifikasi", data: pub, diverifikasi: null, updatedAt: null });
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setError(firebaseErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const isReq = (f: FormField) => f.required || (f.id === "jenisKelamin" && nia.format.includes("{JK}"));
  const wajib = fields.filter(isReq);
  const terisi = wajib.filter((f) => values[f.id]?.trim()).length;
  const persen = wajib.length ? Math.round((terisi / wajib.length) * 100) : 100;

  // Kelompokkan kolom menjadi beberapa bagian; kolom tambahan dari admin masuk "Data Tambahan"
  const groups = SECTIONS.map((sec) => ({
    ...sec,
    items: fields.filter((f) => (SECTION_OF[f.id] ?? "lain") === sec.key),
  })).filter((g) => g.items.length > 0);

  return (
    <form onSubmit={onSubmit} noValidate className="relative">
      {/* Kemajuan pengisian: menempel di bawah header saat menggulir */}
      <div className="sticky top-[calc(3.5rem+env(safe-area-inset-top))] z-30 -mx-4 mb-4 border-b border-ink/10 bg-paper/95 px-4 py-2.5 backdrop-blur-sm sm:top-16 sm:mx-0 sm:mb-6 sm:rounded-b-lg sm:px-0">
        <div className="flex items-center justify-between text-xs font-semibold">
          <span className="text-ink/60">
            Kolom wajib terisi <span className="tabular-nums text-navy-800">{terisi}/{wajib.length}</span>
          </span>
          <span className={`tabular-nums ${persen === 100 ? "text-emerald-700" : "text-navy-800"}`}>
            {persen === 100 ? "Siap dikirim ✓" : `${persen}%`}
          </span>
        </div>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-ink/10">
          <div
            className={`h-full rounded-full transition-[width] duration-500 ease-out ${persen === 100 ? "bg-emerald-600" : "bg-navy-800"}`}
            style={{ width: `${persen}%` }}
          />
        </div>
      </div>

      <div className="space-y-4 sm:space-y-6">
        {groups.map((g, gi) => (
          <fieldset key={g.key} className="card min-w-0 overflow-hidden rounded-xl sm:rounded-md">
            <legend className="sr-only">{g.title}</legend>
            <div className="flex items-center gap-3 border-b border-ink/8 bg-paper-2/40 px-4 py-3.5 sm:px-8 sm:py-4">
              <span className="font-display text-2xl leading-none font-semibold text-gold-500 tabular-nums">
                {String(gi + 1).padStart(2, "0")}
              </span>
              <span>
                <span className="block font-display text-[17px] leading-tight font-semibold text-navy-800">{g.title}</span>
                <span className="block text-xs text-ink/55">{g.hint}</span>
              </span>
            </div>
            <div className="space-y-5 p-4 sm:space-y-6 sm:p-8">
              {g.items.map((f) => (
                <FieldInput
                  key={f.id}
                  field={f}
                  value={values[f.id] ?? ""}
                  onChange={(v) => set(f.id, v)}
                  error={errors[f.id]}
                  required={isReq(f)}
                />
              ))}
            </div>
          </fieldset>
        ))}

        {error && (
          <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800">
            {error}
          </p>
        )}
        <div className="pt-1">
          <button type="submit" className="btn-primary min-h-13 w-full rounded-xl py-3.5 text-base shadow-[0_12px_24px_-14px_rgb(13_27_92/0.8)] sm:rounded-md" disabled={busy}>
            {busy ? <Spinner /> : null} {busy ? "Membuat NIA…" : "Kirim & buat NIA"}
            {!busy && <IconArrowRight />}
          </button>
          <p className="mt-3 text-center text-xs text-ink/50">Data Anda hanya digunakan untuk keperluan database IKA-PMII Rayon KAWAH.</p>
        </div>
      </div>
    </form>
  );
}

function Notice({ title, text }: { title: string; text: string }) {
  return (
    <div className="border-l-4 border-gold-400 bg-white px-6 py-8">
      <h2 className="font-display text-2xl font-medium text-navy-800">{title}</h2>
      <p className="mt-2 max-w-md font-serif text-ink/70">{text}</p>
    </div>
  );
}
