import type { Metadata } from "next";
import { cacheLife } from "next/cache";

/* Metadata artikel untuk Google Scholar (tag citation_*), diambil di server
 * lewat Firestore REST tanpa login. Aturan Firestore hanya mengizinkan
 * artikel/terbitan yang sudah terbit, jadi draf tidak pernah bocor. */

type Nilai = {
  stringValue?: string;
  integerValue?: string;
  doubleValue?: number;
  booleanValue?: boolean;
  arrayValue?: { values?: Nilai[] };
  mapValue?: { fields?: Record<string, Nilai> };
};

function urai(v: Nilai | undefined): unknown {
  if (!v) return undefined;
  if (v.stringValue !== undefined) return v.stringValue;
  if (v.integerValue !== undefined) return Number(v.integerValue);
  if (v.doubleValue !== undefined) return v.doubleValue;
  if (v.booleanValue !== undefined) return v.booleanValue;
  if (v.arrayValue) return (v.arrayValue.values ?? []).map(urai);
  if (v.mapValue) return uraiMap(v.mapValue.fields);
  return undefined;
}
const uraiMap = (f: Record<string, Nilai> = {}) => Object.fromEntries(Object.entries(f).map(([k, v]) => [k, urai(v)])) as Record<string, unknown>;

async function ambil(path: string): Promise<Record<string, unknown> | null> {
  const pid = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  const key = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
  if (!pid || !key || !/^[\w-]+$/.test(path.split("/").pop() ?? "")) return null;
  try {
    const res = await fetch(`https://firestore.googleapis.com/v1/projects/${pid}/databases/(default)/documents/${path}?key=${key}`, {
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return null;
    const json = (await res.json()) as { fields?: Record<string, Nilai> };
    return uraiMap(json.fields);
  } catch {
    return null;
  }
}

const s = (v: unknown) => (typeof v === "string" ? v.trim() : typeof v === "number" ? String(v) : "");

export async function metadataArtikel(id: string): Promise<Metadata> {
  "use cache";
  cacheLife("minutes");

  const a = await ambil(`jurnal_artikel/${id}`);
  if (!a || a.terbit !== true) return { title: "Artikel" };
  const [t, profil] = await Promise.all([ambil(`jurnal_terbitan/${s(a.terbitanId)}`), ambil("config/jurnal")]);
  const jurnal = s(profil?.nama) || "Journal Sahabat";

  const penulis = (Array.isArray(a.penulis) ? a.penulis : [])
    .map((p) => s((p as Record<string, unknown>)?.nama))
    .filter(Boolean);
  const [awal, akhir] = s(a.halaman)
    .split(/[–—-]/)
    .map((x) => x.trim());
  const tanggal = s(t?.tanggalTerbit).replace(/-/g, "/") || s(t?.tahun);
  const kata = s(a.kataKunci)
    .split(/[;,]/)
    .map((k) => k.trim())
    .filter(Boolean);
  const doi = s(a.doi).replace(/^https?:\/\/(dx\.)?doi\.org\//i, "");
  const abstrak = s(a.abstrak).replace(/\s+/g, " ");

  const other: Record<string, string | string[]> = {
    citation_title: s(a.judul),
    citation_author: penulis,
    citation_journal_title: jurnal,
    citation_publisher: s(profil?.penerbit),
    citation_publication_date: tanggal,
    citation_volume: s(t?.volume),
    citation_issue: s(t?.nomor),
    citation_firstpage: awal ?? "",
    citation_lastpage: akhir ?? "",
    citation_doi: doi,
    citation_pdf_url: s(a.pdf),
    citation_issn: s(profil?.issnOnline) || s(profil?.issnCetak),
    citation_keywords: kata.join("; "),
    citation_language: "id",
    "DC.title": s(a.judul),
    "DC.creator": penulis,
    "DC.type": "Text.Serial.Journal",
  };
  // Buang tag kosong agar tidak ada <meta content="">
  for (const k of Object.keys(other)) if (!other[k] || (Array.isArray(other[k]) && !other[k].length)) delete other[k];

  const judul = s(a.judul) || "Artikel";
  const deskripsi = abstrak.length > 200 ? `${abstrak.slice(0, 197)}…` : abstrak;
  return {
    title: judul,
    description: deskripsi || undefined,
    authors: penulis.map((name) => ({ name })),
    keywords: kata.length ? kata : undefined,
    openGraph: { type: "article", title: judul, description: deskripsi || undefined, authors: penulis },
    other,
  };
}
