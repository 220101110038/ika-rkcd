import type { FieldValues, NiaConfig, NiaScope } from "./types";

/**
 * Mesin rumus Nomor Induk Anggota (NIA).
 *
 * Admin menyusun rumus dari token di bawah ini serta teks tetap (huruf, angka, ".", "-", "_").
 * Contoh: "{ANGKATAN}{LAHIR}{URUT:3}" → "20192001007".
 */

export const DEFAULT_NIA: NiaConfig = {
  format: "{ANGKATAN}{LAHIR}{URUT:3}",
  scope: "angkatan",
};

export const NIA_TOKENS = [
  { token: "{ANGKATAN}", label: "Tahun angkatan", contoh: "2019" },
  { token: "{ANGKATAN2}", label: "Tahun angkatan (2 digit)", contoh: "19" },
  { token: "{LAHIR}", label: "Tahun lahir", contoh: "2001" },
  { token: "{LAHIR2}", label: "Tahun lahir (2 digit)", contoh: "01" },
  { token: "{BLNLAHIR}", label: "Bulan lahir", contoh: "08" },
  { token: "{TGLLAHIR}", label: "Tanggal lahir", contoh: "17" },
  { token: "{DAFTAR}", label: "Tahun pendaftaran", contoh: "2026" },
  { token: "{DAFTAR2}", label: "Tahun pendaftaran (2 digit)", contoh: "26" },
  { token: "{JK}", label: "Jenis kelamin (L/P)", contoh: "L" },
  { token: "{URUT:3}", label: "Nomor urut (angka = jumlah digit)", contoh: "007" },
] as const;

export const SCOPE_INFO: Record<NiaScope, { label: string; desc: string }> = {
  angkatan: {
    label: "Per angkatan",
    desc: "Nomor urut dimulai lagi dari 001 di setiap tahun angkatan.",
  },
  prefix: {
    label: "Per kombinasi awalan",
    desc: "Nomor urut terpisah untuk setiap kombinasi isi rumus (mis. angkatan + tahun lahir).",
  },
  global: {
    label: "Berlanjut (global)",
    desc: "Satu nomor urut berjalan terus untuk seluruh anggota.",
  },
};

const TOKEN_RE = /\{([A-Z0-9]+)(?::(\d+))?\}/g;
const SIMPLE_TOKENS = new Set(["ANGKATAN", "ANGKATAN2", "LAHIR", "LAHIR2", "BLNLAHIR", "TGLLAHIR", "DAFTAR", "DAFTAR2", "JK"]);

/** Karakter NIA yang diizinkan (juga dipakai sebagai ID dokumen Firestore). */
export const NIA_PATTERN = /^[A-Z0-9._-]{3,40}$/;

export function normalizeNia(raw: string): string {
  return raw.replace(/\s+/g, "").toUpperCase();
}

export function validateNia(nia: string): string | null {
  if (!nia) return "NIA wajib diisi.";
  if (!NIA_PATTERN.test(nia))
    return "NIA 3–40 karakter, hanya huruf, angka, titik (.), strip (-), atau garis bawah (_).";
  return null;
}

/** Normalisasi rumus: huruf besar & tanpa spasi. */
export function normalizeFormat(raw: string): string {
  return raw.replace(/\s+/g, "").toUpperCase();
}

/** Jumlah digit nomor urut pada rumus (null bila tidak ada token URUT). */
export function urutDigits(format: string): number | null {
  const m = /\{URUT:(\d+)\}/.exec(format);
  return m ? Number(m[1]) : null;
}

/** Periksa rumus; mengembalikan pesan kesalahan atau null bila sah. */
export function validateFormat(format: string): string | null {
  if (!format) return "Rumus NIA tidak boleh kosong.";
  const urut = format.match(/\{URUT(?::\d+)?\}/g) ?? [];
  if (urut.length === 0) return "Rumus wajib memuat satu token nomor urut, mis. {URUT:3}.";
  if (urut.length > 1) return "Token nomor urut hanya boleh dipakai sekali.";
  const digits = urutDigits(format);
  if (!digits || digits < 1 || digits > 8) return "Jumlah digit nomor urut harus 1–8, mis. {URUT:3}.";

  for (const m of format.matchAll(TOKEN_RE)) {
    if (m[1] === "URUT") continue;
    if (!SIMPLE_TOKENS.has(m[1]) || m[2] !== undefined) return `Token ${m[0]} tidak dikenal.`;
  }
  const literal = format.replace(TOKEN_RE, "");
  if (/[{}]/.test(literal)) return "Ada kurung kurawal { } yang tidak lengkap.";
  if (!/^[A-Z0-9._-]*$/.test(literal))
    return "Teks tetap hanya boleh huruf, angka, titik (.), strip (-), atau garis bawah (_).";

  const sample = renderNia(format, SAMPLE_PARTS, 10 ** (digits - 1));
  if (typeof sample !== "string") return sample.error;
  if (sample.length > 40) return "Hasil NIA terlalu panjang (maksimal 40 karakter).";
  if (sample.length < 3) return "Hasil NIA terlalu pendek (minimal 3 karakter).";
  return null;
}

/** Bahan penyusun NIA yang diambil dari isian formulir. */
export type NiaParts = {
  angkatan: string;
  /** YYYY-MM-DD */
  tanggalLahir: string;
  jenisKelamin?: string;
  daftar: Date;
};

export const SAMPLE_PARTS: NiaParts = {
  angkatan: "2019",
  tanggalLahir: "2001-08-17",
  jenisKelamin: "Laki-laki",
  // Tanggal tetap (bukan "sekarang") agar aman dipakai saat prerender
  daftar: new Date(2026, 0, 1),
};

export function partsFromValues(values: FieldValues, daftar: Date = new Date()): NiaParts {
  return {
    angkatan: (values.angkatan ?? "").trim(),
    tanggalLahir: (values.tanggalLahir ?? "").trim(),
    jenisKelamin: (values.jenisKelamin ?? "").trim(),
    daftar,
  };
}

export function usesToken(format: string, token: string): boolean {
  return format.includes(`{${token}}`);
}

function tokenValue(name: string, p: NiaParts): string | { error: string } {
  const lahir = /^(\d{4})-(\d{2})-(\d{2})$/.exec(p.tanggalLahir);
  const needLahir = () => ({ error: "Tanggal lahir belum diisi dengan benar." });
  switch (name) {
    case "ANGKATAN":
    case "ANGKATAN2":
      if (!/^\d{4}$/.test(p.angkatan)) return { error: "Tahun angkatan harus 4 digit, mis. 2019." };
      return name === "ANGKATAN" ? p.angkatan : p.angkatan.slice(2);
    case "LAHIR":
      return lahir ? lahir[1] : needLahir();
    case "LAHIR2":
      return lahir ? lahir[1].slice(2) : needLahir();
    case "BLNLAHIR":
      return lahir ? lahir[2] : needLahir();
    case "TGLLAHIR":
      return lahir ? lahir[3] : needLahir();
    case "DAFTAR":
      return String(p.daftar.getFullYear());
    case "DAFTAR2":
      return String(p.daftar.getFullYear()).slice(2);
    case "JK": {
      const jk = (p.jenisKelamin ?? "").trim().toUpperCase();
      if (!jk) return { error: "Jenis kelamin wajib diisi (dipakai pada NIA)." };
      if (jk.startsWith("L")) return "L";
      if (jk.startsWith("P")) return "P";
      return jk[0].replace(/[^A-Z0-9]/g, "X");
    }
  }
  return { error: `Token {${name}} tidak dikenal.` };
}

/**
 * Susun NIA dari rumus. `urut` null menghasilkan awalan dengan penanda "#" di posisi
 * nomor urut (dipakai sebagai kunci penghitung cakupan "prefix").
 */
export function renderNia(format: string, parts: NiaParts, urut: number | null): string | { error: string } {
  let error: string | null = null;
  const out = format.replace(TOKEN_RE, (_m, name: string, digits?: string) => {
    if (name === "URUT") {
      if (urut === null) return "#";
      return String(urut).padStart(Number(digits ?? 4), "0");
    }
    const v = tokenValue(name, parts);
    if (typeof v !== "string") {
      error ??= v.error;
      return "";
    }
    return v;
  });
  return error ? { error } : out;
}

/** ID dokumen penghitung nomor urut sesuai cakupan. */
export function counterKey(cfg: NiaConfig, parts: NiaParts): string | { error: string } {
  if (cfg.scope === "global") return "GLOBAL";
  if (cfg.scope === "angkatan") {
    if (!/^\d{4}$/.test(parts.angkatan)) return { error: "Tahun angkatan harus 4 digit, mis. 2019." };
    return `ANGKATAN-${parts.angkatan}`;
  }
  const prefix = renderNia(cfg.format, parts, null);
  if (typeof prefix !== "string") return prefix;
  return `P-${prefix}`;
}

/** Label kunci penghitung yang mudah dibaca. */
export function counterLabel(key: string): string {
  if (key === "GLOBAL") return "Semua anggota";
  if (key.startsWith("ANGKATAN-")) return `Angkatan ${key.slice(9)}`;
  if (key.startsWith("P-")) return `Awalan ${key.slice(2).replace("#", "####")}`;
  return key;
}

/**
 * Peringatan rumus yang berisiko menghasilkan NIA kembar (mis. cakupan per angkatan
 * tetapi rumus tidak memuat tahun angkatan).
 */
export function formatWarning(cfg: NiaConfig): string | null {
  if (cfg.scope === "angkatan" && !usesToken(cfg.format, "ANGKATAN") && !usesToken(cfg.format, "ANGKATAN2")) {
    return "Nomor urut diulang per angkatan, tetapi rumus tidak memuat {ANGKATAN}. NIA anggota beda angkatan bisa kembar — tambahkan {ANGKATAN} atau pilih cakupan lain.";
  }
  return null;
}
