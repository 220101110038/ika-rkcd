"use client";

import { Spinner } from "@/components/icons";
import { pasFotoUrl } from "@/lib/cloudinary";
import { isFirebaseConfigured } from "@/lib/firebase";
import { useStruktur } from "@/lib/hooks";
import { inisial, jumlahPengurus, type Bidang, type Pengurus, type Struktur } from "@/lib/struktur";

type CSS = React.CSSProperties;

/* ------------------------------------------------------------------ foto --- */

function Foto({ p, width, className = "" }: { p: Pengurus; width: number; className?: string }) {
  if (!p.foto) {
    return (
      <div
        className={`flex items-center justify-center bg-navy-800 bg-[radial-gradient(circle_at_30%_20%,rgb(255_255_255/0.12),transparent_60%)] font-display font-semibold text-gold-300 ${className}`}
        aria-hidden
      >
        <span style={{ fontSize: Math.max(14, width / 4.2) }}>{inisial(p.nama)}</span>
      </div>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={pasFotoUrl(p.foto, width * 2)}
      alt={`Foto ${p.nama}`}
      loading="lazy"
      className={`object-cover object-top ${className}`}
    />
  );
}

/* --------------------------------------------------------------- pimpinan --- */

/** Pucuk pimpinan: kartu navy besar berbingkai emas. */
function KartuKetua({ p }: { p: Pengurus }) {
  return (
    <article className="reveal relative mx-auto w-full max-w-[300px]">
      <div className="absolute -inset-3 -z-10 rotate-[-3deg] rounded-[28px] bg-gold-400/25" aria-hidden />
      <div className="lift overflow-hidden rounded-[22px] bg-navy-900 text-white shadow-[0_30px_60px_-30px_rgb(11_22_71/0.8)]">
        <div className="relative px-6 pt-6">
          <div
            className="absolute inset-x-0 top-0 h-40 bg-[radial-gradient(ellipse_at_top,rgb(245_197_24/0.35),transparent_70%)]"
            aria-hidden
          />
          <div className="relative mx-auto w-[180px] rounded-[14px] bg-gradient-to-b from-gold-300 to-gold-500 p-[3px]">
            <Foto p={p} width={180} className="aspect-[3/4] w-full rounded-[11px]" />
          </div>
        </div>
        <div className="px-6 pt-5 pb-6 text-center">
          <p className="font-sans text-[11px] font-bold tracking-[0.24em] text-gold-400 uppercase">{p.jabatan || "Ketua"}</p>
          <h3 className="mt-2 font-display text-[22px] leading-tight font-semibold text-balance">{p.nama}</h3>
        </div>
      </div>
    </article>
  );
}

/** Pengurus Harian: kartu potret putih. */
function KartuHarian({ p, i }: { p: Pengurus; i: number }) {
  return (
    <article
      className={`reveal reveal-${Math.min(4, i + 1)} lift w-full overflow-hidden rounded-2xl border border-ink/10 bg-white shadow-[0_18px_34px_-26px_rgb(11_22_71/0.55)] md:w-[180px]`}
    >
      <Foto p={p} width={180} className="aspect-[3/4] w-full" />
      <div className="border-t-2 border-gold-400 px-3 pt-3 pb-4 text-center">
        <p className="font-sans text-[10.5px] font-bold tracking-[0.16em] text-navy-700 uppercase">{p.jabatan || "Pengurus"}</p>
        <h3 className="mt-1.5 font-display text-[15.5px] leading-snug font-semibold text-ink text-balance">{p.nama}</h3>
      </div>
    </article>
  );
}

/** Garis penghubung vertikal antar-tingkat bagan. */
function Spine({ h = "h-10 sm:h-12" }: { h?: string }) {
  return (
    <div className="flex justify-center" aria-hidden>
      <span className={`spine-grow block w-0.5 rounded-full bg-gradient-to-b from-gold-500 to-navy-800/40 ${h}`} />
    </div>
  );
}

/* ----------------------------------------------------------------- divisi --- */

function KartuDivisi({ b, n }: { b: Bidang; n: number }) {
  const [koor, ...anggota] = b.anggota;
  return (
    <article className={`reveal reveal-${(n % 3) + 1} flex flex-col overflow-hidden rounded-2xl border border-ink/10 bg-white shadow-[0_18px_34px_-28px_rgb(11_22_71/0.55)]`}>
      <header className="relative overflow-hidden bg-navy-800 px-5 py-4 text-white">
        <span
          className="pointer-events-none absolute -top-4 -right-1 font-display text-[84px] leading-none font-semibold text-white/[0.06] select-none"
          aria-hidden
        >
          {String(n + 1).padStart(2, "0")}
        </span>
        <p className="font-sans text-[10.5px] font-bold tracking-[0.22em] text-gold-400 uppercase">
          Divisi {String(n + 1).padStart(2, "0")} · {b.anggota.length} orang
        </p>
        <h3 className="mt-1.5 font-display text-xl leading-tight font-semibold">{b.nama}</h3>
        {b.deskripsi && <p className="mt-1.5 text-[13px] leading-relaxed text-white/65">{b.deskripsi}</p>}
      </header>

      {koor ? (
        <div className="flex items-center gap-4 border-b border-ink/8 bg-gold-200/25 px-5 py-4">
          <Foto p={koor} width={72} className="aspect-[3/4] w-[72px] shrink-0 rounded-lg ring-2 ring-gold-400 ring-offset-2 ring-offset-white" />
          <div className="min-w-0">
            <p className="font-sans text-[10.5px] font-bold tracking-[0.16em] text-gold-700 uppercase">{koor.jabatan || "Koordinator"}</p>
            <p className="mt-1 font-display text-[17px] leading-snug font-semibold text-navy-800">{koor.nama}</p>
          </div>
        </div>
      ) : (
        <p className="px-5 py-6 text-sm text-ink/50">Belum ada pengurus.</p>
      )}

      {anggota.length > 0 && (
        <ul className="grid flex-1 content-start gap-x-3 gap-y-3.5 px-5 py-4 sm:grid-cols-2">
          {anggota.map((p) => (
            <li key={p.id} className="flex min-w-0 items-center gap-3">
              <Foto p={p} width={44} className="h-11 w-11 shrink-0 rounded-full ring-1 ring-ink/10" />
              <div className="min-w-0">
                <p className="truncate text-[14px] leading-tight font-semibold text-ink">{p.nama}</p>
                <p className="mt-0.5 truncate text-[12px] text-ink/55">{p.jabatan || "Anggota"}</p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </article>
  );
}

/* ------------------------------------------------------------------ halaman --- */

export default function StrukturView() {
  const s = useStruktur();

  if (!isFirebaseConfigured || (s && jumlahPengurus(s) === 0)) {
    return (
      <div className="rounded-2xl border border-dashed border-ink/20 bg-white/60 px-6 py-16 text-center">
        <p className="font-display text-2xl font-medium text-navy-800">Struktur kepengurusan belum diisi</p>
        <p className="mx-auto mt-2 max-w-md font-serif text-ink/65">Pengurus dapat mengisinya melalui Panel Pengurus → Struktur.</p>
      </div>
    );
  }
  if (!s) {
    return (
      <div className="flex items-center justify-center gap-3 py-24 text-ink/60">
        <Spinner /> Memuat struktur…
      </div>
    );
  }

  return <Bagan s={s} />;
}

/** Bagan struktur dari data yang sudah dimuat. */
export function Bagan({ s }: { s: Struktur }) {
  const [ketua, ...harian] = s.inti;
  const total = jumlahPengurus(s);

  return (
    <div>
      {(s.periode || s.pengantar) && (
        <div className="enter mb-12 flex flex-col items-center text-center" style={{ "--i": 3 } as CSS}>
          {s.periode && (
            <span className="inline-flex items-center gap-2 rounded-full border border-gold-500/50 bg-gold-200/40 px-4 py-1.5 font-sans text-[12px] font-bold tracking-[0.18em] text-navy-800 uppercase">
              <span className="h-1.5 w-1.5 rotate-45 bg-gold-500" aria-hidden />
              {s.periode}
            </span>
          )}
          {s.pengantar && <p className="mt-4 max-w-2xl font-serif text-[16.5px] leading-relaxed text-ink/70">{s.pengantar}</p>}
          <p className="mt-4 text-[13px] font-semibold text-ink/50">
            {total} pengurus · {s.bidang.length} divisi
          </p>
        </div>
      )}

      {/* ----------------------------------------------- Bagan pimpinan */}
      {ketua && <KartuKetua p={ketua} />}

      {harian.length > 0 && (
        <>
          <Spine />
          <p className="reveal mb-5 text-center font-sans text-[11px] font-bold tracking-[0.24em] text-navy-700 uppercase md:mb-0">
            Pengurus Harian
          </p>
          {/* Di layar lebar: cabang bagan dengan garis horizontal; di ponsel: kisi dua kolom */}
          <ul className="org-row grid grid-cols-2 gap-3 sm:grid-cols-3 md:flex md:flex-wrap md:justify-center md:gap-0">
            {harian.map((p, i) => (
              <li key={p.id} className="org-node max-sm:last:odd:col-span-2 max-sm:last:odd:mx-auto max-sm:last:odd:w-[calc(50%-0.375rem)] md:px-2.5 md:pt-10 md:pb-2">
                <KartuHarian p={p} i={i} />
              </li>
            ))}
          </ul>
        </>
      )}

      {/* ----------------------------------------------- Divisi */}
      {s.bidang.length > 0 && (
        <section className="mt-4" aria-labelledby="judul-divisi">
          {s.inti.length > 0 && <Spine h="h-12 sm:h-16" />}
          <div className="reveal mb-8 flex items-center gap-4">
            <span className="h-px flex-1 bg-gradient-to-r from-transparent to-ink/20" aria-hidden />
            <h2 id="judul-divisi" className="font-display text-2xl font-semibold text-navy-800 sm:text-3xl">
              Bidang &amp; Divisi
            </h2>
            <span className="h-px flex-1 bg-gradient-to-l from-transparent to-ink/20" aria-hidden />
          </div>
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {s.bidang.map((b, n) => (
              <KartuDivisi key={b.id} b={b} n={n} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
