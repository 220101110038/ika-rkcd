import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { ambilBeritaServer, type BeritaServer } from "@/lib/berita-server";

/* Kartu pratinjau 1200×630 untuk WhatsApp, Facebook, X, Telegram:
 * foto sampul + judul, kategori, penulis, dan logo organisasi. */

export const alt = "Berita IKA-PMII Rayon KAWAH";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const NAVY = "#0b1647";
const GOLD = "#e3b300";

const logoIka = `data:image/png;base64,${await readFile(join(process.cwd(), "public/Logo IKA-PMII.png"), "base64")}`;
const logoPmii = `data:image/png;base64,${await readFile(join(process.cwd(), "public/Logo PMII.png"), "base64")}`;

/** TTF dari Google Fonts (Satori tidak membaca WOFF2). Gagal → font bawaan. */
async function font(family: string, weight: number): Promise<ArrayBuffer | null> {
  try {
    const css = await fetch(`https://fonts.googleapis.com/css2?family=${family}:wght@${weight}`, {
      headers: { "User-Agent": "Mozilla/4.0" },
      signal: AbortSignal.timeout(4000),
    }).then((r) => r.text());
    const url = css.match(/src: url\((.+?)\) format\('(?:truetype|opentype)'\)/)?.[1];
    if (!url) return null;
    return await fetch(url, { signal: AbortSignal.timeout(4000) }).then((r) => r.arrayBuffer());
  } catch {
    return null;
  }
}

/** Sampul sebagai data URL (JPG/PNG) agar Satori tidak gagal karena format WebP/AVIF. */
async function sampul(cover: string): Promise<string | null> {
  if (!cover) return null;
  if (/^data:image\/(png|jpe?g);base64,/i.test(cover)) return cover;
  if (!/^https:/i.test(cover)) return null;
  const src = /^https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\//.test(cover)
    ? cover.replace("/image/upload/", "/image/upload/f_jpg,q_80,c_fill,g_auto,w_1200,h_630/")
    : cover;
  try {
    const res = await fetch(src, { signal: AbortSignal.timeout(5000) });
    const type = res.headers.get("content-type") ?? "";
    if (!res.ok || !/image\/(jpeg|png)/.test(type)) return null;
    return `data:${type};base64,${Buffer.from(await res.arrayBuffer()).toString("base64")}`;
  } catch {
    return null;
  }
}

function tanggal(iso: string | null): string {
  if (!iso) return "";
  return new Date(iso).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Jakarta" });
}

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return kartuBerita(await ambilBeritaServer(id));
}

type DataKartu = Pick<BeritaServer, "judul" | "kategori" | "penulis" | "cover" | "terbitAt" | "createdAt">;

export async function kartuBerita(b: DataKartu | null) {
  const [serif, sans, sansBold, foto] = await Promise.all([
    font("Fraunces", 600),
    font("Plus+Jakarta+Sans", 500),
    font("Plus+Jakarta+Sans", 700),
    sampul(b?.cover ?? ""),
  ]);

  const judul = b?.judul ?? "Kabar keluarga besar Alumni & Kader Rayon KAWAH";
  const besar = judul.length > 95 ? 46 : judul.length > 60 ? 54 : 64;
  const fonts = [
    serif && { name: "Fraunces", data: serif, weight: 600 as const, style: "normal" as const },
    sans && { name: "Jakarta", data: sans, weight: 500 as const, style: "normal" as const },
    sansBold && { name: "Jakarta", data: sansBold, weight: 700 as const, style: "normal" as const },
  ].filter((f): f is NonNullable<typeof f> => !!f);

  return new ImageResponse(
    (
      <div style={{ display: "flex", width: "100%", height: "100%", position: "relative", background: NAVY, fontFamily: "Jakarta" }}>
        {foto ? (
          // eslint-disable-next-line @next/next/no-img-element -- Satori hanya mengenal <img>
          <img src={foto} alt="" width={1200} height={630} style={{ position: "absolute", top: 0, left: 0, width: 1200, height: 630, objectFit: "cover" }} />
        ) : (
          <svg width="1200" height="630" viewBox="0 0 400 210" preserveAspectRatio="none" style={{ position: "absolute", top: 0, left: 0 }}>
            <path d="M0 210V150L60 120L130 146L210 98L280 126L340 90L400 116V210Z" fill="#12409f" />
            <path d="M0 210V176L80 154L170 170L250 148L330 166L400 152V210Z" fill="#0a72dc" />
          </svg>
        )}
        {/* Gradasi agar teks selalu terbaca di atas foto apa pun */}
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            width: 1200,
            height: 630,
            display: "flex",
            background: foto
              ? "linear-gradient(90deg, rgba(7,15,51,0.96) 0%, rgba(7,15,51,0.86) 48%, rgba(7,15,51,0.35) 100%)"
              : "linear-gradient(180deg, rgba(7,15,51,0.2) 0%, rgba(7,15,51,0.75) 100%)",
          }}
        />

        <div style={{ position: "relative", display: "flex", flexDirection: "column", width: "100%", height: "100%", padding: "56px 64px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            {/* eslint-disable-next-line @next/next/no-img-element -- Satori hanya mengenal <img> */}
            <img src={logoPmii} alt="" width={52} height={52} style={{ objectFit: "contain" }} />
            {/* eslint-disable-next-line @next/next/no-img-element -- Satori hanya mengenal <img> */}
            <img src={logoIka} alt="" width={56} height={56} style={{ objectFit: "contain" }} />
            <div style={{ display: "flex", flexDirection: "column", marginLeft: 4 }}>
              <span style={{ color: "#fff", fontSize: 24, fontWeight: 700 }}>IKA-PMII Rayon KAWAH</span>
              <span style={{ color: "rgba(255,255,255,0.65)", fontSize: 17, fontWeight: 500 }}>Chondrodimuko · Berita</span>
            </div>
          </div>

          <div style={{ display: "flex", flexDirection: "column", marginTop: "auto", maxWidth: foto ? 820 : 1000 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
              <span style={{ width: 40, height: 3, background: GOLD }} />
              <span style={{ color: GOLD, fontSize: 20, fontWeight: 700, letterSpacing: 4, textTransform: "uppercase" }}>
                {b?.kategori ?? "Berita"}
              </span>
            </div>
            <div
              style={{
                marginTop: 18,
                color: "#fff",
                fontFamily: "Fraunces",
                fontSize: besar,
                fontWeight: 600,
                lineHeight: 1.12,
                letterSpacing: -0.5,
                display: "-webkit-box",
                WebkitLineClamp: 4,
                WebkitBoxOrient: "vertical",
                overflow: "hidden",
              }}
            >
              {judul}
            </div>
            {b && (
              <div style={{ display: "flex", marginTop: 26, color: "rgba(255,255,255,0.75)", fontSize: 22, fontWeight: 500 }}>
                <span style={{ color: "#fff", fontWeight: 700 }}>{b.penulis}</span>
                {tanggal(b.terbitAt ?? b.createdAt) && <span style={{ margin: "0 12px" }}>·</span>}
                <span>{tanggal(b.terbitAt ?? b.createdAt)}</span>
              </div>
            )}
          </div>
        </div>
        <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 8, background: GOLD, display: "flex" }} />
      </div>
    ),
    { ...size, fonts: fonts.length ? fonts : undefined },
  );
}
