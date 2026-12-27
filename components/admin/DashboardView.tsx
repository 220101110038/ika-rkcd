"use client";

/* eslint-disable @next/next/no-img-element -- pas foto anggota */
import Link from "next/link";
import { useEffect, useState } from "react";
import { listBeritaAdmin } from "@/lib/berita";
import { IconArrowRight, IconCheck, IconHash, IconUsers, Spinner } from "@/components/icons";
import { pasFotoUrl } from "@/lib/cloudinary";
import { formatDateTime } from "@/lib/format";
import { useNiaConfig } from "@/lib/hooks";
import { SCOPE_INFO } from "@/lib/nia";
import { PageHeader, StatusBadge } from "./ui";
import { useAnggotaList } from "./useAnggota";

export default function DashboardView() {
  const { list, error } = useAnggotaList();
  const nia = useNiaConfig();
  const [beritaMenunggu, setBeritaMenunggu] = useState(0);

  useEffect(() => {
    listBeritaAdmin()
      .then((l) => setBeritaMenunggu(l.filter((b) => b.status === "Menunggu").length))
      .catch(() => undefined);
  }, []);

  if (error) return <p className="card p-5 text-sm text-red-700">{error}</p>;
  if (!list) {
    return (
      <div className="flex items-center gap-3 py-20 text-navy-700">
        <Spinner /> Memuat data…
      </div>
    );
  }

  const pending = list.filter((a) => a.status === "Menunggu Verifikasi");
  const verified = list.filter((a) => a.status === "Terverifikasi").length;
  const perAngkatan = new Map<string, number>();
  for (const a of list) {
    if (a.status === "Nonaktif") continue;
    const k = a.data.angkatan || "-";
    perAngkatan.set(k, (perAngkatan.get(k) ?? 0) + 1);
  }
  const rows = [...perAngkatan.entries()].sort(([a], [b]) => b.localeCompare(a));
  const max = Math.max(1, ...rows.map(([, v]) => v));

  return (
    <>
      <PageHeader title="Dashboard" description="Ringkasan database Alumni PMII Chondrodimuko." />

      {beritaMenunggu > 0 && (
        <Link
          href="/admin/berita"
          className="mb-4 flex items-center justify-between gap-3 rounded-md border border-gold-500/40 bg-gold-200/40 px-4 py-3 text-sm text-gold-700 transition hover:bg-gold-200/70"
        >
          <span>
            <strong>{beritaMenunggu}</strong> tulisan kiriman pengunjung menunggu tinjauan redaktur.
          </span>
          <span className="inline-flex items-center gap-1 font-semibold">
            Tinjau <IconArrowRight />
          </span>
        </Link>
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Card label="Total Anggota" value={list.length} />
        <Card label="Terverifikasi" value={verified} />
        <Card label="Menunggu" value={pending.length} />
        <Card label="Angkatan" value={perAngkatan.size - (perAngkatan.has("-") ? 1 : 0)} />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.3fr_1fr]">
        <section className="card p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-sans text-sm font-bold tracking-[0.14em] text-ink uppercase">Menunggu Verifikasi</h2>
            <Link href="/admin/anggota?status=Menunggu%20Verifikasi" className="text-xs text-navy-700 hover:underline">
              Lihat semua
            </Link>
          </div>
          {pending.length === 0 ? (
            <p className="mt-6 flex items-center gap-2 text-sm text-ink/60">
              <IconCheck className="text-emerald-700" /> Semua data sudah diverifikasi.
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-ink/10">
              {pending.slice(0, 6).map((a) => (
                <li key={a.id} className="flex items-center gap-3 py-3">
                  {a.data.foto ? (
                    <img src={pasFotoUrl(a.data.foto, 80)} alt="" className="h-11 w-8 shrink-0 rounded object-cover" />
                  ) : (
                    <span className="flex h-11 w-8 shrink-0 items-center justify-center rounded bg-ink/[0.04] text-ink/45">
                      <IconUsers width={14} height={14} />
                    </span>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-ink">{a.nama}</p>
                    <p className="font-mono text-xs text-navy-700">{a.nia}</p>
                  </div>
                  <span className="hidden text-xs text-ink/45 sm:block">{formatDateTime(a.createdAt)}</span>
                  <StatusBadge status={a.status} />
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card p-5">
          <h2 className="font-sans text-sm font-bold tracking-[0.14em] text-ink uppercase">Per Angkatan</h2>
          {rows.length === 0 ? (
            <p className="mt-6 text-sm text-ink/60">Belum ada data.</p>
          ) : (
            <ul className="mt-4 space-y-2.5">
              {rows.map(([k, v]) => (
                <li key={k} className="grid grid-cols-[3.5rem_1fr_2.5rem] items-center gap-3 text-sm">
                  <span className="font-mono text-ink/80">{k}</span>
                  <span className="h-2 overflow-hidden rounded-full bg-ink/[0.04]">
                    <span
                      className="block h-full rounded-full bg-gradient-to-r from-navy-700 to-navy-700"
                      style={{ width: `${(v / max) * 100}%` }}
                    />
                  </span>
                  <span className="text-right font-mono text-navy-700">{v}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {nia && (
        <Link
          href="/admin/nia"
          className="card group mt-6 flex flex-wrap items-center gap-4 p-5 transition hover:border-navy-700/40"
        >
          <span className="flex h-11 w-11 items-center justify-center rounded-md bg-navy-700/[0.07] text-navy-700 ring-1 ring-navy-700/20">
            <IconHash />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-xs tracking-[0.14em] text-ink/60 uppercase">Rumus NIA aktif</p>
            <p className="mt-0.5 font-mono text-lg font-bold text-navy-800">{nia.format}</p>
            <p className="text-xs text-ink/45">{SCOPE_INFO[nia.scope].desc}</p>
          </div>
          <IconArrowRight className="text-ink/45 transition group-hover:translate-x-1 group-hover:text-navy-700" />
        </Link>
      )}
    </>
  );
}

function Card({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="card border-t-4 border-t-navy-800 p-5">
      <p className="text-sm text-ink/60">{label}</p>
      <p className="mt-1 font-display text-4xl font-semibold text-navy-800 tabular-nums">{value}</p>
    </div>
  );
}
