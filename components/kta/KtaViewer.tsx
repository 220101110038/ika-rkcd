"use client";

import { useMemo, useRef, useState } from "react";
import { IconCopy, IconDownload, IconFlip, IconImage, Spinner } from "@/components/icons";
import { pilihBlanko } from "@/lib/blanko";
import { useDaftarBlanko, useSiteSettings } from "@/lib/hooks";
import type { PublicAnggota } from "@/lib/types";
import KartuAnggota from "./KartuAnggota";

/** KTA + tombol balik kartu, unduh PDF/JPG, dan salin NIA. */
export default function KtaViewer({
  data,
  allowDownload,
}: {
  data: PublicAnggota;
  /** Default: hanya bila sudah terverifikasi */
  allowDownload?: boolean;
}) {
  const settings = useSiteSettings();
  const daftarBlanko = useDaftarBlanko();
  const blanko = useMemo(
    () => (daftarBlanko ? pilihBlanko(daftarBlanko.daftar, data.data.angkatan ?? "") : null),
    [daftarBlanko, data.data.angkatan],
  );
  const [flipped, setFlipped] = useState(false);
  const [busy, setBusy] = useState<"" | "pdf" | "jpg">("");
  const [msg, setMsg] = useState<string | null>(null);
  const frontRef = useRef<HTMLDivElement>(null);
  const backRef = useRef<HTMLDivElement>(null);
  const canDownload = allowDownload ?? data.status === "Terverifikasi";
  const origin = (settings.siteUrl || (typeof window !== "undefined" ? window.location.origin : "")).replace(/\/+$/, "");
  const safe = `${data.nia}-${data.nama}`.replace(/[^a-z0-9-]+/gi, "-").replace(/-+/g, "-");

  const run = async (kind: "pdf" | "jpg") => {
    if (!daftarBlanko || !frontRef.current || !backRef.current) return;
    setBusy(kind);
    setMsg(null);
    try {
      const m = await import("@/lib/kta-pdf");
      if (kind === "pdf") await m.downloadKartuPdf([frontRef.current, backRef.current], `KTA-${safe}.pdf`);
      else await m.downloadKartuImage(flipped ? backRef.current : frontRef.current, `KTA-${safe}-${flipped ? "belakang" : "depan"}.jpg`);
    } catch {
      setMsg("Gagal membuat berkas. Periksa koneksi lalu coba lagi.");
    } finally {
      setBusy("");
    }
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(data.nia);
      setMsg("NIA disalin ke papan klip.");
    } catch {
      setMsg(null);
    }
  };

  return (
    <div className="space-y-5">
      {/* Klik kartu untuk membalik (tombol "Balik Kartu" di bawah untuk papan ketik) */}
      <div onClick={() => setFlipped((f) => !f)} className="cursor-pointer">
        {daftarBlanko ? (
          <KartuAnggota
            data={data}
            settings={settings}
            origin={origin}
            flipped={flipped}
            frontRef={frontRef}
            backRef={backRef}
            blanko={blanko}
          />
        ) : (
          // Tunggu blanko dimuat agar desain bawaan tidak sempat berkedip
          <div className="mx-auto aspect-[1378/868] w-full max-w-[560px] animate-pulse rounded-xl bg-ink/[0.06]" />
        )}
      </div>

      <div className="flex flex-wrap items-center justify-center gap-2">
        <button type="button" className="btn-outline" onClick={() => setFlipped((f) => !f)}>
          <IconFlip /> Balik Kartu
        </button>
        <button type="button" className="btn-outline" onClick={copy}>
          <IconCopy /> Salin NIA
        </button>
        {canDownload && (
          <>
            <button type="button" className="btn-outline" onClick={() => run("jpg")} disabled={!!busy}>
              {busy === "jpg" ? <Spinner /> : <IconImage />} Simpan Gambar
            </button>
            <button type="button" className="btn-primary" onClick={() => run("pdf")} disabled={!!busy}>
              {busy === "pdf" ? <Spinner /> : <IconDownload />} {busy === "pdf" ? "Menyiapkan…" : "Unduh PDF"}
            </button>
          </>
        )}
      </div>
      {msg && (
        <p role="status" className="text-center text-xs font-medium text-navy-700">
          {msg}
        </p>
      )}
      {!canDownload && (
        <p className="mx-auto max-w-md border-l-4 border-gold-400 bg-white px-4 py-3 text-sm leading-relaxed text-ink/75">
          {data.status === "Nonaktif"
            ? "Keanggotaan ini sedang tidak aktif."
            : "Data masih menunggu verifikasi pengurus. KTA dapat diunduh setelah terverifikasi."}
        </p>
      )}
    </div>
  );
}
