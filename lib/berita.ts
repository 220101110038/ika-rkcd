import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from "firebase/firestore";
import { deleteFromCloudinary } from "./cloudinary";
import { db } from "./firebase";

/* ------------------------------------------------------------------ Tipe --- */

export const BERITA_KATEGORI = ["Berita", "Kegiatan", "Opini"] as const;
export type BeritaKategori = (typeof BERITA_KATEGORI)[number];

/** Menunggu = kiriman publik yang belum ditinjau redaktur. */
export const BERITA_STATUS = ["Menunggu", "Terbit", "Draf", "Ditolak"] as const;
export type BeritaStatus = (typeof BERITA_STATUS)[number];

export type BeritaInput = {
  judul: string;
  kategori: BeritaKategori;
  ringkasan: string;
  /** HTML dari editor (selalu disanitasi saat ditampilkan) */
  konten: string;
  cover: string;
  coverCaption: string;
  /** Lokasi peliputan, mis. "MALANG" */
  dateline: string;
  penulis: string;
  /** Dipisah koma */
  tag: string;
};

export type Berita = BeritaInput & {
  id: string;
  status: BeritaStatus;
  /** Catatan redaktur (mis. alasan penolakan) — hanya terlihat admin */
  catatan: string;
  createdAt: Date | null;
  updatedAt: Date | null;
  terbitAt: Date | null;
};

/** Berita dengan tanggal sebagai string ISO (dikirim dari server ke klien). */
export type BeritaServer = Omit<Berita, "createdAt" | "updatedAt" | "terbitAt"> & {
  createdAt: string | null;
  updatedAt: string | null;
  terbitAt: string | null;
};

export function keBerita(b: BeritaServer): Berita {
  const d = (v: string | null) => (v ? new Date(v) : null);
  return { ...b, createdAt: d(b.createdAt), updatedAt: d(b.updatedAt), terbitAt: d(b.terbitAt) };
}

/** Kontak pengirim disimpan terpisah agar tidak ikut terbaca publik. */
export type BeritaKontak = { kontak: string; nia: string };

export const EMPTY_BERITA: BeritaInput = {
  judul: "",
  kategori: "Berita",
  ringkasan: "",
  konten: "",
  cover: "",
  coverCaption: "",
  dateline: "MALANG",
  penulis: "",
  tag: "",
};

/** Batas yang sama dengan firestore.rules */
export const BERITA_LIMIT = {
  judulMin: 10,
  judul: 160,
  kontenMin: 200,
  konten: 60000,
  ringkasan: 300,
  cover: 400000,
  coverCaption: 200,
  dateline: 40,
  penulis: 80,
  tag: 200,
  kontak: 100,
};

/* -------------------------------------------------------------- Utilitas --- */

export function stripHtml(html: string): string {
  if (!html) return "";
  return html
    .replace(/<(style|script)[^>]*>[\s\S]*?<\/\1>/gi, "")
    .replace(/<\/(p|h\d|li|blockquote)>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .trim();
}

export function excerpt(html: string, max = 160): string {
  const text = stripHtml(html);
  return text.length <= max ? text : text.slice(0, max).replace(/\s+\S*$/, "") + "…";
}

export function readingTime(html: string): number {
  const words = stripHtml(html).split(" ").filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 200));
}

export function tagList(tag: string): string[] {
  return tag
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean);
}

/** Tag terbanyak dipakai di daftar tulisan, terbanyak dahulu. */
export function tagPopuler(list: Berita[], n = 12): { tag: string; jumlah: number }[] {
  const hit = new Map<string, { tag: string; jumlah: number }>();
  for (const b of list) {
    for (const t of tagList(b.tag)) {
      const k = t.toLowerCase();
      const cur = hit.get(k) ?? { tag: t, jumlah: 0 };
      cur.jumlah++;
      hit.set(k, cur);
    }
  }
  return [...hit.values()].sort((a, b) => b.jumlah - a.jumlah || a.tag.localeCompare(b.tag, "id")).slice(0, n);
}

/** Tulisan terkait: tag yang sama lebih berbobot daripada kategori; sisanya diisi tulisan terbaru. */
export function beritaTerkait(b: Berita, all: Berita[], n = 3): Berita[] {
  const tags = new Set(tagList(b.tag).map((t) => t.toLowerCase()));
  return all
    .filter((x) => x.id !== b.id)
    .map((x, i) => {
      const sama = tagList(x.tag).filter((t) => tags.has(t.toLowerCase())).length;
      return { x, skor: sama * 3 + (x.kategori === b.kategori ? 2 : 0), i };
    })
    .sort((a, c) => c.skor - a.skor || a.i - c.i)
    .slice(0, n)
    .map((r) => r.x);
}

/** "Hari ini", "3 hari lalu", atau tanggal lengkap bila sudah lebih dari seminggu. */
export function tanggalBerita(d: Date | null): string {
  if (!d) return "";
  const hari = Math.floor((Date.now() - d.getTime()) / 86_400_000);
  if (hari <= 0) return "Hari ini";
  if (hari === 1) return "Kemarin";
  if (hari < 7) return `${hari} hari lalu`;
  return d.toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });
}

export function slugify(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 80)
    .replace(/-$/, "");
}

function newId(judul: string): string {
  const rnd = Array.from(crypto.getRandomValues(new Uint8Array(4)), (b) => (b % 36).toString(36)).join("");
  return `${slugify(judul) || "tulisan"}-${rnd}`;
}

/** Validasi bersama formulir publik & editor redaktur. */
export function validateBerita(b: BeritaInput, kontak?: string): Record<string, string> {
  const e: Record<string, string> = {};
  const L = BERITA_LIMIT;
  const judul = b.judul.trim();
  if (judul.length < L.judulMin) e.judul = `Judul minimal ${L.judulMin} karakter.`;
  else if (judul.length > L.judul) e.judul = `Judul maksimal ${L.judul} karakter.`;
  const isi = stripHtml(b.konten);
  if (isi.length < L.kontenMin) e.konten = `Isi tulisan minimal ${L.kontenMin} karakter (sekarang ${isi.length}).`;
  else if (b.konten.length > L.konten) e.konten = "Isi tulisan terlalu panjang.";
  if (b.penulis.trim().length < 2) e.penulis = "Nama penulis wajib diisi.";
  else if (b.penulis.trim().length > L.penulis) e.penulis = "Nama penulis terlalu panjang.";
  if (b.ringkasan.trim().length > L.ringkasan) e.ringkasan = `Ringkasan maksimal ${L.ringkasan} karakter.`;
  if (b.coverCaption.trim().length > L.coverCaption) e.coverCaption = "Keterangan foto terlalu panjang.";
  if (b.cover.length > L.cover) e.cover = "Ukuran gambar sampul terlalu besar. Pilih gambar lain.";
  if (b.dateline.trim().length > L.dateline) e.dateline = "Lokasi terlalu panjang.";
  if (b.tag.trim().length > L.tag) e.tag = "Tag terlalu panjang.";
  if (kontak !== undefined) {
    const k = kontak.trim();
    if (k.length < 5) e.kontak = "Isi nomor WhatsApp atau email agar redaktur dapat menghubungi Anda.";
    else if (k.length > L.kontak) e.kontak = "Kontak terlalu panjang.";
  }
  return e;
}

function clean(b: BeritaInput): BeritaInput {
  return {
    judul: b.judul.trim(),
    kategori: BERITA_KATEGORI.includes(b.kategori) ? b.kategori : "Berita",
    ringkasan: b.ringkasan.trim(),
    konten: b.konten,
    cover: b.cover,
    coverCaption: b.coverCaption.trim(),
    dateline: b.dateline.trim().toUpperCase(),
    penulis: b.penulis.trim(),
    tag: tagList(b.tag).join(", "),
  };
}

const toDate = (v: unknown): Date | null => (v instanceof Timestamp ? v.toDate() : null);

function fromDoc(id: string, v: Record<string, unknown>): Berita {
  const s = (k: string) => (typeof v[k] === "string" ? (v[k] as string) : "");
  return {
    id,
    judul: s("judul"),
    kategori: (BERITA_KATEGORI as readonly string[]).includes(s("kategori")) ? (s("kategori") as BeritaKategori) : "Berita",
    ringkasan: s("ringkasan"),
    konten: s("konten"),
    cover: s("cover"),
    coverCaption: s("coverCaption"),
    dateline: s("dateline"),
    penulis: s("penulis"),
    tag: s("tag"),
    status: (BERITA_STATUS as readonly string[]).includes(s("status")) ? (s("status") as BeritaStatus) : "Menunggu",
    catatan: s("catatan"),
    createdAt: toDate(v.createdAt),
    updatedAt: toDate(v.updatedAt),
    terbitAt: toDate(v.terbitAt),
  };
}

function sortNewest(list: Berita[]): Berita[] {
  return list.sort(
    (a, b) => ((b.terbitAt ?? b.createdAt)?.getTime() ?? 0) - ((a.terbitAt ?? a.createdAt)?.getTime() ?? 0),
  );
}

/* ----------------------------------------------------------------- Publik --- */

/** Semua tulisan yang sudah terbit, terbaru dulu. */
export async function listBeritaTerbit(): Promise<Berita[]> {
  const snap = await getDocs(query(collection(db(), "berita"), where("status", "==", "Terbit")));
  return sortNewest(snap.docs.map((d) => fromDoc(d.id, d.data())));
}

/** null bila tidak ada / belum terbit (dokumen yang belum terbit ditolak oleh aturan Firestore). */
export async function getBerita(id: string): Promise<Berita | null> {
  if (!/^[a-z0-9-]{3,120}$/.test(id)) return null;
  try {
    const snap = await getDoc(doc(db(), "berita", id));
    return snap.exists() ? fromDoc(snap.id, snap.data()) : null;
  } catch (e) {
    if ((e as { code?: string })?.code === "permission-denied") return null;
    throw e;
  }
}

/** Kiriman pengunjung → antrean "Menunggu" (satu batch: tulisan + kontak privat). */
export async function kirimBerita(input: BeritaInput, kontak: BeritaKontak): Promise<string> {
  const id = newId(input.judul);
  const batch = writeBatch(db());
  batch.set(doc(db(), "berita", id), {
    ...clean(input),
    status: "Menunggu",
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  batch.set(doc(db(), "berita_kontak", id), { kontak: kontak.kontak.trim(), nia: kontak.nia.trim().toUpperCase() });
  await batch.commit();
  return id;
}

/* -------------------------------------------------------------- Redaktur --- */

export async function listBeritaAdmin(): Promise<Berita[]> {
  const snap = await getDocs(collection(db(), "berita"));
  return sortNewest(snap.docs.map((d) => fromDoc(d.id, d.data())));
}

export async function getBeritaKontak(id: string): Promise<BeritaKontak | null> {
  const snap = await getDoc(doc(db(), "berita_kontak", id));
  if (!snap.exists()) return null;
  const v = snap.data();
  return { kontak: String(v.kontak ?? ""), nia: String(v.nia ?? "") };
}

/** Simpan (baru / ubah) oleh redaktur sekaligus menetapkan status. */
export async function simpanBerita(
  prev: Berita | null,
  input: BeritaInput,
  status: BeritaStatus,
  catatan = "",
): Promise<string> {
  const data: Record<string, unknown> = {
    ...clean(input),
    status,
    catatan: catatan.trim(),
    updatedAt: serverTimestamp(),
  };
  if (status === "Terbit" && !prev?.terbitAt) data.terbitAt = serverTimestamp();
  if (prev) {
    await updateDoc(doc(db(), "berita", prev.id), data);
    if (prev.cover && prev.cover !== input.cover) void deleteFromCloudinary(prev.cover);
    return prev.id;
  }
  const id = newId(input.judul);
  await setDoc(doc(db(), "berita", id), { ...data, createdAt: serverTimestamp() });
  return id;
}

export async function setStatusBerita(b: Berita, status: BeritaStatus, catatan?: string): Promise<void> {
  const data: Record<string, unknown> = { status, updatedAt: serverTimestamp() };
  if (catatan !== undefined) data.catatan = catatan.trim();
  if (status === "Terbit" && !b.terbitAt) data.terbitAt = serverTimestamp();
  await updateDoc(doc(db(), "berita", b.id), data);
}

export async function hapusBerita(b: Berita): Promise<void> {
  const batch = writeBatch(db());
  batch.delete(doc(db(), "berita", b.id));
  batch.delete(doc(db(), "berita_kontak", b.id));
  await batch.commit();
  if (b.cover) void deleteFromCloudinary(b.cover);
}
