"use client";

import { doc, getDoc, serverTimestamp, setDoc } from "firebase/firestore";
import { db } from "./firebase";

/**
 * Struktur kepengurusan — satu dokumen config/struktur.
 * - `inti[0]` adalah pucuk pimpinan (Ketua), sisanya Pengurus Harian.
 * - `bidang` adalah divisi; anggota pertama tiap divisi tampil sebagai koordinator.
 */
export type Pengurus = { id: string; nama: string; foto: string; jabatan: string };
export type Bidang = { id: string; nama: string; deskripsi: string; anggota: Pengurus[] };
export type Struktur = { periode: string; pengantar: string; inti: Pengurus[]; bidang: Bidang[] };

export const DEFAULT_STRUKTUR: Struktur = { periode: "", pengantar: "", inti: [], bidang: [] };

/** Nilai pilihan "divisi" untuk Pengurus Harian pada formulir admin. */
export const DIVISI_INTI = "__inti__";
export const LABEL_INTI = "Pengurus Harian";

export const MAX_PENGURUS = 300;

export const uid = () => Math.random().toString(36).slice(2, 10);

export const newPengurus = (jabatan = ""): Pengurus => ({ id: uid(), nama: "", foto: "", jabatan });
export const newBidang = (nama = ""): Bidang => ({ id: uid(), nama, deskripsi: "", anggota: [newPengurus("Koordinator")] });

const str = (v: unknown, max = 200) => (typeof v === "string" ? v.slice(0, max) : "");

function sanitizeOrang(raw: unknown): Pengurus | null {
  if (!raw || typeof raw !== "object") return null;
  const o = raw as Record<string, unknown>;
  return { id: str(o.id, 40) || uid(), nama: str(o.nama, 120), foto: str(o.foto, 600), jabatan: str(o.jabatan, 120) };
}

function sanitize(raw: unknown): Struktur {
  if (!raw || typeof raw !== "object") return DEFAULT_STRUKTUR;
  const r = raw as Record<string, unknown>;
  const list = (v: unknown) => (Array.isArray(v) ? v.map(sanitizeOrang).filter((x): x is Pengurus => x !== null) : []);
  return {
    periode: str(r.periode, 80),
    pengantar: str(r.pengantar, 600),
    inti: list(r.inti),
    bidang: Array.isArray(r.bidang)
      ? r.bidang
          .filter((b): b is Record<string, unknown> => Boolean(b) && typeof b === "object")
          .map((b) => ({ id: str(b.id, 40) || uid(), nama: str(b.nama, 120), deskripsi: str(b.deskripsi, 300), anggota: list(b.anggota) }))
      : [],
  };
}

export async function getStruktur(): Promise<Struktur> {
  const snap = await getDoc(doc(db(), "config", "struktur"));
  return snap.exists() ? sanitize(snap.data()) : DEFAULT_STRUKTUR;
}

/** Baris kosong (tanpa nama) dibuang saat disimpan. */
export function bersihkan(s: Struktur): Struktur {
  const rapi = (p: Pengurus): Pengurus => ({ ...p, nama: p.nama.trim(), jabatan: p.jabatan.trim() });
  return {
    periode: s.periode.trim(),
    pengantar: s.pengantar.trim(),
    inti: s.inti.map(rapi).filter((p) => p.nama),
    bidang: s.bidang
      .map((b) => ({ ...b, nama: b.nama.trim(), deskripsi: b.deskripsi.trim(), anggota: b.anggota.map(rapi).filter((p) => p.nama) }))
      .filter((b) => b.nama),
  };
}

export async function saveStruktur(s: Struktur): Promise<void> {
  await setDoc(doc(db(), "config", "struktur"), { ...bersihkan(s), updatedAt: serverTimestamp() });
}

export const jumlahPengurus = (s: Struktur) => s.inti.length + s.bidang.reduce((n, b) => n + b.anggota.length, 0);

export const urlsStruktur = (s: Struktur) =>
  [...s.inti, ...s.bidang.flatMap((b) => b.anggota)].map((p) => p.foto).filter(Boolean);

/** Inisial untuk foto kosong, mis. "Muhammad Fulan" → "MF". */
export const inisial = (nama: string) =>
  nama
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase() || "?";
