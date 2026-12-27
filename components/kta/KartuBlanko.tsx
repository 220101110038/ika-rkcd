"use client";

/* eslint-disable @next/next/no-img-element -- blanko, pas foto, TTD & stempel dari Cloudinary (harus ikut diekspor ke PDF) */
import { Arimo } from "next/font/google";
import { useLayoutEffect, useRef, type CSSProperties } from "react";
import { ELEMEN_INFO, ELEMEN_KEYS, type BlankoKartu, type ElemenKartu, type ElemenKey, type Sisi } from "@/lib/blanko";
import { gambarUrl, pasFotoUrl } from "@/lib/cloudinary";
import type { IsiKartu } from "@/lib/kta";
import QrCode from "./QrCode";

/** Arimo: cadangan Arial dengan ukuran huruf identik, untuk perangkat tanpa Arial (mis. Android). */
const arimo = Arimo({ subsets: ["latin"], weight: ["400", "700"], display: "swap" });

const FONT = {
  sans: `Arial, ${arimo.style.fontFamily}, Helvetica, sans-serif`,
  condensed: "var(--font-oswald), 'Oswald', 'Arial Narrow', sans-serif",
} as const;

const JUSTIFY = { left: "flex-start", center: "center", right: "flex-end" } as const;

/** Posisi elemen dalam persen kartu. */
export function boxStyle(e: Pick<ElemenKartu, "x" | "y" | "w" | "h">): CSSProperties {
  return { left: `${e.x}%`, top: `${e.y}%`, width: `${e.w}%`, height: `${e.h}%` };
}

/** Teks isian kartu untuk tiap elemen teks. */
export function teksElemen(k: ElemenKey, isi: IsiKartu, b: BlankoKartu): string {
  switch (k) {
    case "nia":
    case "nama":
    case "ttl":
    case "alamat":
    case "angkatan":
      return isi[k];
    case "tanggal":
      return isi.terbit ? [b.kotaTerbit.trim(), isi.terbit].filter(Boolean).join(", ") : "";
    case "namaKetua":
      return b.namaKetua;
    case "namaSekretaris":
      return b.namaSekretaris;
    default:
      return "";
  }
}

/**
 * Isi satu sisi kartu di atas gambar blanko; tiap isian diletakkan sesuai posisi yang diatur admin.
 * Harus berada di dalam elemen `@container` selebar kartu (ukuran huruf memakai cqw).
 */
export default function KartuBlanko({
  blanko,
  sisi,
  isi,
  qr,
  placeholder,
}: {
  blanko: BlankoKartu;
  sisi: Sisi;
  isi: IsiKartu;
  /** Isi QR code (tautan Cek KTA) */
  qr: string;
  /** Tampilkan contoh isian bila gambar kosong (dipakai editor) */
  placeholder?: boolean;
}) {
  const latar = sisi === "depan" ? blanko.depan : blanko.belakang;

  return (
    <>
      {latar ? (
        <img
          src={gambarUrl(latar, 1600)}
          data-hd={gambarUrl(latar, 3000, true)}
          alt=""
          draggable={false}
          className="pointer-events-none absolute inset-0 -z-10 h-full w-full object-fill select-none"
        />
      ) : (
        <div className="absolute inset-0 -z-10 flex items-center justify-center bg-paper text-[2.4cqw] font-semibold text-ink/35">
          Blanko {sisi} belum diunggah
        </div>
      )}

      {ELEMEN_KEYS.map((k) => {
        const e = blanko.elemen[k];
        if (!e.tampil || e.sisi !== sisi) return null;
        const tipe = ELEMEN_INFO[k].tipe;

        if (tipe === "foto") {
          return (
            <div key={k} className="absolute overflow-hidden" style={boxStyle(e)}>
              {isi.foto ? (
                <img
                  src={pasFotoUrl(isi.foto, 400)}
                  data-hd={pasFotoUrl(isi.foto, 1000, true)}
                  alt={`Pas foto ${isi.nama}`}
                  draggable={false}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-ink/10 text-[2cqw] font-semibold text-ink/45">
                  Foto 3 × 4
                </div>
              )}
            </div>
          );
        }

        if (tipe === "ttd" || tipe === "stempel") {
          const src = k === "ttdKetua" ? blanko.ttdKetua : k === "ttdSekretaris" ? blanko.ttdSekretaris : blanko.stempel;
          if (!src && !placeholder) return null;
          const style: CSSProperties = {
            ...boxStyle(e),
            justifyContent: JUSTIFY[e.rata],
            opacity: e.opasitas / 100,
            transform: e.putar ? `rotate(${e.putar}deg)` : undefined,
          };
          return (
            <div key={k} className="absolute flex items-center" style={style}>
              {src ? (
                <img
                  src={gambarUrl(src, 800)}
                  data-hd={gambarUrl(src, 1400, true, true)}
                  alt={ELEMEN_INFO[k].label}
                  draggable={false}
                  className="h-full w-full object-contain"
                  style={{ objectPosition: e.rata }}
                />
              ) : tipe === "stempel" ? (
                <span className="flex h-full w-full items-center justify-center rounded-full border-[0.3cqw] border-dashed border-ink/30 text-[1.6cqw] text-ink/40 italic">
                  stempel
                </span>
              ) : (
                <span className="w-full text-center text-[1.8cqw] text-ink/35 italic">tanda tangan</span>
              )}
            </div>
          );
        }

        if (tipe === "qr") {
          if (!qr) return null;
          return (
            <div key={k} className="absolute bg-white" style={{ ...boxStyle(e), padding: "0.35cqw" }}>
              <QrCode value={qr} className="block h-full w-full" label={`QR cek KTA ${isi.nama}`} />
            </div>
          );
        }

        const text = teksElemen(k, isi, blanko) || (placeholder ? ELEMEN_INFO[k].label : "");
        if (!text) return null;
        return <TeksPas key={k} e={e} text={text} />;
      })}
    </>
  );
}

/** Teks yang otomatis mengecil (maks. hingga 45 %) agar muat di kotaknya, tanpa terpotong. */
function TeksPas({ e, text }: { e: ElemenKartu; text: string }) {
  const box = useRef<HTMLDivElement>(null);
  const span = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const b = box.current;
    const sp = span.current;
    if (!b || !sp) return;
    const fit = () => {
      let scale = 1;
      sp.style.fontSize = `${e.ukuran}cqw`;
      while (scale > 0.45 && (sp.scrollHeight > b.clientHeight + 0.5 || sp.scrollWidth > b.clientWidth + 0.5)) {
        scale -= 0.04;
        sp.style.fontSize = `${e.ukuran * scale}cqw`;
      }
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(b);
    return () => ro.disconnect();
  }, [text, e.ukuran, e.w, e.h, e.tebal, e.kapital, e.font]);

  return (
    <div
      ref={box}
      className="absolute flex items-center overflow-hidden"
      style={{
        ...boxStyle(e),
        justifyContent: JUSTIFY[e.rata],
        color: e.warna,
        fontFamily: FONT[e.font],
        fontWeight: e.tebal ? 700 : 400,
        textTransform: e.kapital ? "uppercase" : undefined,
        textAlign: e.rata,
        lineHeight: 1.15,
      }}
    >
      <span ref={span} className="max-w-full break-words" style={{ fontSize: `${e.ukuran}cqw` }}>
        {text}
      </span>
    </div>
  );
}
