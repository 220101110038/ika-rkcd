"use client";

import { useEffect, useMemo, useState } from "react";
import { IconPlus, IconTrash, Spinner } from "@/components/icons";
import {
  getDaftarBlanko,
  labelRentang,
  newBlanko,
  saveDaftarBlanko,
  urlsBlanko,
  type BlankoKartu,
  type DaftarBlanko,
  type ElemenKartu,
  type ElemenKey,
} from "@/lib/blanko";
import { deleteFromCloudinary } from "@/lib/cloudinary";
import { firebaseErrorMessage } from "@/lib/data";
import { formatTanggal } from "@/lib/format";
import { clearConfigCache, useSiteSettings } from "@/lib/hooks";
import { qrValue, type IsiKartu } from "@/lib/kta";
import BlankoEditor from "./BlankoEditor";
import ImageInput from "./ImageInput";
import { PageHeader } from "./ui";

const CONTOH_NIA = "20222004001";

function contohIsi(b: BlankoKartu): IsiKartu {
  return {
    nia: CONTOH_NIA,
    nama: "Muhammad Fulan Hakim",
    ttl: "Malang, 17 Agustus 2001",
    alamat: "Jl. Joyo Agung No. 12, Merjosari, Lowokwaru, Kota Malang",
    angkatan: String(b.mulai ?? b.sampai ?? new Date().getFullYear()),
    kategori: "",
    foto: "",
    terbit: formatTanggal(new Date()),
  };
}

const uid = () => `blanko_${Date.now().toString(36)}${Math.floor(Math.random() * 1296).toString(36)}`;

/** Pasangan blanko yang rentang angkatannya saling tumpang tindih. */
function cariTumpangTindih(list: BlankoKartu[]): string[] {
  const out: string[] = [];
  for (let i = 0; i < list.length; i++) {
    for (let j = i + 1; j < list.length; j++) {
      const a = list[i];
      const b = list[j];
      const lo = Math.max(a.mulai ?? -Infinity, b.mulai ?? -Infinity);
      const hi = Math.min(a.sampai ?? Infinity, b.sampai ?? Infinity);
      if (lo <= hi) out.push(`"${a.nama || "Tanpa nama"}" dan "${b.nama || "Tanpa nama"}"`);
    }
  }
  return out;
}

export default function BlankoView() {
  const settings = useSiteSettings();
  const [data, setData] = useState<DaftarBlanko | null>(null);
  const [saved, setSaved] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  // Ambil versi terbaru langsung dari database (bukan cache) sebelum diedit
  useEffect(() => {
    getDaftarBlanko()
      .then((d) => {
        setData(d);
        setSaved(urlsBlanko(d));
      })
      .catch((e) => setMsg({ ok: false, text: firebaseErrorMessage(e) }));
  }, []);

  useEffect(() => {
    if (!dirty) return;
    const h = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [dirty]);

  const overlap = useMemo(() => (data ? cariTumpangTindih(data.daftar) : []), [data]);

  if (!data) {
    return (
      <div className="card flex items-center justify-center gap-2 p-10 text-ink/55">
        {msg ? <span className="text-red-700">{msg.text}</span> : <><Spinner /> Memuat blanko KTA…</>}
      </div>
    );
  }

  const origin = (settings.siteUrl || window.location.origin).replace(/\/+$/, "");

  const change = (next: BlankoKartu[]) => {
    setData({ daftar: next });
    setDirty(true);
    setMsg(null);
  };
  const update = (id: string, patch: Partial<BlankoKartu>) =>
    change(data.daftar.map((b) => (b.id === id ? { ...b, ...patch } : b)));
  // Dipanggil berkali-kali saat menyeret: pakai bentuk fungsi agar tidak memakai state lama
  const updateElemen = (id: string, key: ElemenKey, patch: Partial<ElemenKartu>) => {
    setData((prev) =>
      prev && {
        daftar: prev.daftar.map((b) =>
          b.id === id ? { ...b, elemen: { ...b.elemen, [key]: { ...b.elemen[key], ...patch } } } : b,
        ),
      },
    );
    setDirty(true);
    setMsg(null);
  };

  const add = () => {
    const last = Math.max(0, ...data.daftar.map((b) => b.sampai ?? b.mulai ?? 0));
    const mulai = last ? last + 1 : null;
    const b = newBlanko(uid(), `Blanko ${data.daftar.length + 1}`, mulai);
    // Salin tata letak blanko terakhir agar tidak perlu mengatur ulang dari awal
    const prev = data.daftar.at(-1);
    change([...data.daftar, prev ? { ...b, elemen: structuredClone(prev.elemen), kotaTerbit: prev.kotaTerbit } : b]);
  };

  const remove = (b: BlankoKartu) => {
    if (!confirm(`Hapus "${b.nama || "blanko"}"? KTA angkatan ${labelRentang(b)} akan kembali memakai desain bawaan.`)) return;
    change(data.daftar.filter((x) => x.id !== b.id));
  };

  const saveAll = async () => {
    for (const b of data.daftar) {
      if (!b.nama.trim()) return setMsg({ ok: false, text: "Setiap blanko harus memiliki nama." });
      if (!b.depan || !b.belakang)
        return setMsg({ ok: false, text: `Blanko depan dan belakang untuk "${b.nama}" wajib diunggah.` });
      if (b.mulai !== null && b.sampai !== null && b.mulai > b.sampai)
        return setMsg({ ok: false, text: `Rentang angkatan "${b.nama}" tidak valid (tahun awal melebihi tahun akhir).` });
    }
    setBusy(true);
    setMsg(null);
    try {
      await saveDaftarBlanko(data);
      clearConfigCache();
      // Bersihkan gambar lama yang sudah tidak dipakai
      const now = urlsBlanko(data);
      saved.filter((u) => !now.includes(u)).forEach((u) => void deleteFromCloudinary(u));
      setSaved(now);
      setDirty(false);
      setMsg({ ok: true, text: "Blanko KTA berhasil disimpan." });
    } catch (e) {
      setMsg({ ok: false, text: firebaseErrorMessage(e) });
    } finally {
      setBusy(false);
    }
  };

  const year = (v: string) => {
    const n = parseInt(v, 10);
    return Number.isFinite(n) ? n : null;
  };

  return (
    <div>
      <PageHeader
        title="Blanko KTA"
        description="Unggah blanko sisi depan & belakang, lalu atur posisi foto, data anggota, tanda tangan, stempel, dan QR code di atasnya."
        actions={
          <button type="button" className="btn-primary" onClick={add}>
            <IconPlus /> Tambah Blanko
          </button>
        }
      />

      {overlap.length > 0 && (
        <div role="alert" className="mb-5 rounded-md border border-gold-500/40 bg-gold-200/40 px-4 py-3 text-sm text-gold-700">
          Rentang angkatan saling tumpang tindih: {overlap.join("; ")}. Untuk angkatan yang sama, blanko dengan tahun
          awal terbaru yang dipakai.
        </div>
      )}

      {data.daftar.length === 0 ? (
        <div className="card border-dashed px-6 py-14 text-center">
          <p className="text-[15px] font-semibold text-ink">Belum ada blanko</p>
          <p className="mx-auto mt-1 max-w-md text-sm text-ink/55">
            Semua KTA masih memakai desain bawaan. Tambahkan blanko untuk memakai desain resmi beserta tanda tangan &amp;
            stempel pengurus.
          </p>
          <button type="button" className="btn-primary mt-5" onClick={add}>
            <IconPlus /> Tambah Blanko Pertama
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {data.daftar.map((b) => (
            <section key={b.id} className="card overflow-hidden">
              <header className="flex items-center justify-between gap-3 border-b border-ink/10 px-5 py-3.5">
                <div className="flex min-w-0 items-center gap-3">
                  <h2 className="truncate text-[15px] font-semibold text-ink">{b.nama || "Tanpa nama"}</h2>
                  <span className="shrink-0 rounded-full bg-navy-800/[0.07] px-2 py-0.5 text-[12px] font-medium text-navy-800">
                    Angkatan {labelRentang(b)}
                  </span>
                </div>
                <button type="button" className="btn-ghost min-h-8 px-2.5 py-1 text-[13px] text-red-700" onClick={() => remove(b)}>
                  <IconTrash width={15} height={15} /> Hapus
                </button>
              </header>

              <div className="space-y-7 p-5">
                {/* Identitas & rentang */}
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  <Field label="Nama blanko" id={`${b.id}-nama`}>
                    <input
                      id={`${b.id}-nama`}
                      className="input"
                      value={b.nama}
                      placeholder="mis. Periode 2024–2026"
                      onChange={(e) => update(b.id, { nama: e.target.value })}
                    />
                  </Field>
                  <div className="grid grid-cols-2 gap-2">
                    <Field label="Dari angkatan" id={`${b.id}-mulai`}>
                      <input
                        id={`${b.id}-mulai`}
                        className="input tabular-nums"
                        type="number"
                        inputMode="numeric"
                        placeholder="Semua"
                        value={b.mulai ?? ""}
                        onChange={(e) => update(b.id, { mulai: year(e.target.value) })}
                      />
                    </Field>
                    <Field label="Sampai" id={`${b.id}-sampai`}>
                      <input
                        id={`${b.id}-sampai`}
                        className="input tabular-nums"
                        type="number"
                        inputMode="numeric"
                        placeholder="Sekarang"
                        value={b.sampai ?? ""}
                        onChange={(e) => update(b.id, { sampai: year(e.target.value) })}
                      />
                    </Field>
                  </div>
                  <Field label="Nama ketua" id={`${b.id}-ketua`}>
                    <input
                      id={`${b.id}-ketua`}
                      className="input"
                      value={b.namaKetua}
                      placeholder="Penanda tangan"
                      onChange={(e) => update(b.id, { namaKetua: e.target.value })}
                    />
                  </Field>
                  <div className="grid grid-cols-[minmax(0,3fr)_minmax(0,2fr)] gap-2">
                    <Field label="Nama sekretaris" id={`${b.id}-sekretaris`}>
                      <input
                        id={`${b.id}-sekretaris`}
                        className="input"
                        value={b.namaSekretaris}
                        placeholder="Opsional"
                        onChange={(e) => update(b.id, { namaSekretaris: e.target.value })}
                      />
                    </Field>
                    <Field label="Kota terbit" id={`${b.id}-kota`}>
                      <input
                        id={`${b.id}-kota`}
                        className="input"
                        value={b.kotaTerbit}
                        placeholder="Malang"
                        onChange={(e) => update(b.id, { kotaTerbit: e.target.value })}
                      />
                    </Field>
                  </div>
                </div>

                {/* Unggahan */}
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_150px_150px_130px]">
                  <Field label="Blanko depan *">
                    <ImageInput value={b.depan} onChange={(depan) => update(b.id, { depan })} label="Unggah blanko depan" />
                  </Field>
                  <Field label="Blanko belakang *">
                    <ImageInput
                      value={b.belakang}
                      onChange={(belakang) => update(b.id, { belakang })}
                      label="Unggah blanko belakang"
                    />
                  </Field>
                  <Field label="TTD ketua">
                    <ImageInput
                      value={b.ttdKetua}
                      onChange={(ttdKetua) => update(b.id, { ttdKetua })}
                      maxDim={1200}
                      quality={0.95}
                      aspect="aspect-[3/2]"
                      label="PNG transparan"
                      contain
                    />
                  </Field>
                  <Field label="TTD sekretaris">
                    <ImageInput
                      value={b.ttdSekretaris}
                      onChange={(ttdSekretaris) => update(b.id, { ttdSekretaris })}
                      maxDim={1200}
                      quality={0.95}
                      aspect="aspect-[3/2]"
                      label="PNG transparan"
                      contain
                    />
                  </Field>
                  <Field label="Scan stempel">
                    <ImageInput
                      value={b.stempel}
                      onChange={(stempel) => update(b.id, { stempel })}
                      maxDim={1000}
                      quality={0.95}
                      aspect="aspect-square"
                      label="PNG transparan"
                      contain
                    />
                  </Field>
                </div>
                <p className="-mt-3 text-[12.5px] leading-relaxed text-ink/55">
                  Blanko: rasio KTA 85,6 × 54 mm (landscape), disarankan 2022 × 1276 px; biarkan kolom isian kosong. TTD &amp;
                  stempel sebaiknya PNG berlatar transparan agar menyatu dengan blanko. Tanggal terbit = tanggal anggota
                  diverifikasi.
                </p>

                {/* Editor tata letak */}
                <div>
                  <h3 className="mb-3 text-[14px] font-semibold text-ink">Tata letak isian</h3>
                  <BlankoEditor
                    blanko={b}
                    isi={contohIsi(b)}
                    qr={qrValue(CONTOH_NIA, origin)}
                    onElemen={(key, patch) => updateElemen(b.id, key, patch)}
                  />
                </div>
              </div>
            </section>
          ))}
        </div>
      )}

      <div className="sticky bottom-4 z-20 mt-6">
        <div className="card flex flex-col gap-3 p-3 shadow-xl shadow-ink/10 sm:flex-row sm:items-center sm:justify-between">
          <p
            role="status"
            className={`text-sm font-medium ${msg ? (msg.ok ? "text-navy-700" : "text-red-700") : dirty ? "text-gold-700" : "text-ink/55"}`}
          >
            {msg?.text ?? (dirty ? "Ada perubahan blanko yang belum disimpan." : "Semua perubahan tersimpan.")}
          </p>
          <button type="button" className="btn-primary" onClick={saveAll} disabled={busy || !dirty}>
            {busy && <Spinner />} Simpan Blanko
          </button>
        </div>
      </div>
    </div>
  );
}

function Field({ label, id, children }: { label: string; id?: string; children: React.ReactNode }) {
  return (
    <div>
      {id ? (
        <label htmlFor={id} className="label">
          {label}
        </label>
      ) : (
        <span className="label">{label}</span>
      )}
      {children}
    </div>
  );
}
