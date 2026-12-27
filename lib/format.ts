import type { FormField } from "./types";

/** "2004-04-20" → "20 April 2004"; Date juga didukung. */
export function formatTanggal(v: string | Date | null | undefined): string {
  if (!v) return "";
  const d = v instanceof Date ? v : /^\d{4}-\d{2}-\d{2}$/.test(v) ? new Date(`${v}T00:00:00`) : null;
  if (!d) return String(v);
  if (isNaN(d.getTime())) return "";
  return d.toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });
}

export function formatDateTime(d: Date | null): string {
  if (!d) return "-";
  return d.toLocaleString("id-ID", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

export function formatValue(field: FormField | undefined, value: string | undefined): string {
  if (!value) return "-";
  if (field?.type === "date") return formatTanggal(value) || value;
  return value;
}

/** Tautan WhatsApp dari nomor lokal (08…) atau internasional. */
export function waLink(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (!digits) return "";
  return `https://wa.me/${digits.startsWith("0") ? "62" + digits.slice(1) : digits}`;
}

export function cn(...c: (string | false | null | undefined)[]): string {
  return c.filter(Boolean).join(" ");
}
