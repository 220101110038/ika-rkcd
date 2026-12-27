"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { IconCheck, IconEdit, IconRefresh, IconTrash, Spinner } from "@/components/icons";
import { adminDeleteCounter, adminSetCounter, firebaseErrorMessage, listCounters, saveNiaConfig } from "@/lib/data";
import { clearConfigCache, useNiaConfig } from "@/lib/hooks";
import {
  NIA_TOKENS,
  SCOPE_INFO,
  counterKey,
  counterLabel,
  formatWarning,
  normalizeFormat,
  renderNia,
  validateFormat,
  type NiaParts,
} from "@/lib/nia";
import type { Counter, NiaConfig, NiaScope } from "@/lib/types";
import { PageHeader } from "./ui";

const PRESETS = [
  "{ANGKATAN}{LAHIR}{URUT:3}",
  "{ANGKATAN}{LAHIR}{URUT:4}",
  "{ANGKATAN}-{LAHIR}-{URUT:3}",
  "{ANGKATAN2}{BLNLAHIR}{LAHIR2}{URUT:3}",
  "IKA.{ANGKATAN}.{JK}.{URUT:3}",
];

const CONTOH: { nama: string; parts: NiaParts }[] = [
  {
    nama: "Ahmad",
    parts: { angkatan: "2019", tanggalLahir: "2001-08-17", jenisKelamin: "Laki-laki", daftar: new Date(2026, 0, 1) },
  },
  {
    nama: "Siti",
    parts: { angkatan: "2019", tanggalLahir: "2000-03-02", jenisKelamin: "Perempuan", daftar: new Date(2026, 0, 1) },
  },
  {
    nama: "Rizal",
    parts: { angkatan: "2021", tanggalLahir: "2003-11-25", jenisKelamin: "Laki-laki", daftar: new Date(2026, 0, 1) },
  },
];

/** Simulasi penomoran beberapa anggota contoh secara berurutan. */
function simulate(cfg: NiaConfig): { nama: string; nia: string; key: string }[] {
  const counters = new Map<string, number>();
  return CONTOH.map(({ nama, parts }) => {
    const key = counterKey(cfg, parts);
    const k = typeof key === "string" ? key : "?";
    const n = (counters.get(k) ?? 0) + 1;
    counters.set(k, n);
    const nia = renderNia(cfg.format, parts, n);
    return { nama, nia: typeof nia === "string" ? nia : "—", key: k };
  });
}

export default function NiaView() {
  const current = useNiaConfig();
  const [cfg, setCfg] = useState<NiaConfig | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  if (current && !cfg) setCfg(current);
  if (!cfg) {
    return (
      <div className="flex items-center gap-3 py-16 text-navy-700">
        <Spinner /> Memuat rumus…
      </div>
    );
  }

  const format = normalizeFormat(cfg.format);
  const err = validateFormat(format);
  const warn = err ? null : formatWarning({ ...cfg, format });
  const sim = err ? [] : simulate({ ...cfg, format });
  const dirty = !current || current.format !== format || current.scope !== cfg.scope;

  const insert = (token: string) => {
    const el = inputRef.current;
    const v = cfg.format;
    const start = el?.selectionStart ?? v.length;
    const end = el?.selectionEnd ?? v.length;
    const next = v.slice(0, start) + token + v.slice(end);
    setCfg({ ...cfg, format: next });
    requestAnimationFrame(() => {
      el?.focus();
      el?.setSelectionRange(start + token.length, start + token.length);
    });
  };

  const save = async () => {
    setBusy(true);
    setMsg(null);
    try {
      await saveNiaConfig({ ...cfg, format });
      clearConfigCache();
      setMsg({ ok: true, text: "Rumus NIA disimpan. Berlaku untuk pendaftar berikutnya." });
    } catch (e) {
      setMsg({ ok: false, text: firebaseErrorMessage(e) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader
        title="Rumus NIA"
        description="Susun format Nomor Induk Anggota. Sistem mengisi NIA otomatis untuk setiap pendaftar baru; NIA yang sudah terbit tidak berubah."
      />

      <div className="grid gap-6 lg:grid-cols-[1.3fr_1fr]">
        <section className="card space-y-6 p-5 sm:p-6">
          <div>
            <label className="label" htmlFor="format">
              Rumus
            </label>
            <input
              id="format"
              ref={inputRef}
              className={`input font-mono text-lg tracking-wider uppercase ${err ? "border-red-300" : ""}`}
              value={cfg.format}
              onChange={(e) => setCfg({ ...cfg, format: e.target.value })}
              spellCheck={false}
              autoComplete="off"
            />
            {err ? (
              <p className="mt-2 text-xs font-medium text-red-700">{err}</p>
            ) : (
              <p className="mt-2 text-xs text-ink/60">
                Klik token di bawah untuk menyisipkan. Teks tetap (huruf/angka) & pemisah <span className="font-mono">. - _</span>{" "}
                boleh ditambahkan.
              </p>
            )}
          </div>

          <div>
            <p className="label">Token</p>
            <div className="grid gap-2 sm:grid-cols-2">
              {NIA_TOKENS.map((t) => (
                <button
                  key={t.token}
                  type="button"
                  onClick={() => insert(t.token)}
                  className="group flex items-center justify-between gap-2 rounded-md border border-ink/10 bg-white px-3 py-2 text-left transition hover:border-navy-700/40 hover:bg-navy-700/[0.07]"
                >
                  <span className="min-w-0">
                    <span className="block font-mono text-sm font-bold text-navy-700">{t.token}</span>
                    <span className="block truncate text-[11px] text-ink/60">{t.label}</span>
                  </span>
                  <span className="font-mono text-xs text-gold-700">{t.contoh}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="label">Contoh siap pakai</p>
            <div className="flex flex-wrap gap-2">
              {PRESETS.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setCfg({ ...cfg, format: p })}
                  className={`rounded-lg border px-2.5 py-1.5 font-mono text-xs transition ${
                    format === p
                      ? "border-gold-500/60 bg-gold-200/40 text-gold-700"
                      : "border-ink/10 text-ink/80 hover:border-ink/30"
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="label">Nomor urut dihitung</p>
            <div className="grid gap-2 sm:grid-cols-3">
              {(Object.keys(SCOPE_INFO) as NiaScope[]).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setCfg({ ...cfg, scope: s })}
                  aria-pressed={cfg.scope === s}
                  className={`rounded-md border p-3 text-left transition ${
                    cfg.scope === s ? "border-navy-700/40 bg-navy-700/[0.07]" : "border-ink/10 hover:border-ink/30"
                  }`}
                >
                  <span className="block text-sm font-semibold text-ink">{SCOPE_INFO[s].label}</span>
                  <span className="mt-1 block text-[11px] leading-snug text-ink/60">{SCOPE_INFO[s].desc}</span>
                </button>
              ))}
            </div>
          </div>

          {warn && (
            <p className="rounded-md border border-gold-500/60 bg-gold-200/40 px-4 py-3 text-xs leading-relaxed text-gold-700">
              {warn}
            </p>
          )}
          {msg && (
            <p className={`rounded-md px-4 py-3 text-sm ${msg.ok ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"}`}>
              {msg.text}
            </p>
          )}

          <div className="flex justify-end gap-2">
            {dirty && current && (
              <button type="button" className="btn-ghost" onClick={() => setCfg(current)}>
                Batalkan
              </button>
            )}
            <button type="button" className="btn-primary" onClick={save} disabled={busy || !!err || !dirty}>
              {busy ? <Spinner /> : <IconCheck />} Simpan Rumus
            </button>
          </div>
        </section>

        <div className="space-y-6">
          <section className="card overflow-hidden">
            <div className="border-b border-ink/10 px-5 py-3">
              <p className="font-sans text-[11px] font-bold tracking-[0.2em] text-navy-700 uppercase">Simulasi Penomoran</p>
            </div>
            {err ? (
              <p className="p-5 text-sm text-ink/45">Perbaiki rumus untuk melihat simulasi.</p>
            ) : (
              <ul className="divide-y divide-ink/10">
                {sim.map((r, i) => (
                  <li key={i} className="px-5 py-3">
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-sm text-ink/80">
                        {r.nama}{" "}
                        <span className="text-xs text-ink/45">
                          · angk. {CONTOH[i].parts.angkatan}, lahir {CONTOH[i].parts.tanggalLahir.slice(0, 4)}
                        </span>
                      </span>
                    </div>
                    <p className="mt-1 font-display text-2xl font-semibold text-navy-800">{r.nia}</p>
                  </li>
                ))}
              </ul>
            )}
          </section>
          <p className="text-xs leading-relaxed text-ink/45">
            Penomoran dijaga dengan transaksi database sehingga dua pendaftar bersamaan tidak akan mendapat nomor yang sama.
          </p>
        </div>
      </div>

      <Counters />
    </>
  );
}

/* --------------------------------------------------------------- Penghitung --- */

function Counters() {
  const [list, setList] = useState<Counter[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [edit, setEdit] = useState<{ key: string; n: string } | null>(null);
  const [newKey, setNewKey] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      setList(await listCounters());
      setError(null);
    } catch (e) {
      setError(firebaseErrorMessage(e));
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- muat penghitung saat halaman dibuka
    void load();
  }, [load]);

  const saveEdit = async () => {
    if (!edit) return;
    const n = Number(edit.n);
    if (!Number.isInteger(n) || n < 1) return setError("Nomor berikutnya minimal 1.");
    setBusy(true);
    try {
      await adminSetCounter(edit.key, n - 1);
      setEdit(null);
      await load();
    } catch (e) {
      setError(firebaseErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const remove = async (key: string) => {
    if (!confirm(`Hapus penghitung "${counterLabel(key)}"? Nomor urut akan mulai dari 1 lagi.`)) return;
    setBusy(true);
    try {
      await adminDeleteCounter(key);
      await load();
    } catch (e) {
      setError(firebaseErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="card mt-8 overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ink/10 px-5 py-4">
        <div>
          <p className="font-sans text-sm font-bold tracking-[0.14em] text-ink uppercase">Nomor Urut Berjalan</p>
          <p className="mt-0.5 text-xs text-ink/60">
            Atur nomor berikutnya, mis. untuk melanjutkan penomoran manual sebelum sistem ini dipakai.
          </p>
        </div>
        <button type="button" className="btn-outline min-h-9 px-3 py-1.5" onClick={() => load()}>
          <IconRefresh /> Muat Ulang
        </button>
      </div>

      {error && <p className="px-5 pt-4 text-sm text-red-700">{error}</p>}

      {error && !list ? null : !list ? (
        <div className="flex items-center gap-3 p-5 text-navy-700">
          <Spinner /> Memuat…
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-sm">
            <thead>
              <tr className="border-b border-ink/10 text-left text-[11px] tracking-[0.14em] text-ink/60 uppercase">
                <th className="px-5 py-3">Penghitung</th>
                <th className="px-3 py-3">NIA terakhir</th>
                <th className="px-3 py-3">Nomor berikutnya</th>
                <th className="px-5 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink/10">
              {list.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-5 py-6 text-center text-ink/45">
                    Belum ada penomoran. Penghitung dibuat otomatis saat anggota pertama mendaftar.
                  </td>
                </tr>
              )}
              {list.map((c) => (
                <tr key={c.key}>
                  <td className="px-5 py-3">
                    <span className="block text-ink/80">{counterLabel(c.key)}</span>
                    <span className="font-mono text-[11px] text-ink/45">{c.key}</span>
                  </td>
                  <td className="px-3 py-3 font-mono text-navy-800">{c.last || "-"}</td>
                  <td className="px-3 py-3">
                    {edit?.key === c.key ? (
                      <input
                        className="input w-28 py-1.5 font-mono"
                        inputMode="numeric"
                        value={edit.n}
                        onChange={(e) => setEdit({ key: c.key, n: e.target.value.replace(/\D/g, "") })}
                        onKeyDown={(e) => e.key === "Enter" && saveEdit()}
                        aria-label="Nomor berikutnya"
                        autoFocus
                      />
                    ) : (
                      <span className="font-mono text-navy-700">{c.n + 1}</span>
                    )}
                  </td>
                  <td className="px-5 py-3">
                    <div className="flex justify-end gap-1">
                      {edit?.key === c.key ? (
                        <>
                          <button type="button" className="btn-primary min-h-8 px-3 py-1" onClick={saveEdit} disabled={busy}>
                            Simpan
                          </button>
                          <button type="button" className="btn-ghost min-h-8 px-3 py-1" onClick={() => setEdit(null)}>
                            Batal
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            className="btn-ghost min-h-8 px-2.5 py-1"
                            onClick={() => setEdit({ key: c.key, n: String(c.n + 1) })}
                            title="Atur nomor berikutnya"
                          >
                            <IconEdit />
                          </button>
                          <button
                            type="button"
                            className="btn-ghost min-h-8 px-2.5 py-1 text-red-700"
                            onClick={() => remove(c.key)}
                            title="Hapus"
                          >
                            <IconTrash />
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="flex flex-wrap items-end gap-2 border-t border-ink/10 px-5 py-4">
        <div>
          <label className="label" htmlFor="new-angkatan">
            Siapkan angkatan baru
          </label>
          <input
            id="new-angkatan"
            className="input w-36 py-2 font-mono"
            inputMode="numeric"
            placeholder="mis. 2015"
            maxLength={4}
            value={newKey}
            onChange={(e) => setNewKey(e.target.value.replace(/\D/g, ""))}
          />
        </div>
        <button
          type="button"
          className="btn-outline"
          disabled={newKey.length !== 4 || busy}
          onClick={() => {
            setEdit({ key: `ANGKATAN-${newKey}`, n: "1" });
            setList((l) =>
              l && !l.some((c) => c.key === `ANGKATAN-${newKey}`) ? [...l, { key: `ANGKATAN-${newKey}`, n: 0, last: "" }] : l,
            );
            setNewKey("");
          }}
        >
          Tambah Penghitung
        </button>
        <p className="w-full text-[11px] text-ink/45">Hanya untuk cakupan &ldquo;Per angkatan&rdquo;.</p>
      </div>
    </section>
  );
}
