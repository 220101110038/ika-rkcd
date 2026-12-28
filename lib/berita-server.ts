import type { Metadata } from "next";
import { cacheLife, cacheTag } from "next/cache";
import { BERITA_KATEGORI, BERITA_STATUS, excerpt, tagList, type BeritaKategori, type BeritaServer, type BeritaStatus } from "./berita";
import { ORG_FULL } from "./defaults";
import { SITE_URL } from "./site";

export type { BeritaServer };

/* Berita yang sudah terbit, diambil di server lewat Firestore REST tanpa login.
 * Aturan Firestore menolak dokumen yang belum terbit, jadi draf tidak pernah bocor.
 * Tanggal dikirim sebagai string ISO agar hasilnya dapat di-cache ("use cache"). */

type Nilai = { stringValue?: string; timestampValue?: string };

function dariFields(id: string, f: Record<string, Nilai>): BeritaServer | null {
  const s = (k: string) => f[k]?.stringValue ?? "";
  const t = (k: string) => f[k]?.timestampValue ?? null;
  if (s("status") !== "Terbit") return null;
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
    status: (BERITA_STATUS as readonly string[]).includes(s("status")) ? (s("status") as BeritaStatus) : "Terbit",
    catatan: "",
    createdAt: t("createdAt"),
    updatedAt: t("updatedAt"),
    terbitAt: t("terbitAt"),
  };
}

function kredensial() {
  const pid = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  const key = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
  return pid && key ? { base: `https://firestore.googleapis.com/v1/projects/${pid}/databases/(default)/documents`, key } : null;
}

export async function ambilBeritaServer(id: string): Promise<BeritaServer | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag(`berita-${id}`);

  const k = kredensial();
  if (!k || !/^[a-z0-9-]{3,120}$/.test(id)) return null;
  try {
    const res = await fetch(`${k.base}/berita/${id}?key=${k.key}`, { signal: AbortSignal.timeout(5000) });
    if (!res.ok) return null;
    return dariFields(id, ((await res.json()) as { fields?: Record<string, Nilai> }).fields ?? {});
  } catch {
    return null;
  }
}

/** Semua berita terbit, terbaru dahulu. `null` bila gagal (klien lalu mengambil sendiri). */
export async function daftarBeritaServer(): Promise<BeritaServer[] | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag("berita");

  const k = kredensial();
  if (!k) return null;
  try {
    const res = await fetch(`${k.base}:runQuery?key=${k.key}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        structuredQuery: {
          from: [{ collectionId: "berita" }],
          where: { fieldFilter: { field: { fieldPath: "status" }, op: "EQUAL", value: { stringValue: "Terbit" } } },
        },
      }),
      signal: AbortSignal.timeout(6000),
    });
    if (!res.ok) return null;
    const rows = (await res.json()) as { document?: { name: string; fields?: Record<string, Nilai> } }[];
    const out = rows
      .map((r) => r.document && dariFields(r.document.name.split("/").pop() ?? "", r.document.fields ?? {}))
      .filter((b): b is BeritaServer => !!b);
    const waktu = (b: BeritaServer) => Date.parse(b.terbitAt ?? b.createdAt ?? "") || 0;
    return out.sort((a, b) => waktu(b) - waktu(a));
  } catch {
    return null;
  }
}

export function deskripsiBerita(b: Pick<BeritaServer, "ringkasan" | "konten">): string {
  return (b.ringkasan || excerpt(b.konten, 180)).replace(/\s+/g, " ").trim();
}

export async function metadataBerita(id: string): Promise<Metadata> {
  const b = await ambilBeritaServer(id);
  if (!b) return { title: "Berita", robots: { index: false } };
  const url = `${SITE_URL}/berita/${id}`;
  const description = deskripsiBerita(b);
  const tags = tagList(b.tag);
  // Gambar pratinjau (opengraph-image / twitter-image) dipasang otomatis oleh berkas di folder rute
  return {
    title: b.judul,
    description,
    keywords: tags,
    authors: [{ name: b.penulis }],
    alternates: { canonical: url },
    openGraph: {
      type: "article",
      url,
      title: b.judul,
      description,
      siteName: ORG_FULL,
      locale: "id_ID",
      publishedTime: b.terbitAt ?? b.createdAt ?? undefined,
      modifiedTime: b.updatedAt ?? undefined,
      authors: [b.penulis],
      section: b.kategori,
      tags,
    },
    twitter: { card: "summary_large_image", title: b.judul, description },
  };
}

/** Data terstruktur NewsArticle untuk Google (hasil pencarian & Google News). */
export function jsonLdBerita(b: BeritaServer): string {
  const url = `${SITE_URL}/berita/${b.id}`;
  const data = {
    "@context": "https://schema.org",
    "@type": b.kategori === "Opini" ? "OpinionNewsArticle" : "NewsArticle",
    headline: b.judul.slice(0, 110),
    description: deskripsiBerita(b),
    image: [
      /^https:\/\/res\.cloudinary\.com\//.test(b.cover)
        ? b.cover.replace("/image/upload/", "/image/upload/f_jpg,q_auto,c_fill,g_auto,w_1200,h_675/")
        : /^https:/.test(b.cover)
          ? b.cover
          : `${SITE_URL}/Logo%20IKA-PMII.png`,
    ],
    datePublished: b.terbitAt ?? b.createdAt ?? undefined,
    dateModified: b.updatedAt ?? b.terbitAt ?? undefined,
    author: [{ "@type": "Person", name: b.penulis }],
    publisher: { "@type": "Organization", name: ORG_FULL, logo: { "@type": "ImageObject", url: `${SITE_URL}/Logo%20IKA-PMII.png` } },
    mainEntityOfPage: url,
    articleSection: b.kategori,
    keywords: tagList(b.tag).join(", ") || undefined,
    inLanguage: "id-ID",
  };
  // Cegah "</script>" di dalam teks memutus tag skrip
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
