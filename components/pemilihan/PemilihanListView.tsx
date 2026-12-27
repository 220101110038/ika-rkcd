"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { IconArrowRight } from "@/components/icons";
import { firebaseErrorMessage } from "@/lib/data";
import { isFirebaseConfigured } from "@/lib/firebase";
import { listPemilihanPublik, type Pemilihan } from "@/lib/pemilihan";
import { FaseBadge, FotoKandidat, formatJadwal } from "./shared";

export default function PemilihanListView() {
  const [list, setList] = useState<Pemilihan[] | null>(null);
  const [now, setNow] = useState(0);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isFirebaseConfigured) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- status awal tanpa database
      setList([]);
      return;
    }
    listPemilihanPublik()
      .then((l) => {
        setNow(Date.now());
        setList(l);
      })
      .catch((e) => {
        setError(firebaseErrorMessage(e));
        setList([]);
      });
  }, []);

  if (list === null) {
    return <div className="card h-40 animate-pulse" aria-busy />;
  }

  if (error) return <p className="rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-800">{error}</p>;

  if (!list.length) {
    return (
      <div className="card p-10 text-center">
        <p className="font-display text-2xl text-navy-800">Belum ada pemilihan.</p>
        <p className="mt-2 font-serif text-ink/60">Jadwal pemilihan akan diumumkan pengurus di halaman ini.</p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {list.map((p) => (
        <Link key={p.id} href={`/pemilihan/${p.id}`} className="card group lift reveal block p-5 hover:border-ink/30 sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <FaseBadge p={p} now={now} />
            <span className="text-xs text-ink/50">{p.kandidat.length} kandidat</span>
          </div>
          <h2 className="mt-3 font-display text-2xl leading-snug font-semibold text-navy-800 group-hover:underline group-hover:decoration-gold-500 group-hover:underline-offset-4 sm:text-3xl">
            {p.judul}
          </h2>
          {(p.mulai || p.selesai) && (
            <p className="mt-2 text-sm text-ink/60">
              {p.mulai && <>Dibuka {formatJadwal(p.mulai)}</>}
              {p.mulai && p.selesai && <br className="sm:hidden" />}
              {p.selesai && <> · ditutup {formatJadwal(p.selesai)}</>}
            </p>
          )}
          <div className="mt-5 flex items-center justify-between gap-4">
            <div className="flex -space-x-3">
              {p.kandidat.slice(0, 6).map((k) => (
                <FotoKandidat key={k.id} k={k} className="h-12 w-12 rounded-full text-base ring-2 ring-white" />
              ))}
            </div>
            <span className="inline-flex items-center gap-1 text-sm font-semibold text-navy-700">
              Lihat kandidat <IconArrowRight />
            </span>
          </div>
        </Link>
      ))}
    </div>
  );
}
