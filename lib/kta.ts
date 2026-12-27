import { formatTanggal } from "./format";
import type { PublicAnggota } from "./types";

export type IsiKartu = {
  nia: string;
  nama: string;
  ttl: string;
  alamat: string;
  angkatan: string;
  kategori: string;
  foto: string;
  /** Tanggal terbit (tanggal diverifikasi) */
  terbit: string;
};

export function isiKartu(a: PublicAnggota): IsiKartu {
  const tempat = (a.data.tempatLahir ?? "").trim();
  const tgl = formatTanggal(a.data.tanggalLahir);
  return {
    nia: a.nia,
    nama: a.nama,
    ttl: [tempat, tgl].filter(Boolean).join(", "),
    alamat: (a.data.alamat ?? "").trim(),
    angkatan: a.data.angkatan ?? "",
    kategori: a.data.kategori ?? "",
    foto: a.data.foto ?? "",
    terbit: a.status === "Terverifikasi" ? formatTanggal(a.diverifikasi ?? a.updatedAt) : "",
  };
}

/** Isi QR code: tautan pendek ke halaman Cek Data. */
export function qrValue(nia: string, origin: string): string {
  return `${origin.replace(/\/+$/, "")}/k/${encodeURIComponent(nia)}`;
}
