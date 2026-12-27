"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { IconCheck, IconShield, Spinner } from "@/components/icons";
import { firebaseErrorMessage } from "@/lib/data";
import { isFirebaseConfigured } from "@/lib/firebase";
import { cekPemilih, fase, getPemilihan, getRekap, kirimSuara, type Pemilihan, type Rekap } from "@/lib/pemilihan";
import { FaseBadge, FotoKandidat, formatJadwal } from "./shared";

type Load = { kind: "loading" } | { kind: "missing" } | { kind: "error"; message: string } | { kind: "ok"; p: Pemilihan };

type Step =
  | { kind: "verify" }
  | { kind: "choose"; nia: string; nama: string; kode: string }
  | { kind: "done"; nama: string };

export default function PemilihanDetailView({ id }: { id: string }) {
  const [load, setLoad] = useState<Load>({ kind: "loading" });
  const [rekap, setRekap] = useState<Rekap | null>(null);
  const [now, setNow] = useState(0);

  useEffect(() => {
    if (!isFirebaseConfigured) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- status awal tanpa database
      setLoad({ kind: "missing" });
      return;
    }
    let live = true;
    getPemilihan(id)
      .then((p) => {
        if (!live) return;
        setNow(Date.now());
        setLoad(p ? { kind: "ok", p } : { kind: "missing" });
        if (p) {
          document.title = `${p.judul} — Pemilihan IKA-PMII Rayon KAWAH`;
          if (p.tampilkanHasil) getRekap(p.id).then((r) => live && setRekap(r)).catch(() => undefined);
        }
      })
      .catch((e) => live && setLoad({ kind: "error", message: firebaseErrorMessage(e) }));
    return () => {
      live = false;
    };
  }, [id]);

  if (load.kind === "loading") {
    return <div className="mx-auto mt-10 h-64 max-w-5xl animate-pulse rounded-md bg-ink/5" aria-busy />;
  }
  if (load.kind !== "ok") {
    return (
      <div className="mx-auto max-w-lg px-4 py-24 text-center">
        <h1 className="font-display text-3xl font-semibold text-navy-800">
          {load.kind === "error" ? "Gagal memuat pemilihan" : "Pemilihan tidak ditemukan"}
        </h1>
        <p className="mt-3 font-serif text-ink/65">{load.kind === "error" ? load.message : "Pemilihan ini belum diumumkan atau alamatnya keliru."}</p>
        <Link href="/pemilihan" className="btn-primary mt-8">
          Kembali
        </Link>
      </div>
    );
  }

  const p = load.p;
  const f = fase(p, now);

  return (
    <div className="pb-24">
      <header className="mx-auto max-w-5xl animate-rise px-4 pt-8 sm:pt-10">
        <nav className="text-xs text-ink/50">
          <Link href="/pemilihan" className="hover:text-navy-700">
            Pemilihan
          </Link>
        </nav>
        <div className="mt-4">
          <FaseBadge p={p} now={now} />
        </div>
        <h1 className="mt-3 font-display text-4xl leading-[1.08] font-semibold tracking-tight text-navy-800 sm:text-5xl">
          {p.judul}
        </h1>
        {p.deskripsi && <p className="mt-4 max-w-3xl font-serif text-lg leading-relaxed whitespace-pre-line text-ink/70">{p.deskripsi}</p>}
        {(p.mulai || p.selesai) && (
          <dl className="mt-6 grid max-w-2xl gap-3 border-y border-ink/10 py-4 text-sm sm:grid-cols-2">
            {p.mulai && (
              <div>
                <dt className="text-xs tracking-wider text-ink/50 uppercase">Dibuka</dt>
                <dd className="font-semibold text-ink/80">{formatJadwal(p.mulai)}</dd>
              </div>
            )}
            {p.selesai && (
              <div>
                <dt className="text-xs tracking-wider text-ink/50 uppercase">Ditutup</dt>
                <dd className="font-semibold text-ink/80">{formatJadwal(p.selesai)}</dd>
              </div>
            )}
          </dl>
        )}
      </header>

      <div className="mx-auto mt-10 grid max-w-5xl gap-10 px-4 lg:grid-cols-[1fr_340px]">
        <section aria-labelledby="kandidat">
          <h2 id="kandidat" className="font-display text-2xl font-semibold text-navy-800">
            Kandidat
          </h2>
          <div className="mt-5 space-y-5">
            {p.kandidat.map((k, i) => (
              <article key={k.id} className={`card lift reveal flex flex-col gap-5 p-5 sm:flex-row reveal-${(i % 3) + 1}`}>
                <div className="relative w-32 shrink-0">
                  <FotoKandidat k={k} className="aspect-[3/4] w-32 rounded-md" />
                  <span className="absolute -top-2 -left-2 flex h-10 w-10 items-center justify-center rounded-full bg-gold-400 font-display text-xl font-semibold text-navy-900 ring-4 ring-white">
                    {i + 1}
                  </span>
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="font-display text-2xl leading-tight text-navy-800">{k.nama}</h3>
                  {k.nia && <p className="mt-0.5 font-mono text-xs tracking-wider text-ink/50">NIA {k.nia}</p>}
                  {k.visi && (
                    <div className="mt-4">
                      <p className="text-xs font-semibold tracking-[0.16em] text-gold-700 uppercase">Visi</p>
                      <p className="mt-1 font-serif leading-relaxed text-ink/80">{k.visi}</p>
                    </div>
                  )}
                  {k.misi && (
                    <details className="group mt-3">
                      <summary className="cursor-pointer text-xs font-semibold tracking-[0.16em] text-gold-700 uppercase">
                        Misi <span className="text-ink/40 normal-case group-open:hidden">— tampilkan</span>
                      </summary>
                      <p className="mt-1 font-serif leading-relaxed whitespace-pre-line text-ink/80">{k.misi}</p>
                    </details>
                  )}
                </div>
              </article>
            ))}
          </div>
        </section>

        <aside className="space-y-6 lg:sticky lg:top-6 lg:self-start">
          {f === "berlangsung" ? (
            <VotePanel p={p} />
          ) : (
            <div className="card p-6 text-center">
              <p className="font-display text-xl text-navy-800">
                {f === "belum" ? "Pemungutan suara belum dibuka" : "Pemungutan suara telah ditutup"}
              </p>
              {f === "belum" && p.mulai && <p className="mt-2 text-sm text-ink/60">Dibuka {formatJadwal(p.mulai)}.</p>}
            </div>
          )}

          {rekap && <Hasil p={p} rekap={rekap} />}
        </aside>
      </div>
    </div>
  );
}

function VotePanel({ p }: { p: Pemilihan }) {
  const [step, setStep] = useState<Step>({ kind: "verify" });
  const [nia, setNia] = useState("");
  const [kode, setKode] = useState("");
  const [pick, setPick] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  async function verify(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    if (!nia.trim() || !kode.trim()) {
      setErr(p.verifikasi === "kode" ? "Isi NIA dan kode pemilih." : "Isi NIA dan tanggal lahir.");
      return;
    }
    setBusy(true);
    try {
      const r = await cekPemilih(p, nia, kode);
      if (!r.ok) setErr(r.message);
      else setStep({ kind: "choose", nia: r.nia, nama: r.nama, kode: kode.trim().toUpperCase() });
    } catch (e) {
      setErr(firebaseErrorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  async function vote() {
    if (step.kind !== "choose" || !pick) return;
    setBusy(true);
    setErr("");
    try {
      await kirimSuara(p, step.nia, step.kode, pick);
      setStep({ kind: "done", nama: step.nama });
    } catch (e) {
      const code = (e as { code?: string })?.code;
      setConfirming(false);
      setErr(
        code === "permission-denied"
          ? p.verifikasi === "kode"
            ? "Suara ditolak: kode pemilih salah, NIA sudah memilih, atau waktu pemungutan telah berakhir."
            : "Suara ditolak: NIA sudah memilih atau waktu pemungutan telah berakhir."
          : firebaseErrorMessage(e),
      );
    } finally {
      setBusy(false);
    }
  }

  if (step.kind === "done") {
    return (
      <div className="card p-6 text-center">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-navy-800 text-gold-400">
          <IconCheck className="h-6 w-6" />
        </span>
        <p className="mt-4 font-display text-xl text-navy-800">Suara Anda tercatat</p>
        <p className="mt-2 font-serif text-ink/70">Terima kasih, {step.nama}, telah menggunakan hak pilih Anda.</p>
      </div>
    );
  }

  if (step.kind === "choose") {
    const chosen = p.kandidat.find((k) => k.id === pick);
    return (
      <div className="card overflow-hidden">
        <div className="bg-navy-800 px-5 py-4 text-white">
          <p className="text-xs tracking-[0.16em] text-gold-400 uppercase">Surat suara</p>
          <p className="mt-1 font-display text-lg">Halo, {step.nama}</p>
          <p className="font-mono text-xs text-white/60">NIA {step.nia}</p>
        </div>
        <div className="space-y-2 p-5" role="radiogroup" aria-label="Pilih kandidat">
          {p.kandidat.map((k, i) => (
            <button
              key={k.id}
              type="button"
              role="radio"
              aria-checked={pick === k.id}
              onClick={() => {
                setPick(k.id);
                setConfirming(false);
              }}
              className={`flex w-full items-center gap-3 rounded-md border p-2.5 text-left transition ${
                pick === k.id ? "border-navy-800 bg-navy-800 text-white" : "border-ink/15 bg-white hover:border-ink/40"
              }`}
            >
              <span
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full font-display ${
                  pick === k.id ? "bg-gold-400 text-navy-900" : "bg-paper-2 text-navy-800"
                }`}
              >
                {i + 1}
              </span>
              <FotoKandidat k={k} className="h-10 w-10 shrink-0 rounded-full text-sm" />
              <span className="min-w-0 flex-1 truncate font-semibold">{k.nama}</span>
            </button>
          ))}

          {err && <p className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-800">{err}</p>}

          {!confirming ? (
            <button type="button" className="btn-primary mt-3 w-full" disabled={!pick} onClick={() => setConfirming(true)}>
              Lanjut
            </button>
          ) : (
            <div className="mt-3 rounded-md border border-gold-500/50 bg-gold-200/40 p-4">
              <p className="text-sm text-ink/80">
                Anda memilih <strong>{chosen?.nama}</strong>. Suara tidak dapat diubah setelah dikirim.
              </p>
              <div className="mt-3 flex gap-2">
                <button type="button" className="btn-outline flex-1" onClick={() => setConfirming(false)} disabled={busy}>
                  Batal
                </button>
                <button type="button" className="btn-primary flex-1" onClick={vote} disabled={busy}>
                  {busy ? <Spinner /> : <IconCheck />} Kirim suara
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={verify} className="card space-y-4 p-5">
      <div>
        <p className="font-display text-xl text-navy-800">Gunakan hak pilih</p>
        <p className="mt-1 text-sm text-ink/60">
          Khusus anggota yang sudah terdata dan memiliki NIA
          {p.hanyaTerverifikasi ? " berstatus terverifikasi" : ""}. Belum punya NIA?{" "}
          <Link href="/daftar" className="font-semibold text-navy-700 underline">
            Daftar dulu
          </Link>
          .
        </p>
      </div>
      <div>
        <label className="label" htmlFor="v-nia">
          NIA
        </label>
        <input
          id="v-nia"
          className="input font-mono tracking-wider uppercase"
          value={nia}
          onChange={(e) => setNia(e.target.value)}
          autoComplete="off"
          placeholder="mis. 20192001007"
        />
      </div>
      <div>
        <label className="label" htmlFor="v-kode">
          {p.verifikasi === "kode" ? "Kode pemilih" : "Tanggal lahir"}
        </label>
        {p.verifikasi === "kode" ? (
          <input
            id="v-kode"
            className="input font-mono tracking-[0.3em] uppercase"
            value={kode}
            onChange={(e) => setKode(e.target.value)}
            autoComplete="off"
            maxLength={12}
            placeholder="6 karakter"
          />
        ) : (
          <input id="v-kode" type="date" className="input" value={kode} onChange={(e) => setKode(e.target.value)} />
        )}
        {p.verifikasi === "kode" && <p className="mt-1.5 text-xs text-ink/55">Kode pribadi dikirim panitia. Jangan berikan kepada siapa pun.</p>}
      </div>
      {err && <p className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-800">{err}</p>}
      <button type="submit" className="btn-primary w-full" disabled={busy}>
        {busy ? <Spinner /> : <IconShield />} Periksa hak pilih
      </button>
      <p className="text-xs leading-relaxed text-ink/50">
        Rahasia: sistem hanya mencatat bahwa NIA Anda sudah memilih — pilihan Anda tidak disimpan bersama identitas.
      </p>
    </form>
  );
}

function Hasil({ p, rekap }: { p: Pemilihan; rekap: Rekap }) {
  const max = Math.max(1, ...p.kandidat.map((k) => rekap.suara[k.id] ?? 0));
  return (
    <section className="card p-5" aria-labelledby="hasil">
      <h2 id="hasil" className="font-display text-xl text-navy-800">
        Perolehan suara
      </h2>
      <p className="text-xs text-ink/55">{rekap.total} suara masuk</p>
      <ul className="mt-4 space-y-3">
        {p.kandidat.map((k, i) => {
          const n = rekap.suara[k.id] ?? 0;
          const pct = rekap.total ? Math.round((n / rekap.total) * 1000) / 10 : 0;
          return (
            <li key={k.id}>
              <div className="flex items-baseline justify-between gap-2 text-sm">
                <span className="truncate font-semibold text-ink/80">
                  {i + 1}. {k.nama}
                </span>
                <span className="shrink-0 font-mono text-xs text-ink/60">
                  {n} · {pct}%
                </span>
              </div>
              <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-ink/8">
                <div
                  className={`h-full rounded-full ${n === max && n > 0 ? "bg-gold-500" : "bg-navy-700"}`}
                  style={{ width: `${(n / max) * 100}%` }}
                />
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
