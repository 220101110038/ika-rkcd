"use client";

/* eslint-disable @next/next/no-img-element -- pratinjau URL Cloudinary */
import { useRef, useState } from "react";
import { IconImage, IconTrash, Spinner } from "@/components/icons";
import { gambarUrl, uploadGambar } from "@/lib/cloudinary";

/** Pilih gambar → dioptimalkan di browser → diunggah ke Cloudinary → mengembalikan URL HTTPS. */
export default function ImageInput({
  value,
  onChange,
  maxDim = 4000,
  quality = 0.95,
  aspect = "aspect-[1378/868]",
  label = "Pilih gambar",
  contain = false,
}: {
  value: string;
  onChange: (v: string) => void;
  maxDim?: number;
  quality?: number;
  /** Kelas rasio kotak pratinjau */
  aspect?: string;
  label?: string;
  /** Tampilkan gambar utuh dengan latar kotak-kotak (TTD / stempel transparan) */
  contain?: boolean;
}) {
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pick = async (file?: File) => {
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      onChange(await uploadGambar(file, maxDim, quality));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
      if (ref.current) ref.current.value = "";
    }
  };

  return (
    <div>
      <div
        className={`relative overflow-hidden rounded-md border border-dashed border-ink/25 ${aspect} ${
          contain
            ? "bg-[length:14px_14px] bg-[conic-gradient(#ece5d6_25%,#fff_0_50%,#ece5d6_0_75%,#fff_0)]"
            : "bg-paper"
        }`}
      >
        {value ? (
          <img
            src={gambarUrl(value, 900)}
            alt=""
            className={`absolute inset-0 h-full w-full ${contain ? "object-contain p-2" : "object-cover"}`}
          />
        ) : (
          <button
            type="button"
            disabled={busy}
            onClick={() => ref.current?.click()}
            className="absolute inset-0 flex flex-col items-center justify-center gap-2 px-3 text-center text-[13px] font-semibold text-ink/55 hover:bg-paper-2/60 disabled:opacity-60"
          >
            {busy ? <Spinner /> : <IconImage width={24} height={24} />}
            {busy ? "Mengunggah…" : label}
          </button>
        )}
      </div>
      {value && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          <button
            type="button"
            className="btn-outline min-h-8 px-3 py-1 text-[13px]"
            onClick={() => ref.current?.click()}
            disabled={busy}
          >
            {busy ? <Spinner className="h-4 w-4" /> : <IconImage width={15} height={15} />} Ganti
          </button>
          <button
            type="button"
            className="btn-ghost min-h-8 px-2.5 py-1 text-[13px] text-red-700"
            onClick={() => onChange("")}
            disabled={busy}
          >
            <IconTrash width={15} height={15} /> Hapus
          </button>
        </div>
      )}
      {error && <p className="mt-1.5 text-[13px] font-medium text-red-700">{error}</p>}
      <input
        ref={ref}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className="hidden"
        onChange={(e) => pick(e.target.files?.[0])}
      />
    </div>
  );
}
