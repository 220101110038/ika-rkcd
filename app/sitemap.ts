import type { MetadataRoute } from "next";
import { cacheLife } from "next/cache";
import { SITE_URL } from "@/lib/site";

/* Peta situs untuk Google Search Console: halaman tetap + berita, artikel,
 * dan terbitan jurnal yang sudah terbit (diambil lewat Firestore REST tanpa
 * login; aturan Firestore hanya mengizinkan dokumen yang sudah terbit). */

const STATIS: { path: string; freq: "daily" | "weekly" | "monthly"; priority: number }[] = [
  { path: "", freq: "daily", priority: 1 },
  { path: "/berita", freq: "daily", priority: 0.9 },
  { path: "/jurnal", freq: "weekly", priority: 0.9 },
  { path: "/daftar", freq: "monthly", priority: 0.8 },
  { path: "/cek-data", freq: "monthly", priority: 0.8 },
  { path: "/struktur", freq: "monthly", priority: 0.7 },
  { path: "/pemilihan", freq: "weekly", priority: 0.6 },
  { path: "/berita/kirim", freq: "monthly", priority: 0.4 },
  { path: "/jurnal/arsip", freq: "weekly", priority: 0.7 },
  { path: "/jurnal/tentang", freq: "monthly", priority: 0.5 },
  { path: "/jurnal/redaksi", freq: "monthly", priority: 0.5 },
  { path: "/jurnal/pedoman", freq: "monthly", priority: 0.5 },
  { path: "/jurnal/kirim", freq: "monthly", priority: 0.4 },
  { path: "/jurnal/penulis", freq: "weekly", priority: 0.4 },
  { path: "/jurnal/statistik", freq: "weekly", priority: 0.3 },
  { path: "/jurnal/kontak", freq: "monthly", priority: 0.3 },
];

type Hasil = { id: string; diubah?: Date };

async function terbit(koleksi: string, field: string, nilai: { stringValue: string } | { booleanValue: boolean }): Promise<Hasil[]> {
  "use cache";
  cacheLife("hours");

  const pid = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  const key = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
  if (!pid || !key) return [];
  try {
    const res = await fetch(`https://firestore.googleapis.com/v1/projects/${pid}/databases/(default)/documents:runQuery?key=${key}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        structuredQuery: {
          from: [{ collectionId: koleksi }],
          where: { fieldFilter: { field: { fieldPath: field }, op: "EQUAL", value: nilai } },
          select: { fields: [{ fieldPath: field }] },
          limit: 5000,
        },
      }),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return [];
    const rows = (await res.json()) as { document?: { name: string; updateTime?: string } }[];
    return rows
      .filter((r) => r.document)
      .map((r) => ({
        id: r.document!.name.split("/").pop()!,
        diubah: r.document!.updateTime ? new Date(r.document!.updateTime) : undefined,
      }));
  } catch {
    return [];
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [berita, artikel, terbitan] = await Promise.all([
    terbit("berita", "status", { stringValue: "Terbit" }),
    terbit("jurnal_artikel", "terbit", { booleanValue: true }),
    terbit("jurnal_terbitan", "terbit", { booleanValue: true }),
  ]);

  const dinamis = (prefix: string, list: Hasil[], priority: number): MetadataRoute.Sitemap =>
    list.map((d) => ({
      url: `${SITE_URL}${prefix}/${encodeURIComponent(d.id)}`,
      lastModified: d.diubah,
      changeFrequency: "monthly",
      priority,
    }));

  return [
    ...STATIS.map((s) => ({ url: `${SITE_URL}${s.path}`, changeFrequency: s.freq, priority: s.priority })),
    ...dinamis("/berita", berita, 0.7),
    ...dinamis("/jurnal/artikel", artikel, 0.8),
    ...dinamis("/jurnal/terbitan", terbitan, 0.6),
  ];
}
