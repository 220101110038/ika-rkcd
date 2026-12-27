"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { IconCheck, IconFlip, Spinner } from "@/components/icons";
import KartuAnggota from "@/components/kta/KartuAnggota";
import { firebaseErrorMessage, getSiteSettings, saveSiteSettings } from "@/lib/data";
import { clearConfigCache } from "@/lib/hooks";
import type { PublicAnggota, SiteSettings } from "@/lib/types";
import { PageHeader, Toggle } from "./ui";

const CONTOH: PublicAnggota = {
  nia: "20192001007",
  nama: "Ahmad Fauzi Rahman",
  status: "Terverifikasi",
  data: {
    angkatan: "2019",
    kategori: "Alumni",
    tempatLahir: "Malang",
    tanggalLahir: "2001-08-17",
    alamat: "Jl. Joyo Agung No. 12, Merjosari, Lowokwaru, Kota Malang",
  },
  diverifikasi: new Date(2026, 0, 1),
  updatedAt: null,
};

export default function PengaturanView() {
  const [s, setS] = useState<SiteSettings | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [flip, setFlip] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  // Ambil versi terbaru langsung dari database (bukan cache) sebelum diedit
  useEffect(() => {
    getSiteSettings()
      .then(setS)
      .catch((e) => setLoadError(firebaseErrorMessage(e)));
  }, []);

  if (loadError) return <p className="card p-5 text-sm text-red-700">{loadError}</p>;
  if (!s) {
    return (
      <div className="flex items-center gap-3 py-16 text-navy-700">
        <Spinner /> Memuat pengaturan…
      </div>
    );
  }

  const set = <K extends keyof SiteSettings>(k: K, v: SiteSettings[K]) => setS({ ...s, [k]: v });
  const text = (k: keyof SiteSettings, label: string, opts: { area?: boolean; placeholder?: string; mono?: boolean } = {}) => (
    <div>
      <label className="label" htmlFor={`s-${k}`}>
        {label}
      </label>
      {opts.area ? (
        <textarea
          id={`s-${k}`}
          rows={3}
          className="input"
          value={String(s[k] ?? "")}
          placeholder={opts.placeholder}
          onChange={(e) => set(k, e.target.value as never)}
        />
      ) : (
        <input
          id={`s-${k}`}
          className={`input ${opts.mono ? "font-mono" : ""}`}
          value={String(s[k] ?? "")}
          placeholder={opts.placeholder}
          onChange={(e) => set(k, e.target.value as never)}
        />
      )}
    </div>
  );

  const save = async () => {
    setBusy(true);
    setMsg(null);
    try {
      await saveSiteSettings({ ...s, siteUrl: s.siteUrl.trim().replace(/\/+$/, "") });
      clearConfigCache();
      setMsg({ ok: true, text: "Pengaturan disimpan." });
    } catch (e) {
      setMsg({ ok: false, text: firebaseErrorMessage(e) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader
        title="Pengaturan"
        description="Teks situs, kontak, status formulir, dan isi Kartu Tanda Anggota."
        actions={
          <button type="button" className="btn-primary" onClick={save} disabled={busy}>
            {busy ? <Spinner /> : <IconCheck />} Simpan
          </button>
        }
      />
      {msg && (
        <p
          className={`mb-4 rounded-md px-4 py-3 text-sm ${msg.ok ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"}`}
        >
          {msg.text}
        </p>
      )}

      <div className="grid gap-6 xl:grid-cols-[1fr_1fr]">
        <div className="space-y-6">
          <Section title="Pendataan">
            <Toggle
              checked={s.formOpen}
              onChange={(v) => set("formOpen", v)}
              label="Formulir pendataan dibuka"
              description="Bila ditutup, pengunjung tidak dapat mendaftar (admin tetap bisa menambah)."
            />
            {!s.formOpen && text("pesanFormTutup", "Pesan saat ditutup", { area: true })}
            {text("pesanSukses", "Pesan setelah berhasil mendaftar", { area: true })}
          </Section>

          <Section title="Berita">
            <Toggle
              checked={s.beritaOpen}
              onChange={(v) => set("beritaOpen", v)}
              label="Pengunjung boleh mengirim tulisan"
              description="Tulisan kiriman masuk ke antrean redaktur dan baru tampil setelah disetujui."
            />
          </Section>

          <Section title="Beranda">
            {text("tagline", "Tagline")}
            {text("deskripsi", "Deskripsi", { area: true })}
          </Section>

          <Section title="Kontak">
            <div className="grid gap-4 sm:grid-cols-2">
              {text("kontakNama", "Nama narahubung")}
              {text("kontakWa", "Nomor WhatsApp", { placeholder: "08xxxxxxxxxx" })}
            </div>
            {text("instagram", "Instagram", { placeholder: "@ika.rkcd" })}
            {text("alamat", "Alamat sekretariat", { area: true })}
            {text("siteUrl", "Alamat situs (untuk QR code KTA)", { placeholder: "https://ika-rkcd.vercel.app", mono: true })}
          </Section>
        </div>

        <div className="space-y-6">
          <Section title="Kartu Tanda Anggota">
            <p className="text-[11px] tracking-[0.14em] text-ink/45 uppercase">Sisi depan</p>
            {text("ktaJudul", "Judul kartu")}
            {text("ktaAlamat", "Alamat pada kepala kartu")}
            <p className="pt-2 text-[11px] tracking-[0.14em] text-ink/45 uppercase">Sisi belakang</p>
            {text("ktaTujuanJudul", "Judul paragraf")}
            {text("ktaTujuan", "Isi paragraf", { area: true })}
            <div className="grid gap-4 sm:grid-cols-2">
              {text("ktaKetua", "Nama Ketua")}
              {text("ktaJabatanKetua", "Jabatan")}
              {text("ktaSekretaris", "Nama Sekretaris")}
              {text("ktaJabatanSekretaris", "Jabatan")}
            </div>
            {text("ktaKetentuan", "Ketentuan (satu per baris)", { area: true })}
          </Section>

          <div className="xl:sticky xl:top-6">
            <div className="mb-3 flex items-center justify-between">
              <p className="label mb-0">Pratinjau KTA</p>
              <button type="button" className="btn-ghost min-h-8 px-3 py-1 text-xs" onClick={() => setFlip((f) => !f)}>
                <IconFlip /> Balik
              </button>
            </div>
            <KartuAnggota data={CONTOH} settings={s} origin={s.siteUrl || "https://contoh.id"} flipped={flip} />
            <p className="mt-3 text-xs leading-relaxed text-ink/55">
              Ini desain bawaan. Untuk memakai desain resmi beserta TTD &amp; stempel, unggah blanko di menu{" "}
              <Link href="/admin/blanko" className="font-semibold text-navy-700 underline underline-offset-2">
                Blanko KTA
              </Link>
              .
            </p>
          </div>
        </div>
      </div>
    </>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="card space-y-4 p-5">
      <h2 className="font-sans text-[11px] font-bold tracking-[0.2em] text-navy-700 uppercase">{title}</h2>
      {children}
    </section>
  );
}
