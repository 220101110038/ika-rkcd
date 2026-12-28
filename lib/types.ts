export type FieldType =
  | "text"
  | "textarea"
  | "number"
  | "tel"
  | "email"
  | "date"
  | "year"
  | "select"
  | "radio"
  | "image";

export type FormField = {
  id: string;
  label: string;
  type: FieldType;
  required: boolean;
  placeholder?: string;
  helpText?: string;
  options?: string[];
  /** Ditampilkan pada hasil Cek Data publik */
  showInSearch?: boolean;
  /** Kolom inti (dipakai rumus NIA / KTA) tidak dapat dihapus */
  locked?: boolean;
};

export type FieldValues = Record<string, string>;

/**
 * Cakupan nomor urut:
 * - angkatan: nomor urut dimulai dari 1 lagi di setiap tahun angkatan
 * - prefix: nomor urut terpisah untuk setiap kombinasi awalan NIA (mis. angkatan + tahun lahir)
 * - global: satu nomor urut berjalan untuk semua anggota
 */
export type NiaScope = "angkatan" | "prefix" | "global";

export type NiaConfig = {
  /** Contoh: "{ANGKATAN}{LAHIR}{URUT:3}" */
  format: string;
  scope: NiaScope;
};

export type SiteSettings = {
  namaOrganisasi: string;
  tagline: string;
  deskripsi: string;
  formOpen: boolean;
  /** Pengunjung boleh mengirim tulisan untuk ditinjau redaktur */
  beritaOpen: boolean;
  pesanFormTutup: string;
  pesanSukses: string;
  kontakNama: string;
  kontakWa: string;
  alamat: string;
  instagram: string;
  /** Pengaturan kartu (KTA) */
  ktaJudul: string;
  /** Alamat sekretariat yang tercetak di kepala kartu */
  ktaAlamat: string;
  ktaTujuanJudul: string;
  ktaTujuan: string;
  ktaKetua: string;
  ktaJabatanKetua: string;
  ktaSekretaris: string;
  ktaJabatanSekretaris: string;
  /** Satu ketentuan per baris (sisi belakang) */
  ktaKetentuan: string;
  siteUrl: string;
};

export const STATUS_LIST = ["Menunggu Verifikasi", "Terverifikasi", "Nonaktif"] as const;
export type StatusAnggota = (typeof STATUS_LIST)[number];

export type Anggota = {
  /** ID dokumen Firestore (acak, tidak berubah walau NIA berubah) */
  id: string;
  nia: string;
  /** Nomor urut yang dipakai pada NIA */
  urut: number;
  /** Kunci penghitung nomor urut (lihat koleksi `counters`) */
  kunciUrut: string;
  nama: string;
  data: FieldValues;
  status: StatusAnggota;
  diverifikasi: Date | null;
  createdAt: Date | null;
  updatedAt: Date | null;
};

export type PublicAnggota = {
  nia: string;
  nama: string;
  status: StatusAnggota;
  data: FieldValues;
  diverifikasi: Date | null;
  updatedAt: Date | null;
};

export type Statistik = {
  total: number;
  terverifikasi: number;
  angkatan: number;
  perAngkatan: Record<string, number>;
  /** Nama anggota (tanpa NIA) per angkatan, untuk grafik beranda. */
  namaPerAngkatan: Record<string, string[]>;
  updatedAt: Date | null;
};

export type Counter = { key: string; n: number; last: string };
