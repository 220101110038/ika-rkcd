"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { IconForm, IconSearch, Spinner } from "@/components/icons";
import KtaViewer from "@/components/kta/KtaViewer";
import { findByNia, firebaseErrorMessage } from "@/lib/data";
import { KTA_IDS } from "@/lib/defaults";
import { isFirebaseConfigured } from "@/lib/firebase";
import { formatValue } from "@/lib/format";
import { useFormFields, useSiteSettings } from "@/lib/hooks";
import { normalizeNia } from "@/lib/nia";
import type { PublicAnggota } from "@/lib/types";

type State =
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "found"; data: PublicAnggota }
  | { kind: "notfound"; nia: string }
  | { kind: "error"; message: string };

export default function CekDataView() {
  const params = useSearchParams();
  const router = useRouter();
  const initial = params.get("nia") ?? "";
  const [nia, setNia] = useState(initial);
  const [state, setState] = useState<State>({ kind: "idle" });
  const fields = useFormFields();
  const settings = useSiteSettings();
  const lastAuto = useRef<string | null>(null);

  const search = useCallback(async (raw: string) => {
    const q = normalizeNia(raw);
    if (!q) return;
    if (!isFirebaseConfigured) {
      setState({ kind: "error", message: "Database belum dikonfigurasi." });
      return;
    }
    setState({ kind: "loading" });
    try {
      const data = await findByNia(q);
      setState(data ? { kind: "found", data } : { kind: "notfound", nia: q });
    } catch (e) {
      setState({ kind: "error", message: firebaseErrorMessage(e) });
    }
  }, []);

  useEffect(() => {
    if (initial && lastAuto.current !== initial) {
      lastAuto.current = initial;
      search(initial);
    }
  }, [initial, search]);

  const extra =
    state.kind === "found"
      ? (fields ?? []).filter((f) => f.showInSearch && f.id !== "nama" && !KTA_IDS.has(f.id) && state.data.data[f.id])
      : [];

  return (
    <div className="space-y-10">
      <form
        className="flex flex-col gap-2 sm:flex-row"
        onSubmit={(e) => {
          e.preventDefault();
          const q = nia.trim();
          if (!q) return;
          lastAuto.current = q;
          router.replace(`/cek-data?nia=${encodeURIComponent(q)}`, { scroll: false });
          search(q);
        }}
      >
        <label htmlFor="nia" className="sr-only">
          Nomor Induk Anggota (NIA)
        </label>
        <input
          id="nia"
          className="input py-3.5 font-mono text-lg tracking-wider uppercase"
          placeholder="Masukkan NIA, mis. 20192001007"
          autoCapitalize="characters"
          autoComplete="off"
          enterKeyHint="search"
          value={nia}
          onChange={(e) => setNia(e.target.value)}
        />
        <button type="submit" className="btn-primary px-7 py-3.5" disabled={state.kind === "loading"}>
          {state.kind === "loading" ? <Spinner /> : <IconSearch />} Cari
        </button>
      </form>

      {state.kind === "loading" && (
        <p className="flex items-center gap-3 text-ink/60">
          <Spinner /> Mencari data…
        </p>
      )}

      {state.kind === "error" && (
        <p role="alert" className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800">
          {state.message}
        </p>
      )}

      {state.kind === "notfound" && (
        <div className="border-l-4 border-gold-400 bg-white px-6 py-7">
          <h2 className="font-display text-2xl font-medium text-navy-800">Data tidak ditemukan</h2>
          <p className="mt-2 font-serif text-ink/70">
            Tidak ada anggota dengan NIA <b className="font-mono text-sm text-ink">{state.nia}</b>. Periksa kembali nomor Anda,
            atau lakukan pendataan terlebih dahulu.
          </p>
          <Link href="/daftar" className="btn-primary mt-5">
            <IconForm /> Isi pendataan
          </Link>
        </div>
      )}

      {state.kind === "found" && (
        <div className="animate-rise space-y-8">
          <KtaViewer data={state.data} />

          {extra.length > 0 && (
            <dl className="mx-auto max-w-[560px] divide-y divide-ink/10 border-y border-ink/15">
              {extra.map((f) => (
                <div key={f.id} className="grid grid-cols-5 gap-3 py-3 text-sm">
                  <dt className="col-span-2 text-ink/55">{f.label}</dt>
                  <dd className="col-span-3 font-semibold break-words">{formatValue(f, state.data.data[f.id])}</dd>
                </div>
              ))}
            </dl>
          )}

          <p className="mx-auto max-w-[560px] text-center font-serif text-sm text-ink/55 italic">
            Jika terdapat kesalahan data, silakan hubungi pengurus{settings.kontakWa ? ` (${settings.kontakWa})` : ""}.
          </p>
        </div>
      )}
    </div>
  );
}
