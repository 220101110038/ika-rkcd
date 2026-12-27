import { doc, getDoc, setDoc } from "firebase/firestore";
import { db } from "./firebase";

/**
 * Blanko KTA (gambar latar sisi depan & belakang) per rentang angkatan.
 *
 * Desain / tanda tangan bisa berganti tiap periode ketua, sehingga admin dapat
 * mengunggah beberapa blanko (mis. angkatan 2015–2022 dan 2023–sekarang), lalu
 * menggeser posisi tiap isian (foto, data, TTD, stempel, QR code) di atasnya.
 * Disimpan di dokumen `config/blanko` (dibaca publik, diubah admin).
 */

export type Sisi = "depan" | "belakang";

export const ELEMEN_KEYS = [
  "foto",
  "nia",
  "nama",
  "ttl",
  "alamat",
  "angkatan",
  "tanggal",
  "ttdKetua",
  "namaKetua",
  "ttdSekretaris",
  "namaSekretaris",
  "stempel",
  "qr",
] as const;

export type ElemenKey = (typeof ELEMEN_KEYS)[number];
export type ElemenTipe = "teks" | "foto" | "ttd" | "stempel" | "qr";

export const ELEMEN_INFO: Record<ElemenKey, { label: string; tipe: ElemenTipe; ket: string }> = {
  foto: { label: "Pas Foto", tipe: "foto", ket: "Pas foto anggota (3 × 4)" },
  nia: { label: "No. Anggota", tipe: "teks", ket: "Nomor Induk Anggota" },
  nama: { label: "Nama", tipe: "teks", ket: "Nama lengkap anggota" },
  ttl: { label: "Tempat/Tgl Lahir", tipe: "teks", ket: "Tempat lahir, tanggal lahir" },
  alamat: { label: "Alamat", tipe: "teks", ket: "Alamat lengkap" },
  angkatan: { label: "Angkatan", tipe: "teks", ket: "Tahun angkatan" },
  tanggal: { label: "Tanggal Terbit", tipe: "teks", ket: "Kota & tanggal anggota diverifikasi" },
  ttdKetua: { label: "TTD Ketua", tipe: "ttd", ket: "Gambar tanda tangan ketua (PNG transparan)" },
  namaKetua: { label: "Nama Ketua", tipe: "teks", ket: "Nama ketua penanda tangan" },
  ttdSekretaris: { label: "TTD Sekretaris", tipe: "ttd", ket: "Gambar tanda tangan sekretaris (PNG transparan)" },
  namaSekretaris: { label: "Nama Sekretaris", tipe: "teks", ket: "Nama sekretaris penanda tangan" },
  stempel: { label: "Stempel", tipe: "stempel", ket: "Scan stempel (PNG transparan), ukuran bisa diatur" },
  qr: { label: "QR Code", tipe: "qr", ket: "QR menuju halaman Cek KTA anggota" },
};

/** Elemen yang kotaknya selalu persegi secara fisik (1:1); ukurannya diatur dalam milimeter. */
export const ELEMEN_PERSEGI: readonly ElemenKey[] = ["stempel", "qr"];

export type RataTeks = "left" | "center" | "right";
export type FontTeks = "sans" | "condensed";

export type ElemenKartu = {
  sisi: Sisi;
  /** Posisi & ukuran dalam persen lebar / tinggi kartu */
  x: number;
  y: number;
  w: number;
  h: number;
  tampil: boolean;
  /** Ukuran huruf dalam persen lebar kartu (cqw) */
  ukuran: number;
  tebal: boolean;
  kapital: boolean;
  rata: RataTeks;
  warna: string;
  font: FontTeks;
  /** Rotasi dalam derajat (stempel) */
  putar: number;
  /** Ketebalan 0–100 % (stempel / TTD) */
  opasitas: number;
};

export type BlankoKartu = {
  id: string;
  nama: string;
  /** URL gambar blanko sisi depan & belakang, rasio KTA 85,6 × 54 mm */
  depan: string;
  belakang: string;
  /** Angkatan pertama yang memakai blanko ini; null = tanpa batas bawah */
  mulai: number | null;
  /** Angkatan terakhir; null = sampai sekarang */
  sampai: number | null;
  ttdKetua: string;
  ttdSekretaris: string;
  stempel: string;
  namaKetua: string;
  namaSekretaris: string;
  /** Kota yang dicetak sebelum tanggal terbit, mis. "Malang" */
  kotaTerbit: string;
  elemen: Record<ElemenKey, ElemenKartu>;
};

export type DaftarBlanko = { daftar: BlankoKartu[] };

export const DEFAULT_BLANKO: DaftarBlanko = { daftar: [] };

export const KARTU_MM = { w: 85.6, h: 53.98 } as const;
/** Rasio kartu (lebar / tinggi): kotak persegi fisik → tinggi% = lebar% × RASIO_KARTU. */
export const RASIO_KARTU = KARTU_MM.w / KARTU_MM.h;

export const mmKePersen = (mm: number) => (mm / KARTU_MM.w) * 100;
export const persenKeMm = (w: number) => (w / 100) * KARTU_MM.w;

const el = (sisi: Sisi, x: number, y: number, w: number, h = 6.4, extra: Partial<ElemenKartu> = {}): ElemenKartu => ({
  sisi,
  x,
  y,
  w,
  h,
  tampil: true,
  ukuran: 2.3,
  tebal: false,
  kapital: false,
  rata: "left",
  warna: "#0f1c3f",
  font: "sans",
  putar: 0,
  opasitas: 100,
  ...extra,
});

const persegi = (sisi: Sisi, x: number, y: number, mm: number, extra: Partial<ElemenKartu> = {}) =>
  el(sisi, x, y, mmKePersen(mm), mmKePersen(mm) * RASIO_KARTU, { rata: "center", ...extra });

/**
 * Tata letak awal, diukur dari blanko resmi KTA IKA-PMII Rayon "KAWAH" Chondrodimuko:
 * - depan: isian sejajar setelah titik dua tiap label; pas foto di ruang kosong kiri.
 * - belakang: TTD + nama di atas tulisan "Ketua" / "Sekretaris"; QR di dalam bingkai biru kanan bawah.
 * Admin tinggal menggeser bila desain blankonya berbeda.
 */
export function defaultElemen(): Record<ElemenKey, ElemenKartu> {
  return {
    foto: el("depan", 5.5, 45, 20.5, 43, { rata: "center" }),
    nia: el("depan", 49.3, 48.1, 47, 6.4, { tebal: true, ukuran: 2.4 }),
    nama: el("depan", 49.3, 55.8, 47, 6.4, { tebal: true, kapital: true, ukuran: 2.4 }),
    ttl: el("depan", 49.3, 63.5, 47, 6.4, { ukuran: 2.4 }),
    alamat: el("depan", 49.3, 70.6, 47, 7.6, { ukuran: 2.4 }),
    angkatan: el("depan", 49.3, 78.9, 47, 6.4, { ukuran: 2.4 }),
    tanggal: el("depan", 49.3, 87.5, 47, 5.2, { ukuran: 1.8, rata: "right" }),
    ttdKetua: el("belakang", 16.2, 47.5, 24, 12, { rata: "center" }),
    namaKetua: el("belakang", 10.7, 59.3, 35, 5.2, { tebal: true, rata: "center", ukuran: 2.1 }),
    ttdSekretaris: el("belakang", 59.7, 47.5, 24, 12, { rata: "center" }),
    namaSekretaris: el("belakang", 54.2, 59.3, 35, 5.2, { tebal: true, rata: "center", ukuran: 2.1 }),
    stempel: persegi("belakang", 12, 46.5, 14, { putar: -8, opasitas: 90 }),
    qr: persegi("belakang", 82.3, 71.8, 11.1),
  };
}

export function newBlanko(id: string, nama: string, mulai: number | null): BlankoKartu {
  return {
    id,
    nama,
    depan: "",
    belakang: "",
    mulai,
    sampai: null,
    ttdKetua: "",
    ttdSekretaris: "",
    stempel: "",
    namaKetua: "",
    namaSekretaris: "",
    kotaTerbit: "Malang",
    elemen: defaultElemen(),
  };
}

/* ------------------------------------------------------------ simpan/baca --- */

const str = (v: unknown) => (typeof v === "string" ? v : "");

function toYear(v: unknown): number | null {
  const n = typeof v === "number" ? v : typeof v === "string" ? parseInt(v, 10) : NaN;
  return Number.isFinite(n) && n >= 1900 && n <= 2999 ? Math.trunc(n) : null;
}

const clamp = (v: unknown, min: number, max: number, fb: number) =>
  typeof v === "number" && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : fb;

function sanitizeElemen(raw: unknown): Record<ElemenKey, ElemenKartu> {
  const base = defaultElemen();
  const src = raw && typeof raw === "object" ? (raw as Record<string, Record<string, unknown>>) : {};
  for (const k of ELEMEN_KEYS) {
    const e = src[k];
    if (!e || typeof e !== "object") continue;
    const d = base[k];
    base[k] = {
      sisi: e.sisi === "depan" || e.sisi === "belakang" ? e.sisi : d.sisi,
      x: clamp(e.x, 0, 100, d.x),
      y: clamp(e.y, 0, 100, d.y),
      w: clamp(e.w, 1, 100, d.w),
      h: clamp(e.h, 1, 100, d.h),
      tampil: e.tampil !== false,
      ukuran: clamp(e.ukuran, 0.5, 12, d.ukuran),
      tebal: e.tebal === true,
      kapital: e.kapital === true,
      rata: e.rata === "center" || e.rata === "right" ? e.rata : e.rata === "left" ? "left" : d.rata,
      warna: typeof e.warna === "string" && /^#[0-9a-f]{6}$/i.test(e.warna) ? e.warna : d.warna,
      font: e.font === "condensed" ? "condensed" : "sans",
      putar: clamp(e.putar, -180, 180, d.putar),
      opasitas: clamp(e.opasitas, 10, 100, d.opasitas),
    };
  }
  return base;
}

function sanitize(raw: unknown): DaftarBlanko {
  if (!raw || typeof raw !== "object") return DEFAULT_BLANKO;
  const list = (raw as Record<string, unknown>).daftar;
  if (!Array.isArray(list)) return DEFAULT_BLANKO;
  return {
    daftar: list
      .filter((b): b is Record<string, unknown> => !!b && typeof b === "object")
      .map((b, i) => ({
        id: str(b.id) || `blanko_${i}`,
        nama: str(b.nama),
        depan: str(b.depan),
        belakang: str(b.belakang),
        mulai: toYear(b.mulai),
        sampai: toYear(b.sampai),
        ttdKetua: str(b.ttdKetua),
        ttdSekretaris: str(b.ttdSekretaris),
        stempel: str(b.stempel),
        namaKetua: str(b.namaKetua),
        namaSekretaris: str(b.namaSekretaris),
        kotaTerbit: str(b.kotaTerbit),
        elemen: sanitizeElemen(b.elemen),
      })),
  };
}

export async function getDaftarBlanko(): Promise<DaftarBlanko> {
  const snap = await getDoc(doc(db(), "config", "blanko"));
  return snap.exists() ? sanitize(snap.data()) : DEFAULT_BLANKO;
}

export async function saveDaftarBlanko(data: DaftarBlanko): Promise<void> {
  const r = (n: number) => Math.round(n * 100) / 100;
  await setDoc(doc(db(), "config", "blanko"), {
    daftar: data.daftar.map((b) => ({
      ...b,
      nama: b.nama.trim(),
      namaKetua: b.namaKetua.trim(),
      namaSekretaris: b.namaSekretaris.trim(),
      kotaTerbit: b.kotaTerbit.trim(),
      elemen: Object.fromEntries(
        ELEMEN_KEYS.map((k) => {
          const e = b.elemen[k];
          return [k, { ...e, x: r(e.x), y: r(e.y), w: r(e.w), h: r(e.h), ukuran: r(e.ukuran) }];
        }),
      ),
    })),
  });
}

/** Semua URL gambar yang dipakai (untuk membersihkan gambar lama di Cloudinary). */
export const urlsBlanko = (d: DaftarBlanko) =>
  d.daftar.flatMap((b) => [b.depan, b.belakang, b.ttdKetua, b.ttdSekretaris, b.stempel]).filter(Boolean);

/* --------------------------------------------------------------- pemilihan --- */

/** Tahun angkatan dari isian bebas, mis. "2021", "Angkatan 2021", "2021/2022" → 2021. */
export function tahunAngkatan(angkatan: string): number | null {
  const m = angkatan.match(/(19|20)\d{2}/);
  return m ? parseInt(m[0], 10) : null;
}

/** Blanko yang berlaku untuk angkatan tertentu (tahun awal terbaru menang bila tumpang tindih). */
export function pilihBlanko(daftar: BlankoKartu[], angkatan: string): BlankoKartu | null {
  const lengkap = daftar.filter((b) => b.depan && b.belakang);
  const tahun = tahunAngkatan(angkatan);
  const cocok = lengkap.filter((b) =>
    tahun === null
      ? b.mulai === null && b.sampai === null
      : (b.mulai === null || tahun >= b.mulai) && (b.sampai === null || tahun <= b.sampai),
  );
  if (!cocok.length) return null;
  return cocok.sort((a, b) => (b.mulai ?? -Infinity) - (a.mulai ?? -Infinity))[0];
}

export function labelRentang(b: Pick<BlankoKartu, "mulai" | "sampai">): string {
  if (b.mulai === null && b.sampai === null) return "Semua angkatan";
  if (b.mulai === null) return `s.d. ${b.sampai}`;
  if (b.sampai === null) return `${b.mulai} – sekarang`;
  return b.mulai === b.sampai ? `${b.mulai}` : `${b.mulai} – ${b.sampai}`;
}
