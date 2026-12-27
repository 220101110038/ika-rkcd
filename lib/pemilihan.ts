import {
  collection,
  doc,
  getDoc,
  getDocs,
  increment,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  where,
  writeBatch,
} from "firebase/firestore";
import { db } from "./firebase";
import { normalizeNia, validateNia } from "./nia";
import type { Anggota } from "./types";

/*
 * Pemilihan Ketua — e-voting untuk anggota ber-NIA.
 *
 *   pemilihan/{id}                 info publik: judul, kandidat, jadwal, aturan
 *   pemilihan/{id}/rekap/hasil     jumlah suara per slot kandidat (k0…k9) + total
 *   pemilihan/{id}/pemilih/{NIA}   tanda "sudah memilih" — TIDAK menyimpan pilihan
 *   pemilihan/{id}/kode/{NIA}      kode pemilih rahasia (hanya admin)
 *
 * Satu suara = satu batch: buat pemilih/{NIA} + naikkan tepat satu slot di rekap.
 * firestore.rules memeriksa keduanya, sehingga satu NIA hanya bisa memilih sekali
 * dan pilihan tidak pernah tersimpan bersama identitas pemilih.
 */

export const MAX_KANDIDAT = 10;
export const SLOTS = Array.from({ length: MAX_KANDIDAT }, (_, i) => `k${i}`);

export type Kandidat = {
  /** Slot tetap k0…k9 (sesuai urutan nomor urut) */
  id: string;
  nama: string;
  nia: string;
  foto: string;
  visi: string;
  misi: string;
};

export type StatusPemilihan = "Draf" | "Dibuka" | "Ditutup";
/** kode = kode pemilih dari panitia (disarankan); tanggalLahir = NIA + tanggal lahir */
export type Verifikasi = "kode" | "tanggalLahir";

export type Pemilihan = {
  id: string;
  judul: string;
  deskripsi: string;
  kandidat: Kandidat[];
  mulai: Date | null;
  selesai: Date | null;
  status: StatusPemilihan;
  verifikasi: Verifikasi;
  hanyaTerverifikasi: boolean;
  tampilkanHasil: boolean;
  createdAt: Date | null;
};

export type Rekap = { total: number; suara: Record<string, number> };

export type PemilihanInput = Omit<Pemilihan, "id" | "createdAt">;

export const EMPTY_PEMILIHAN: PemilihanInput = {
  judul: "",
  deskripsi: "",
  kandidat: [],
  mulai: null,
  selesai: null,
  status: "Draf",
  verifikasi: "kode",
  hanyaTerverifikasi: true,
  tampilkanHasil: false,
};

const toDate = (v: unknown): Date | null => (v instanceof Timestamp ? v.toDate() : null);

function fromDoc(id: string, v: Record<string, unknown>): Pemilihan {
  const kandidat = Array.isArray(v.kandidat) ? (v.kandidat as Kandidat[]) : [];
  return {
    id,
    judul: String(v.judul ?? ""),
    deskripsi: String(v.deskripsi ?? ""),
    kandidat: kandidat.map((k, i) => ({
      id: k.id || SLOTS[i],
      nama: k.nama ?? "",
      nia: k.nia ?? "",
      foto: k.foto ?? "",
      visi: k.visi ?? "",
      misi: k.misi ?? "",
    })),
    mulai: toDate(v.mulai),
    selesai: toDate(v.selesai),
    status: v.status === "Dibuka" || v.status === "Ditutup" ? v.status : "Draf",
    verifikasi: v.verifikasi === "tanggalLahir" ? "tanggalLahir" : "kode",
    hanyaTerverifikasi: v.hanyaTerverifikasi !== false,
    tampilkanHasil: v.tampilkanHasil === true,
    createdAt: toDate(v.createdAt),
  };
}

/** Status yang dirasakan pemilih saat ini (memperhitungkan jadwal). */
export function fase(p: Pemilihan, now: number): "belum" | "berlangsung" | "selesai" | "draf" {
  if (p.status === "Draf") return "draf";
  if (p.status === "Ditutup") return "selesai";
  if (p.mulai && now < p.mulai.getTime()) return "belum";
  if (p.selesai && now > p.selesai.getTime()) return "selesai";
  return "berlangsung";
}

/* ----------------------------------------------------------------- Publik --- */

export async function listPemilihanPublik(): Promise<Pemilihan[]> {
  const snap = await getDocs(query(collection(db(), "pemilihan"), where("status", "in", ["Dibuka", "Ditutup"])));
  return snap.docs
    .map((d) => fromDoc(d.id, d.data()))
    .sort((a, b) => ((b.mulai ?? b.createdAt)?.getTime() ?? 0) - ((a.mulai ?? a.createdAt)?.getTime() ?? 0));
}

export async function getPemilihan(id: string): Promise<Pemilihan | null> {
  if (!/^[A-Za-z0-9_-]{1,60}$/.test(id)) return null;
  try {
    const snap = await getDoc(doc(db(), "pemilihan", id));
    return snap.exists() ? fromDoc(snap.id, snap.data()) : null;
  } catch (e) {
    if ((e as { code?: string })?.code === "permission-denied") return null;
    throw e;
  }
}

/** null bila hasil belum dibuka untuk umum. */
export async function getRekap(id: string): Promise<Rekap | null> {
  try {
    const snap = await getDoc(doc(db(), "pemilihan", id, "rekap", "hasil"));
    if (!snap.exists()) return null;
    const v = snap.data();
    return { total: Number(v.total) || 0, suara: (v.suara ?? {}) as Record<string, number> };
  } catch (e) {
    if ((e as { code?: string })?.code === "permission-denied") return null;
    throw e;
  }
}

export type CekPemilih =
  | { ok: true; nia: string; nama: string }
  | { ok: false; message: string };

/** Pemeriksaan awal sebelum memilih (aturan Firestore tetap menjadi penentu akhir). */
export async function cekPemilih(p: Pemilihan, raw: string, tanggalLahir?: string): Promise<CekPemilih> {
  const nia = normalizeNia(raw);
  if (validateNia(nia)) return { ok: false, message: "Format NIA tidak valid." };
  const [pub, mark] = await Promise.all([
    getDoc(doc(db(), "publik", nia)),
    getDoc(doc(db(), "pemilihan", p.id, "pemilih", nia)),
  ]);
  if (!pub.exists()) {
    return { ok: false, message: "NIA tidak terdaftar. Hanya anggota yang sudah terdata dan memiliki NIA yang dapat memilih." };
  }
  const v = pub.data();
  if (v.status === "Nonaktif") return { ok: false, message: "Keanggotaan dengan NIA ini berstatus nonaktif." };
  if (p.hanyaTerverifikasi && v.status !== "Terverifikasi") {
    return { ok: false, message: "Data Anda belum diverifikasi pengurus. Hanya anggota terverifikasi yang dapat memilih." };
  }
  if (mark.exists()) return { ok: false, message: "NIA ini sudah menggunakan hak pilihnya. Terima kasih!" };
  if (p.verifikasi === "tanggalLahir" && (v.data?.tanggalLahir ?? "") !== tanggalLahir) {
    return { ok: false, message: "Tanggal lahir tidak cocok dengan data anggota." };
  }
  return { ok: true, nia, nama: String(v.nama ?? "") };
}

/** Kirim suara. `kode` = kode pemilih atau tanggal lahir (YYYY-MM-DD), sesuai mode verifikasi. */
export async function kirimSuara(p: Pemilihan, nia: string, kode: string, kandidatId: string): Promise<void> {
  if (!SLOTS.includes(kandidatId)) throw new Error("Kandidat tidak valid.");
  const batch = writeBatch(db());
  batch.set(doc(db(), "pemilihan", p.id, "pemilih", nia), { kode: kode.trim().toUpperCase(), waktu: serverTimestamp() });
  batch.update(doc(db(), "pemilihan", p.id, "rekap", "hasil"), {
    total: increment(1),
    [`suara.${kandidatId}`]: increment(1),
    lastVoter: nia,
  });
  await batch.commit();
}

/* ------------------------------------------------------------------ Admin --- */

export async function listPemilihanAdmin(): Promise<Pemilihan[]> {
  const snap = await getDocs(collection(db(), "pemilihan"));
  return snap.docs
    .map((d) => fromDoc(d.id, d.data()))
    .sort((a, b) => (b.createdAt?.getTime() ?? 0) - (a.createdAt?.getTime() ?? 0));
}

function payload(p: PemilihanInput) {
  return {
    judul: p.judul.trim(),
    deskripsi: p.deskripsi.trim(),
    kandidat: p.kandidat.slice(0, MAX_KANDIDAT).map((k, i) => ({
      id: SLOTS[i],
      nama: k.nama.trim(),
      nia: k.nia.trim().toUpperCase(),
      foto: k.foto,
      visi: k.visi.trim(),
      misi: k.misi.trim(),
    })),
    mulai: p.mulai ? Timestamp.fromDate(p.mulai) : null,
    selesai: p.selesai ? Timestamp.fromDate(p.selesai) : null,
    status: p.status,
    verifikasi: p.verifikasi,
    hanyaTerverifikasi: p.hanyaTerverifikasi,
    tampilkanHasil: p.tampilkanHasil,
  };
}

const emptyRekap = () => ({ total: 0, suara: Object.fromEntries(SLOTS.map((s) => [s, 0])), lastVoter: "" });

export async function simpanPemilihan(id: string | null, p: PemilihanInput): Promise<string> {
  if (id) {
    await setDoc(doc(db(), "pemilihan", id), payload(p), { merge: true });
    return id;
  }
  const ref = doc(collection(db(), "pemilihan"));
  const batch = writeBatch(db());
  batch.set(ref, { ...payload(p), createdAt: serverTimestamp() });
  batch.set(doc(db(), "pemilihan", ref.id, "rekap", "hasil"), emptyRekap());
  await batch.commit();
  return ref.id;
}

export async function getRekapAdmin(id: string): Promise<Rekap> {
  const snap = await getDoc(doc(db(), "pemilihan", id, "rekap", "hasil"));
  if (!snap.exists()) {
    await setDoc(doc(db(), "pemilihan", id, "rekap", "hasil"), emptyRekap());
    return { total: 0, suara: emptyRekap().suara };
  }
  const v = snap.data();
  return { total: Number(v.total) || 0, suara: (v.suara ?? {}) as Record<string, number> };
}

/** Daftar NIA yang sudah memilih (tanpa pilihan) beserta waktunya. */
export async function listSudahMemilih(id: string): Promise<{ nia: string; waktu: Date | null }[]> {
  const snap = await getDocs(collection(db(), "pemilihan", id, "pemilih"));
  return snap.docs.map((d) => ({ nia: d.id, waktu: toDate(d.data().waktu) }));
}

async function deleteAll(path: string[]) {
  const snap = await getDocs(collection(db(), path[0], ...path.slice(1)));
  for (let i = 0; i < snap.docs.length; i += 450) {
    const batch = writeBatch(db());
    snap.docs.slice(i, i + 450).forEach((d) => batch.delete(d.ref));
    await batch.commit();
  }
}

/** Kosongkan seluruh suara (mis. setelah uji coba). */
export async function resetSuara(id: string): Promise<void> {
  await deleteAll(["pemilihan", id, "pemilih"]);
  await setDoc(doc(db(), "pemilihan", id, "rekap", "hasil"), emptyRekap());
}

export async function hapusPemilihan(id: string): Promise<void> {
  await deleteAll(["pemilihan", id, "pemilih"]);
  await deleteAll(["pemilihan", id, "kode"]);
  const batch = writeBatch(db());
  batch.delete(doc(db(), "pemilihan", id, "rekap", "hasil"));
  batch.delete(doc(db(), "pemilihan", id));
  await batch.commit();
}

/* ------------------------------------------------------------ Kode pemilih --- */

// Tanpa huruf/angka yang mudah tertukar (0/O, 1/I/L)
const KODE_CHARS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

export function buatKode(len = 6): string {
  const buf = crypto.getRandomValues(new Uint8Array(len));
  return Array.from(buf, (b) => KODE_CHARS[b % KODE_CHARS.length]).join("");
}

export type KodePemilih = { nia: string; nama: string; kode: string };

export async function listKode(id: string): Promise<KodePemilih[]> {
  const snap = await getDocs(collection(db(), "pemilihan", id, "kode"));
  return snap.docs
    .map((d) => ({ nia: d.id, nama: String(d.data().nama ?? ""), kode: String(d.data().kode ?? "") }))
    .sort((a, b) => a.nia.localeCompare(b.nia));
}

/** Terbitkan kode untuk anggota yang berhak & belum punya kode. Mengembalikan jumlah kode baru. */
export async function terbitkanKode(p: Pemilihan, anggota: Anggota[], existing: KodePemilih[]): Promise<number> {
  const have = new Set(existing.map((k) => k.nia));
  const targets = anggota.filter(
    (a) => a.nia && !have.has(a.nia) && a.status !== "Nonaktif" && (!p.hanyaTerverifikasi || a.status === "Terverifikasi"),
  );
  for (let i = 0; i < targets.length; i += 450) {
    const batch = writeBatch(db());
    for (const a of targets.slice(i, i + 450)) {
      batch.set(doc(db(), "pemilihan", p.id, "kode", a.nia), { kode: buatKode(), nama: a.nama });
    }
    await batch.commit();
  }
  return targets.length;
}

export async function gantiKode(pid: string, k: KodePemilih): Promise<string> {
  const kode = buatKode();
  await setDoc(doc(db(), "pemilihan", pid, "kode", k.nia), { kode, nama: k.nama });
  return kode;
}
