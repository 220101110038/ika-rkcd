import { pasFotoUrl } from "@/lib/cloudinary";
import type { Kandidat, Pemilihan } from "@/lib/pemilihan";
import { fase } from "@/lib/pemilihan";

export function formatJadwal(d: Date | null): string {
  if (!d) return "";
  return d.toLocaleString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

const FASE_STYLE = {
  berlangsung: ["Pemungutan suara dibuka", "bg-emerald-50 text-emerald-700 ring-emerald-600/25"],
  belum: ["Segera dibuka", "bg-gold-200/60 text-gold-700 ring-gold-500/40"],
  selesai: ["Selesai", "bg-ink/5 text-ink/60 ring-ink/15"],
  draf: ["Draf", "bg-ink/5 text-ink/60 ring-ink/15"],
} as const;

export function FaseBadge({ p, now }: { p: Pemilihan; now: number }) {
  const f = fase(p, now);
  const [label, cls] = FASE_STYLE[f];
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ${cls}`}>
      {f === "berlangsung" && <span className="pulse-dot h-1.5 w-1.5 rounded-full bg-emerald-600" />}
      {label}
    </span>
  );
}

export function FotoKandidat({ k, className = "" }: { k: Kandidat; className?: string }) {
  if (!k.foto) {
    return (
      <div className={`flex items-center justify-center bg-navy-800 font-display text-4xl text-gold-400 ${className}`} aria-hidden>
        {k.nama
          .split(/\s+/)
          .slice(0, 2)
          .map((w) => w[0])
          .join("")
          .toUpperCase()}
      </div>
    );
  }
  // eslint-disable-next-line @next/next/no-img-element -- foto bisa berupa data URL
  return <img src={pasFotoUrl(k.foto, 480)} alt={`Foto ${k.nama}`} className={`object-cover ${className}`} />;
}
