import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  Timestamp,
  writeBatch,
  type DocumentReference,
  type Transaction,
} from "firebase/firestore";
import { deleteFromCloudinary } from "./cloudinary";
import { DEFAULT_FIELDS, DEFAULT_SETTINGS, KATEGORI_ANGGOTA, KTA_IDS, RETIRED_FIELD_IDS } from "./defaults";
import { db } from "./firebase";
import {
  DEFAULT_NIA,
  counterKey,
  normalizeFormat,
  normalizeNia,
  partsFromValues,
  renderNia,
  validateFormat,
  validateNia,
  type NiaParts,
} from "./nia";
import type {
  Anggota,
  Counter,
  FieldValues,
  FormField,
  NiaConfig,
  PublicAnggota,
  SiteSettings,
  Statistik,
  StatusAnggota,
} from "./types";

const toDate = (v: unknown): Date | null => (v instanceof Timestamp ? v.toDate() : null);

/* ----------------------------------------------------------- Pengaturan --- */

export async function getSiteSettings(): Promise<SiteSettings> {
  const snap = await getDoc(doc(db(), "config", "site"));
  return { ...DEFAULT_SETTINGS, ...(snap.exists() ? snap.data() : {}) } as SiteSettings;
}

export async function saveSiteSettings(s: SiteSettings): Promise<void> {
  await setDoc(doc(db(), "config", "site"), s);
}

export async function getNiaConfig(): Promise<NiaConfig> {
  const snap = await getDoc(doc(db(), "config", "nia"));
  const v = snap.exists() ? (snap.data() as Partial<NiaConfig>) : {};
  const format = normalizeFormat(v.format ?? "");
  return {
    format: format && !validateFormat(format) ? format : DEFAULT_NIA.format,
    scope: v.scope === "global" || v.scope === "prefix" ? v.scope : "angkatan",
  };
}

export async function saveNiaConfig(cfg: NiaConfig): Promise<void> {
  const format = normalizeFormat(cfg.format);
  const err = validateFormat(format);
  if (err) throw new Error(err);
  await setDoc(doc(db(), "config", "nia"), { format, scope: cfg.scope });
}

/** Pastikan kolom inti selalu ada & tipenya tidak berubah. */
const OLD_ANGKATAN_HELP = "Tahun Anda mengikuti MAPABA / masuk PMII Rayon KAWAH.";

export function ensureCoreFields(fields: FormField[]): FormField[] {
  const result = fields
    .filter((f) => !RETIRED_FIELD_IDS.has(f.id))
    .map((f) => (f.id === "angkatan" && f.helpText === OLD_ANGKATAN_HELP ? { ...f, helpText: undefined } : { ...f }));
  DEFAULT_FIELDS.filter((f) => f.locked).forEach((core, i) => {
    const idx = result.findIndex((f) => f.id === core.id);
    if (idx === -1) {
      result.splice(Math.min(i, result.length), 0, { ...core });
      return;
    }
    const cur = result[idx];
    result[idx] = {
      ...cur,
      type: core.type,
      required: core.id === "foto" ? cur.required !== false : true,
      showInSearch: KTA_IDS.has(core.id) ? true : cur.showInSearch,
      options: core.id === "jenisKelamin" ? core.options : cur.options,
      locked: true,
    };
  });
  return result;
}

export async function getFormFields(): Promise<FormField[]> {
  const snap = await getDoc(doc(db(), "config", "form"));
  const fields = snap.exists() ? (snap.data().fields as FormField[]) : null;
  return ensureCoreFields(fields && fields.length ? fields : DEFAULT_FIELDS);
}

export async function saveFormFields(fields: FormField[]): Promise<void> {
  await setDoc(doc(db(), "config", "form"), { fields: ensureCoreFields(fields) });
}

export async function getStats(): Promise<Statistik | null> {
  const snap = await getDoc(doc(db(), "config", "stats"));
  if (!snap.exists()) return null;
  const d = snap.data();
  return {
    total: d.total ?? 0,
    terverifikasi: d.terverifikasi ?? 0,
    angkatan: d.angkatan ?? 0,
    perAngkatan: d.perAngkatan ?? {},
    namaPerAngkatan: d.namaPerAngkatan ?? {},
    updatedAt: toDate(d.updatedAt),
  };
}

/* ---------------------------------------------------------- Data publik --- */

/** Kolom yang disalin ke koleksi `publik` (dibaca oleh halaman Cek Data). */
function publicSubset(fields: FormField[], data: FieldValues): FieldValues {
  const out: FieldValues = {};
  for (const f of fields) {
    if (f.id === "nama") continue;
    if (!(f.showInSearch || KTA_IDS.has(f.id))) continue;
    if (data[f.id]) out[f.id] = data[f.id];
  }
  return out;
}

export class NiaError extends Error {}

type Allocated = { nia: string; urut: number; key: string; counterRef: DocumentReference };

/**
 * Ambil nomor urut berikutnya & susun NIA di dalam transaksi.
 * Admin boleh melompati NIA yang sudah dipakai (mis. NIA yang diisi manual);
 * pengunjung umum tidak (aturan Firestore mewajibkan nomor urut naik tepat 1).
 */
async function allocateNia(tx: Transaction, cfg: NiaConfig, parts: NiaParts, asAdmin: boolean): Promise<Allocated> {
  const key = counterKey(cfg, parts);
  if (typeof key !== "string") throw new NiaError(key.error);
  const counterRef = doc(db(), "counters", key);
  const c = await tx.get(counterRef);
  let n = (c.exists() ? Number(c.data().n) || 0 : 0) + 1;

  for (let tries = 0; ; tries++) {
    const nia = renderNia(cfg.format, parts, n);
    if (typeof nia !== "string") throw new NiaError(nia.error);
    const bad = validateNia(nia);
    if (bad) throw new NiaError(`Rumus NIA menghasilkan "${nia}": ${bad}`);
    const taken = await tx.get(doc(db(), "publik", nia));
    if (!taken.exists()) return { nia, urut: n, key, counterRef };
    if (!asAdmin || tries >= 50) {
      throw new NiaError(
        `NIA ${nia} sudah dipakai anggota lain. Silakan hubungi pengurus agar nomor urut disesuaikan.`,
      );
    }
    n++;
  }
}

function verifiedStamp(status: StatusAnggota, prev: Date | null | undefined): unknown {
  if (status !== "Terverifikasi") return null;
  return prev ? Timestamp.fromDate(prev) : serverTimestamp();
}

/**
 * Pendaftaran anggota baru. NIA dibuat otomatis dari rumus admin.
 * Dipakai oleh formulir publik (status Menunggu Verifikasi) maupun admin.
 */
export async function registerAnggota(
  fields: FormField[],
  values: FieldValues,
  opts: { asAdmin?: boolean; status?: StatusAnggota } = {},
): Promise<{ id: string; nia: string }> {
  const asAdmin = Boolean(opts.asAdmin);
  const status: StatusAnggota = asAdmin ? (opts.status ?? "Terverifikasi") : "Menunggu Verifikasi";
  const cfg = await getNiaConfig();
  const nama = (values.nama ?? "").trim();
  const data: FieldValues = { ...values, nama, kategori: KATEGORI_ANGGOTA };
  const parts = partsFromValues(data);
  const aRef = doc(collection(db(), "anggota"));

  const nia = await runTransaction(db(), async (tx) => {
    const a = await allocateNia(tx, cfg, parts, asAdmin);
    const pRef = doc(db(), "publik", a.nia);
    const extra = asAdmin ? { diverifikasi: verifiedStamp(status, null) } : {};
    tx.set(a.counterRef, { n: a.urut, last: a.nia });
    tx.set(aRef, {
      nia: a.nia,
      urut: a.urut,
      kunciUrut: a.key,
      nama,
      data,
      status,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      ...extra,
    });
    tx.set(pRef, {
      nia: a.nia,
      nama,
      status,
      data: publicSubset(fields, data),
      ref: aRef.id,
      urut: a.urut,
      kunciUrut: a.key,
      updatedAt: serverTimestamp(),
      ...extra,
    });
    return a.nia;
  });
  return { id: aRef.id, nia };
}

/** Pencarian publik berdasarkan NIA. */
export async function findByNia(raw: string): Promise<PublicAnggota | null> {
  const nia = normalizeNia(raw);
  if (validateNia(nia)) return null;
  const snap = await getDoc(doc(db(), "publik", nia));
  if (!snap.exists()) return null;
  const d = snap.data();
  return {
    nia: d.nia,
    nama: d.nama,
    status: d.status,
    data: d.data ?? {},
    diverifikasi: toDate(d.diverifikasi),
    updatedAt: toDate(d.updatedAt),
  };
}

/* ------------------------------------------------------------ Khusus admin --- */

/**
 * Cek dokumen admins/{uid}. Tepat setelah login, Firestore kadang belum
 * menerima token baru sehingga permintaan pertama ditolak (permission-denied);
 * karena itu dicoba ulang beberapa kali sebelum dianggap bukan admin.
 */
export async function isAdmin(uid: string): Promise<boolean> {
  for (let attempt = 0; ; attempt++) {
    try {
      const snap = await getDoc(doc(db(), "admins", uid));
      return snap.exists();
    } catch (err) {
      const code = (err as { code?: string }).code;
      if (code !== "permission-denied" || attempt >= 3) throw err;
      await new Promise((r) => setTimeout(r, 300 * (attempt + 1)));
    }
  }
}

export async function listAnggota(): Promise<Anggota[]> {
  const snap = await getDocs(query(collection(db(), "anggota"), orderBy("createdAt", "desc")));
  return snap.docs.map((d) => {
    const v = d.data();
    return {
      id: d.id,
      nia: v.nia ?? "",
      urut: v.urut ?? 0,
      kunciUrut: v.kunciUrut ?? "",
      nama: v.nama ?? "",
      data: v.data ?? {},
      status: v.status ?? "Menunggu Verifikasi",
      diverifikasi: toDate(v.diverifikasi),
      createdAt: toDate(v.createdAt),
      updatedAt: toDate(v.updatedAt),
    };
  });
}

export type NiaMode = { kind: "keep" } | { kind: "regenerate" } | { kind: "manual"; nia: string };

/** Ubah data anggota oleh admin, termasuk pilihan untuk membuat ulang / mengganti NIA. */
export async function adminUpdateAnggota(
  fields: FormField[],
  original: Anggota,
  values: FieldValues,
  status: StatusAnggota,
  mode: NiaMode,
): Promise<string> {
  const nama = (values.nama ?? "").trim();
  const data: FieldValues = { ...values, nama };
  const diverifikasi = verifiedStamp(status, original.diverifikasi);
  const aRef = doc(db(), "anggota", original.id);
  const createdAt = original.createdAt ? Timestamp.fromDate(original.createdAt) : serverTimestamp();

  const write = (
    set: (ref: DocumentReference, v: object) => void,
    del: (ref: DocumentReference) => void,
    nia: string,
    urut: number,
    kunciUrut: string,
  ) => {
    set(aRef, { nia, urut, kunciUrut, nama, data, status, diverifikasi, createdAt, updatedAt: serverTimestamp() });
    set(doc(db(), "publik", nia), {
      nia,
      nama,
      status,
      diverifikasi,
      data: publicSubset(fields, data),
      ref: original.id,
      urut,
      kunciUrut,
      updatedAt: serverTimestamp(),
    });
    if (original.nia && original.nia !== nia) del(doc(db(), "publik", original.nia));
  };

  if (mode.kind === "regenerate") {
    const cfg = await getNiaConfig();
    return runTransaction(db(), async (tx) => {
      const a = await allocateNia(tx, cfg, partsFromValues(data, original.createdAt ?? new Date()), true);
      tx.set(a.counterRef, { n: a.urut, last: a.nia });
      write((r, v) => tx.set(r, v), (r) => tx.delete(r), a.nia, a.urut, a.key);
      return a.nia;
    });
  }

  let nia = original.nia;
  if (mode.kind === "manual") {
    nia = normalizeNia(mode.nia);
    const bad = validateNia(nia);
    if (bad) throw new NiaError(bad);
    if (nia !== original.nia && (await getDoc(doc(db(), "publik", nia))).exists()) {
      throw new NiaError(`NIA ${nia} sudah dipakai anggota lain.`);
    }
  }
  const batch = writeBatch(db());
  write((r, v) => batch.set(r, v), (r) => batch.delete(r), nia, original.urut, original.kunciUrut);
  await batch.commit();
  return nia;
}

/** Ubah status cepat (verifikasi / nonaktifkan) untuk satu atau banyak anggota. */
export async function adminSetStatus(list: Anggota[], status: StatusAnggota): Promise<void> {
  for (let i = 0; i < list.length; i += 200) {
    const batch = writeBatch(db());
    for (const a of list.slice(i, i + 200)) {
      const diverifikasi = verifiedStamp(status, a.diverifikasi);
      batch.update(doc(db(), "anggota", a.id), { status, diverifikasi, updatedAt: serverTimestamp() });
      if (a.nia) batch.update(doc(db(), "publik", a.nia), { status, diverifikasi, updatedAt: serverTimestamp() });
    }
    await batch.commit();
  }
}

export async function adminDeleteAnggota(a: Anggota): Promise<void> {
  const batch = writeBatch(db());
  batch.delete(doc(db(), "anggota", a.id));
  if (a.nia) batch.delete(doc(db(), "publik", a.nia));
  await batch.commit();
  if (a.data.foto) void deleteFromCloudinary(a.data.foto);
}

/** Tulis ulang koleksi publik agar mengikuti pengaturan "tampil di Cek Data". */
export async function syncPublicData(fields: FormField[]): Promise<number> {
  const all = (await listAnggota()).filter((a) => a.nia);
  for (let i = 0; i < all.length; i += 400) {
    const batch = writeBatch(db());
    for (const a of all.slice(i, i + 400)) {
      batch.set(doc(db(), "publik", a.nia), {
        nia: a.nia,
        nama: a.nama,
        status: a.status,
        diverifikasi: a.diverifikasi ? Timestamp.fromDate(a.diverifikasi) : null,
        data: publicSubset(fields, a.data),
        ref: a.id,
        urut: a.urut,
        kunciUrut: a.kunciUrut,
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  }
  return all.length;
}

/** Ringkasan anggota untuk beranda: jumlah dan nama per angkatan (tanpa NIA/data pribadi lain). */
export async function syncStats(list: Anggota[]): Promise<void> {
  const perAngkatan: Record<string, number> = {};
  const namaPerAngkatan: Record<string, string[]> = {};
  for (const a of list) {
    if (a.status === "Nonaktif") continue;
    const k = a.data.angkatan || "-";
    perAngkatan[k] = (perAngkatan[k] ?? 0) + 1;
    if (a.nama) (namaPerAngkatan[k] ??= []).push(a.nama);
  }
  for (const k in namaPerAngkatan) namaPerAngkatan[k].sort((x, y) => x.localeCompare(y, "id"));
  await setDoc(doc(db(), "config", "stats"), {
    total: list.filter((a) => a.status !== "Nonaktif").length,
    terverifikasi: list.filter((a) => a.status === "Terverifikasi").length,
    angkatan: Object.keys(perAngkatan).filter((k) => k !== "-").length,
    perAngkatan,
    namaPerAngkatan,
    updatedAt: serverTimestamp(),
  });
}

/* ------------------------------------------------------ Penghitung urut --- */

export async function listCounters(): Promise<Counter[]> {
  const snap = await getDocs(collection(db(), "counters"));
  return snap.docs
    .map((d) => ({ key: d.id, n: Number(d.data().n) || 0, last: String(d.data().last ?? "") }))
    .sort((a, b) => a.key.localeCompare(b.key, "id", { numeric: true }));
}

/** Atur nomor urut terakhir (nomor berikutnya = n + 1). */
export async function adminSetCounter(key: string, n: number): Promise<void> {
  await setDoc(doc(db(), "counters", key), { n: Math.max(0, Math.floor(n)), last: "" });
}

export async function adminDeleteCounter(key: string): Promise<void> {
  await deleteDoc(doc(db(), "counters", key));
}

/* --------------------------------------------------------------- Pesan --- */

export function firebaseErrorMessage(e: unknown): string {
  if (e instanceof NiaError) return e.message;
  const code = (e as { code?: string })?.code ?? "";
  switch (code) {
    case "permission-denied":
      return "Akses ditolak oleh database. Pastikan formulir sedang dibuka dan aturan Firestore (firestore.rules) sudah dipublikasikan.";
    case "unavailable":
      return "Tidak dapat terhubung ke server. Periksa koneksi internet Anda.";
    case "aborted":
    case "failed-precondition":
      return "Sedang banyak pendaftaran bersamaan. Silakan kirim ulang.";
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
    case "auth/invalid-email":
      return "Email atau kata sandi salah.";
    case "auth/too-many-requests":
      return "Terlalu banyak percobaan. Coba lagi beberapa saat lagi.";
    case "auth/network-request-failed":
      return "Gagal terhubung. Periksa koneksi internet Anda.";
  }
  return (e as Error)?.message || "Terjadi kesalahan. Silakan coba lagi.";
}
