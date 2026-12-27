"use client";

import { useRef, useState } from "react";
import { IconImage, IconTrash, Spinner } from "@/components/icons";
import { uploadSampul, type UploadScope } from "@/lib/cloudinary";

/** Pilih gambar sampul 16:9 (diunggah ke Cloudinary atau disimpan ringkas sebagai data URL). */
export default function CoverInput({
  value,
  onChange,
  scope = "berita",
  error,
}: {
  value: string;
  onChange: (url: string) => void;
  scope?: UploadScope;
  error?: string;
}) {
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  async function pick(file: File | undefined) {
    if (!file) return;
    setBusy(true);
    setErr("");
    try {
      onChange(await uploadSampul(file, scope));
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
      if (ref.current) ref.current.value = "";
    }
  }

  const message = err || error;

  return (
    <div>
      <div className="relative aspect-video overflow-hidden rounded-md border border-dashed border-ink/25 bg-white">
        {value ? (
          // eslint-disable-next-line @next/next/no-img-element -- bisa berupa data URL
          <img src={value} alt="Pratinjau sampul" className="h-full w-full object-cover" />
        ) : (
          <button
            type="button"
            onClick={() => ref.current?.click()}
            className="flex h-full w-full flex-col items-center justify-center gap-2 text-sm text-ink/55 transition hover:bg-paper-2"
          >
            <IconImage className="h-7 w-7" />
            Pilih gambar sampul
            <span className="text-xs text-ink/40">Lanskap 16:9 · JPG / PNG / WebP</span>
          </button>
        )}
        {busy && (
          <div className="absolute inset-0 flex items-center justify-center gap-2 bg-white/80 text-sm text-navy-800">
            <Spinner /> Mengunggah…
          </div>
        )}
      </div>
      {value && (
        <div className="mt-2 flex gap-2">
          <button type="button" className="btn-outline min-h-9 px-3 text-xs" onClick={() => ref.current?.click()} disabled={busy}>
            <IconImage /> Ganti
          </button>
          <button type="button" className="btn-ghost min-h-9 px-3 text-xs text-red-700" onClick={() => onChange("")} disabled={busy}>
            <IconTrash /> Hapus
          </button>
        </div>
      )}
      <input ref={ref} type="file" accept="image/*" className="hidden" onChange={(e) => pick(e.target.files?.[0])} />
      {message && <p className="mt-1.5 text-xs text-red-700">{message}</p>}
    </div>
  );
}
