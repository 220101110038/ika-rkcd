import { MIN_ANGKATAN } from "./defaults";
import { usesToken } from "./nia";
import type { FieldValues, FormField } from "./types";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Validasi isian; mengembalikan peta id kolom → pesan kesalahan. */
export function validateValues(fields: FormField[], values: FieldValues, niaFormat = ""): Record<string, string> {
  const errors: Record<string, string> = {};
  const year = new Date().getFullYear();
  for (const f of fields) {
    const v = (values[f.id] ?? "").trim();
    const required = f.required || (f.id === "jenisKelamin" && usesToken(niaFormat, "JK"));
    if (!v) {
      if (required) errors[f.id] = f.type === "image" ? "Pas foto wajib diunggah." : `${f.label} wajib diisi.`;
      continue;
    }
    if (f.type === "year") {
      const n = Number(v);
      if (!/^\d{4}$/.test(v) || n < MIN_ANGKATAN || n > year) errors[f.id] = `Isi tahun 4 digit antara ${MIN_ANGKATAN}–${year}.`;
    } else if (f.type === "email" && !EMAIL_RE.test(v)) {
      errors[f.id] = "Format email tidak valid.";
    } else if (f.type === "tel" && !/^\d{9,15}$/.test(v)) {
      errors[f.id] = /\D/.test(v) ? "Nomor hanya boleh berisi angka." : "Nomor terdiri dari 9–15 angka.";
    } else if (f.type === "date") {
      const d = new Date(`${v}T00:00:00`);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(v) || isNaN(d.getTime()) || d.getFullYear() < 1900 || d.getTime() > Date.now())
        errors[f.id] = "Tanggal tidak valid.";
    } else if (f.type === "number" && isNaN(Number(v))) {
      errors[f.id] = "Harus berupa angka.";
    } else if (v.length > (f.type === "textarea" ? 1000 : 200) && f.type !== "image") {
      errors[f.id] = "Isian terlalu panjang.";
    }
  }
  return errors;
}
