"use client";

/* eslint-disable @next/next/no-img-element -- pratinjau pas foto */
import { useRef, useState } from "react";
import { IconImage, IconTrash, Spinner } from "@/components/icons";
import { pasFotoUrl, uploadFoto, type UploadScope } from "@/lib/cloudinary";

export default function FotoInput({
  id,
  value,
  onChange,
  scope = "anggota",
  invalid,
  stacked,
}: {
  id: string;
  value: string;
  onChange: (v: string) => void;
  scope?: UploadScope;
  invalid?: boolean;
  /** Pratinjau di atas, tombol di bawah — untuk kolom yang sempit */
  stacked?: boolean;
}) {
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pick = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      onChange(await uploadFoto(file, scope));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal mengunggah foto.");
    } finally {
      setBusy(false);
      if (ref.current) ref.current.value = "";
    }
  };

  return (
    <div className={stacked ? "flex w-full flex-col items-stretch gap-2.5" : "flex items-center gap-4"}>
      <button
        type="button"
        onClick={() => ref.current?.click()}
        disabled={busy}
        className={`group relative flex aspect-[3/4] ${stacked ? "mx-auto w-full max-w-[140px]" : "w-28"} shrink-0 items-center justify-center overflow-hidden border-2 bg-[#dce8f7] transition hover:border-navy-700 ${
          invalid ? "border-red-400" : "border-navy-700/40"
        }`}
        aria-label={value ? "Ganti pas foto" : "Unggah pas foto"}
      >
        {value ? (
          <img src={pasFotoUrl(value, 240)} alt="Pratinjau pas foto" className="h-full w-full object-cover" />
        ) : (
          <span className="flex flex-col items-center gap-1.5 text-xs font-semibold text-navy-700">
            <IconImage width={26} height={26} />
            3 × 4
          </span>
        )}
        {busy && (
          <span className="absolute inset-0 flex items-center justify-center bg-white/75">
            <Spinner className="h-6 w-6 text-navy-700" />
          </span>
        )}
      </button>
      <div className={stacked ? "flex flex-col gap-1.5 text-sm" : "min-w-0 space-y-2 text-sm"}>
        <button type="button" className={`btn-outline min-h-10 px-4 py-2 ${stacked ? "w-full px-2 text-xs" : ""}`} onClick={() => ref.current?.click()} disabled={busy}>
          <IconImage /> {value ? "Ganti Foto" : "Pilih Foto"}
        </button>
        {value && !busy && (
          <button type="button" className={`btn-ghost min-h-9 px-3 py-1.5 text-red-700 ${stacked ? "w-full text-xs" : ""}`} onClick={() => onChange("")}>
            <IconTrash /> Hapus
          </button>
        )}
        {error && <p className="text-xs text-red-700">{error}</p>}
      </div>
      <input
        ref={ref}
        id={id}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="sr-only"
        onChange={(e) => pick(e.target.files?.[0])}
      />
    </div>
  );
}
