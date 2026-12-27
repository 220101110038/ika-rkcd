import type { FormField, SiteSettings } from "./types";

export const ORG_SHORT = "IKA-PMII Rayon KAWAH";
export const ORG_FULL = 'IKA-PMII Rayon "KAWAH" Chondrodimuko';

export const DEFAULT_SETTINGS: SiteSettings = {
  namaOrganisasi: ORG_FULL,
  tagline: "Satu Jejak, Satu Nomor, Satu Keluarga Besar.",
  deskripsi:
    'Pusat database Alumni & Kader Ikatan Keluarga Alumni PMII Rayon "KAWAH" Chondrodimuko. Daftarkan diri Anda, dapatkan Nomor Induk Anggota (NIA) otomatis, dan cek Kartu Tanda Anggota (KTA) digital kapan saja.',
  formOpen: true,
  beritaOpen: true,
  pesanFormTutup: "Pendataan anggota sedang ditutup sementara. Silakan hubungi pengurus untuk informasi lebih lanjut.",
  pesanSukses:
    "Data Anda berhasil tersimpan dan sedang menunggu verifikasi pengurus. Simpan NIA Anda untuk mengecek KTA digital.",
  kontakNama: "",
  kontakWa: "",
  alamat: "",
  instagram: "",
  ktaJudul: "Kartu Tanda Anggota",
  ktaAlamat: "Jl. Raya Candi V, Karangbesuki, Kec. Sukun, Kota Malang",
  ktaTujuanJudul: "Tujuan PMII",
  ktaTujuan:
    "Terbentuknya pribadi muslim Indonesia yang bertakwa kepada Allah SWT, berbudi luhur, berilmu, cakap dan bertanggung jawab dalam mengamalkan ilmunya serta komitmen memperjuangkan cita-cita kemerdekaan Indonesia",
  ktaKetua: "",
  ktaJabatanKetua: "Ketua",
  ktaSekretaris: "",
  ktaJabatanSekretaris: "Sekretaris",
  ktaKetentuan: [
    "Kartu ini adalah identitas keanggotaan resmi IKA-PMII Rayon “KAWAH” Chondrodimuko.",
    "Kartu ini dapat digunakan dalam acara-acara resmi organisasi.",
    "Jika kartu ini hilang, harap menghubungi Sekretaris IKA-PMII Rayon.",
    "Penyalahgunaan kartu ini akan dikenakan sanksi organisasi.",
  ].join("\n"),
  siteUrl: "",
};

/** Kolom bawaan formulir pendataan. Kolom `locked` dipakai rumus NIA / KTA. */
export const DEFAULT_FIELDS: FormField[] = [
  { id: "nama", label: "Nama Lengkap", type: "text", required: true, locked: true, placeholder: "Sesuai KTP" },
  {
    id: "angkatan",
    label: "Tahun Angkatan (MAPABA)",
    type: "year",
    required: true,
    locked: true,
    showInSearch: true,
  },
  { id: "tempatLahir", label: "Tempat Lahir", type: "text", required: true, locked: true },
  { id: "tanggalLahir", label: "Tanggal Lahir", type: "date", required: true, locked: true },
  {
    id: "jenisKelamin",
    label: "Jenis Kelamin",
    type: "radio",
    required: true,
    locked: true,
    options: ["Laki-laki", "Perempuan"],
  },
  {
    id: "foto",
    label: "Pas Foto",
    type: "image",
    required: true,
    locked: true,
    helpText: "Foto formal tampak depan, latar polos. Dipakai pada KTA.",
    showInSearch: true,
  },
  {
    id: "prodi",
    label: "Program Studi",
    type: "select",
    required: false,
    showInSearch: true,
    // Contoh awal — daftar pilihan diatur pengurus di Panel → Formulir
    options: [
      "Matematika",
      "Fisika",
      "Kimia",
      "Biologi",
      "Teknik Informatika",
      "Teknik Arsitektur",
      "Perpustakaan dan Ilmu Informasi",
      "Lainnya",
    ],
  },
  { id: "noWa", label: "Nomor WhatsApp", type: "tel", required: true, placeholder: "081234567890" },
  { id: "email", label: "Email", type: "email", required: false },
  { id: "pekerjaan", label: "Pekerjaan / Instansi", type: "text", required: false, showInSearch: true },
  { id: "domisili", label: "Domisili (Kota/Kabupaten)", type: "text", required: false, showInSearch: true },
  {
    id: "alamat",
    label: "Alamat Lengkap",
    type: "textarea",
    required: true,
    locked: true,
    helpText: "Tercetak pada KTA dan terlihat di halaman Cek Data.",
  },
];

export const CORE_IDS = new Set(DEFAULT_FIELDS.filter((f) => f.locked).map((f) => f.id));

/** Kolom yang selalu disalin ke data publik karena dipakai KTA. */
export const KTA_IDS = new Set(["angkatan", "tempatLahir", "tanggalLahir", "alamat", "foto"]);

export const MIN_ANGKATAN = 1960;

/** Keanggotaan khusus alumni: tidak ditanyakan di formulir, disimpan otomatis. */
export const KATEGORI_ANGGOTA = "Alumni";

/** Kolom lama yang sudah tidak dipakai (dibuang dari susunan formulir tersimpan). */
export const RETIRED_FIELD_IDS = new Set(["kategori"]);
