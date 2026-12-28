"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import FotoInput from "@/components/form/FotoInput";
import { FotoKandidat } from "@/components/pemilihan/shared";
import {
  IconCheck,
  IconDown,
  IconDownload,
  IconExternal,
  IconPlus,
  IconRefresh,
  IconTrash,
  IconUp,
  Spinner,
} from "@/components/icons";
import { firebaseErrorMessage } from "@/lib/data";
import { formatDateTime, waLink } from "@/lib/format";
import {
  EMPTY_PEMILIHAN,
  MAX_KANDIDAT,
  SLOTS,
  gantiKode,
  getRekapAdmin,
  hapusPemilihan,
  listKode,
  listPemilihanAdmin,
  listSudahMemilih,
  resetSuara,
  simpanPemilihan,
  terbitkanKode,
  type Kandidat,
  type KodePemilih,
  type Pemilihan,
  type PemilihanInput,
  type Rekap,
} from "@/lib/pemilihan";
import { PageHeader, Toggle } from "./ui";
import { useAnggotaList } from "./useAnggota";

const STATUS_STYLE: Record<string, string> = {
  Draf: "bg-ink/5 text-ink/60 ring-ink/15",
  Dibuka: "bg-emerald-50 text-emerald-700 ring-emerald-600/25",
  Ditutup: "bg-navy-800/8 text-navy-800 ring-navy-800/20",
};

function Badge({ s }: { s: string }) {
  return <span className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ${STATUS_STYLE[s]}`}>{s}</span>;
}

/** Date → nilai input datetime-local (waktu lokal). */
function toLocal(d: Date | null): string {
  if (!d) return "";
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

const fromLocal = (s: string): Date | null => (s ? new Date(s) : null);

export default function PemilihanAdminView() {
  const [list, setList] = useState<Pemilihan[] | null>(null);
  const [error, setError] = useState("");
  const [open, setOpen] = useState<Pemilihan | "new" | null>(null);

  const reload = useCallback(async () => {
    try {
      const l = await listPemilihanAdmin();
      setList(l);
      setError("");
      return l;
    } catch (e) {
      setError(firebaseErrorMessage(e));
      return null;
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- muat data saat halaman dibuka
    void reload();
  }, [reload]);

  if (open) {
    return (
      <Detail
        key={open === "new" ? "new" : open.id}
        p={open === "new" ? null : open}
        onBack={() => setOpen(null)}
        onChanged={async (id) => {
          const l = await reload();
          if (id === null) setOpen(null);
          else setOpen(l?.find((x) => x.id === id) ?? null);
        }}
      />
    );
  }

  return (
    <div>
      <PageHeader
        title="Pemilihan"
        description="Pemilihan ketua secara daring. Hanya anggota yang terdata & memiliki NIA yang dapat memilih; satu NIA satu suara."
        actions={
          <button type="button" className="btn-primary" onClick={() => setOpen("new")}>
            <IconPlus /> Buat pemilihan
          </button>
        }
      />
      {error && <p className="mb-4 rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-800">{error}</p>}
      <div className="card divide-y divide-ink/8">
        {list === null && !error ? (
          <div className="flex items-center gap-2 p-6 text-sm text-ink/60">
            <Spinner /> Memuat…
          </div>
        ) : !list?.length ? (
          <p className="p-8 text-center text-sm text-ink/55">Belum ada pemilihan. Klik “Buat pemilihan” untuk memulai.</p>
        ) : (
          list.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setOpen(p)}
              className="flex w-full flex-wrap items-center gap-4 p-4 text-left transition hover:bg-paper"
            >
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-2">
                  <Badge s={p.status} />
                  <span className="text-xs text-ink/50">{p.kandidat.length} kandidat</span>
                </span>
                <span className="mt-1 block font-display text-lg text-navy-800">{p.judul || "(Tanpa judul)"}</span>
                <span className="block text-xs text-ink/55">
                  {p.mulai ? formatDateTime(p.mulai) : "Tanpa jadwal mulai"} — {p.selesai ? formatDateTime(p.selesai) : "tanpa batas"}
                </span>
              </span>
              <span className="text-sm font-semibold text-navy-700">Kelola →</span>
            </button>
          ))
        )}
      </div>
    </div>
  );
}

type Tab = "atur" | "kode" | "hasil";

function Detail({
  p,
  onBack,
  onChanged,
}: {
  p: Pemilihan | null;
  onBack: () => void;
  onChanged: (id: string | null) => void | Promise<void>;
}) {
  const [tab, setTab] = useState<Tab>("atur");
  const [rekap, setRekap] = useState<Rekap | null>(null);

  const loadRekap = useCallback(async () => {
    if (!p) return;
    try {
      setRekap(await getRekapAdmin(p.id));
    } catch {
      // abaikan
    }
  }, [p]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- muat rekap saat dibuka
    void loadRekap();
  }, [loadRekap]);

  const tabs: [Tab, string][] = p
    ? [
        ["atur", "Pengaturan & kandidat"],
        ...(p.verifikasi === "kode" ? [["kode", "Kode pemilih"] as [Tab, string]] : []),
        ["hasil", "Hasil & pemilih"],
      ]
    : [];

  return (
    <div>
      <button type="button" className="btn-ghost -ml-3 mb-2 px-3 text-sm" onClick={onBack}>
        ← Semua pemilihan
      </button>
      <PageHeader
        title={p ? p.judul || "Pemilihan" : "Pemilihan baru"}
        actions={
          p && p.status !== "Draf" ? (
            <Link href={`/pemilihan/${p.id}`} target="_blank" className="btn-outline">
              <IconExternal /> Halaman publik
            </Link>
          ) : undefined
        }
      />
      {tabs.length > 0 && (
        <div className="mb-5 flex gap-1 overflow-x-auto border-b border-ink/10">
          {tabs.map(([t, label]) => (
            <button
              key={t}
              type="button"
              onClick={() => {
                setTab(t);
                if (t === "hasil") void loadRekap();
              }}
              className={`-mb-px border-b-2 px-3.5 py-2.5 text-sm font-semibold whitespace-nowrap ${
                tab === t ? "border-gold-500 text-navy-800" : "border-transparent text-ink/55 hover:text-ink"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      )}
      {tab === "atur" && <Pengaturan p={p} votes={rekap?.total ?? 0} onSaved={onChanged} />}
      {tab === "kode" && p && <KodeTab p={p} />}
      {tab === "hasil" && p && <HasilTab p={p} rekap={rekap} reload={loadRekap} onDeleted={() => onChanged(null)} />}
    </div>
  );
}

function Pengaturan({
  p,
  votes,
  onSaved,
}: {
  p: Pemilihan | null;
  votes: number;
  onSaved: (id: string) => void | Promise<void>;
}) {
  const [d, setD] = useState<PemilihanInput>(() => (p ? { ...p, kandidat: p.kandidat.map((k) => ({ ...k })) } : { ...EMPTY_PEMILIHAN }));
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const locked = votes > 0;

  const set = <K extends keyof PemilihanInput>(k: K, v: PemilihanInput[K]) => setD((x) => ({ ...x, [k]: v }));
  const setK = (i: number, patch: Partial<Kandidat>) =>
    setD((x) => ({ ...x, kandidat: x.kandidat.map((k, j) => (j === i ? { ...k, ...patch } : k)) }));
  const move = (i: number, dir: -1 | 1) =>
    setD((x) => {
      const ks = [...x.kandidat];
      [ks[i], ks[i + dir]] = [ks[i + dir], ks[i]];
      return { ...x, kandidat: ks };
    });

  async function save() {
    setMsg(null);
    if (d.judul.trim().length < 3) return setMsg({ ok: false, text: "Judul pemilihan wajib diisi." });
    if (d.status !== "Draf" && d.kandidat.length < 1) return setMsg({ ok: false, text: "Tambahkan minimal satu kandidat." });
    if (d.kandidat.some((k) => !k.nama.trim())) return setMsg({ ok: false, text: "Setiap kandidat wajib memiliki nama." });
    if (d.mulai && d.selesai && d.selesai <= d.mulai) return setMsg({ ok: false, text: "Waktu selesai harus setelah waktu mulai." });
    setBusy(true);
    try {
      const id = await simpanPemilihan(p?.id ?? null, d);
      setMsg({ ok: true, text: "Tersimpan." });
      await onSaved(id);
    } catch (e) {
      setMsg({ ok: false, text: firebaseErrorMessage(e) });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
      <div className="space-y-6">
        <section className="card space-y-4 p-5">
          <h2 className="font-display text-lg text-navy-800">Informasi</h2>
          <div>
            <label className="label" htmlFor="p-judul">
              Judul
            </label>
            <input
              id="p-judul"
              className="input"
              value={d.judul}
              onChange={(e) => set("judul", e.target.value)}
              placeholder="mis. Pemilihan Ketua IKA-PMII Rayon KAWAH 2026–2028"
            />
          </div>
          <div>
            <label className="label" htmlFor="p-desk">
              Deskripsi / tata tertib singkat
            </label>
            <textarea id="p-desk" className="input" rows={3} value={d.deskripsi} onChange={(e) => set("deskripsi", e.target.value)} />
          </div>
        </section>

        <section className="card space-y-4 p-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-lg text-navy-800">
              Kandidat <span className="text-ink/40">({d.kandidat.length}/{MAX_KANDIDAT})</span>
            </h2>
            <button
              type="button"
              className="btn-outline min-h-9 px-3 text-sm"
              disabled={locked || d.kandidat.length >= MAX_KANDIDAT}
              onClick={() =>
                set("kandidat", [...d.kandidat, { id: SLOTS[d.kandidat.length], nama: "", nia: "", foto: "", visi: "", misi: "" }])
              }
            >
              <IconPlus /> Tambah
            </button>
          </div>
          {locked && (
            <p className="rounded-md border border-gold-500/40 bg-gold-200/40 p-3 text-xs text-gold-700">
              Sudah ada {votes} suara masuk. Urutan & jumlah kandidat dikunci agar suara tidak tertukar; nama, foto, visi, dan misi
              masih bisa disunting.
            </p>
          )}
          {d.kandidat.length === 0 && <p className="text-sm text-ink/55">Belum ada kandidat.</p>}
          {d.kandidat.map((k, i) => (
            <div key={i} className="rounded-md border border-ink/12 bg-paper/50 p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gold-400 font-display text-navy-900">{i + 1}</span>
                {!locked && (
                  <div className="flex gap-1">
                    <button type="button" className="btn-ghost min-h-8 px-2" disabled={i === 0} onClick={() => move(i, -1)} aria-label="Naikkan">
                      <IconUp />
                    </button>
                    <button
                      type="button"
                      className="btn-ghost min-h-8 px-2"
                      disabled={i === d.kandidat.length - 1}
                      onClick={() => move(i, 1)}
                      aria-label="Turunkan"
                    >
                      <IconDown />
                    </button>
                    <button
                      type="button"
                      className="btn-ghost min-h-8 px-2 text-red-700"
                      onClick={() => set("kandidat", d.kandidat.filter((_, j) => j !== i))}
                      aria-label="Hapus kandidat"
                    >
                      <IconTrash />
                    </button>
                  </div>
                )}
              </div>
              <div className="@container mt-3">
                <div className="grid gap-4 @lg:grid-cols-[140px_minmax(0,1fr)] @lg:items-start">
                <div className="mx-auto w-[140px] @lg:mx-0">
                  <FotoInput id={`k-foto-${i}`} value={k.foto} onChange={(v) => setK(i, { foto: v })} scope="pengaturan" stacked />
                </div>
                <div className="@container min-w-0 space-y-3">
                  <div className="grid gap-3 @sm:grid-cols-[minmax(0,1fr)_160px]">
                    <input className="input" placeholder="Nama kandidat" value={k.nama} onChange={(e) => setK(i, { nama: e.target.value })} />
                    <input
                      className="input font-mono text-sm uppercase"
                      placeholder="NIA"
                      value={k.nia}
                      onChange={(e) => setK(i, { nia: e.target.value })}
                    />
                  </div>
                  <textarea className="input text-sm" rows={2} placeholder="Visi" value={k.visi} onChange={(e) => setK(i, { visi: e.target.value })} />
                  <textarea
                    className="input text-sm"
                    rows={3}
                    placeholder="Misi (satu per baris)"
                    value={k.misi}
                    onChange={(e) => setK(i, { misi: e.target.value })}
                  />
                </div>
              </div>
              </div>
            </div>
          ))}
        </section>
      </div>

      <div className="space-y-6 xl:sticky xl:top-6 xl:self-start">
        <section className="card space-y-4 p-5">
          <h2 className="font-display text-lg text-navy-800">Status & jadwal</h2>
          <div>
            <span className="label">Status</span>
            <div className="grid grid-cols-3 gap-1.5">
              {(["Draf", "Dibuka", "Ditutup"] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => set("status", s)}
                  className={`rounded-md border px-2 py-2 text-sm font-semibold ${
                    d.status === s ? "border-navy-800 bg-navy-800 text-white" : "border-ink/20 bg-white text-ink/70"
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
            <p className="mt-1.5 text-xs text-ink/55">
              Draf tidak terlihat publik. Dibuka = suara diterima selama dalam jadwal. Ditutup = pemungutan berakhir.
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-1">
            <div>
              <label className="label" htmlFor="p-mulai">
                Mulai (opsional)
              </label>
              <input
                id="p-mulai"
                type="datetime-local"
                className="input"
                value={toLocal(d.mulai)}
                onChange={(e) => set("mulai", fromLocal(e.target.value))}
              />
            </div>
            <div>
              <label className="label" htmlFor="p-selesai">
                Selesai (opsional)
              </label>
              <input
                id="p-selesai"
                type="datetime-local"
                className="input"
                value={toLocal(d.selesai)}
                onChange={(e) => set("selesai", fromLocal(e.target.value))}
              />
            </div>
          </div>
        </section>

        <section className="card space-y-4 p-5">
          <h2 className="font-display text-lg text-navy-800">Syarat pemilih</h2>
          <div className="space-y-2">
            {(
              [
                ["kode", "NIA + kode pemilih", "Disarankan. Panitia membagikan kode rahasia 6 karakter ke tiap anggota (tab Kode pemilih)."],
                [
                  "tanggalLahir",
                  "NIA + tanggal lahir",
                  "Praktis tanpa membagikan kode, tetapi kurang aman: tanggal lahir tampil di KTA sehingga bisa diketahui orang lain.",
                ],
              ] as const
            ).map(([v, label, desc]) => (
              <label
                key={v}
                className={`flex cursor-pointer gap-3 rounded-md border p-3 ${d.verifikasi === v ? "border-navy-800 bg-navy-800/[0.04]" : "border-ink/15"}`}
              >
                <input
                  type="radio"
                  name="verifikasi"
                  className="mt-1 accent-navy-800"
                  checked={d.verifikasi === v}
                  onChange={() => set("verifikasi", v)}
                />
                <span>
                  <span className="block text-sm font-semibold">{label}</span>
                  <span className="block text-xs text-ink/55">{desc}</span>
                </span>
              </label>
            ))}
          </div>
          <Toggle
            checked={d.hanyaTerverifikasi}
            onChange={(v) => set("hanyaTerverifikasi", v)}
            label="Hanya anggota terverifikasi"
            description="Anggota berstatus “Menunggu Verifikasi” belum boleh memilih."
          />
          <Toggle
            checked={d.tampilkanHasil}
            onChange={(v) => set("tampilkanHasil", v)}
            label="Tampilkan hasil ke publik"
            description="Perolehan suara terlihat di halaman pemilihan. Biasanya diaktifkan setelah ditutup."
          />
        </section>

        {msg && (
          <p
            className={`rounded-md border p-3 text-sm ${
              msg.ok ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-red-200 bg-red-50 text-red-800"
            }`}
          >
            {msg.text}
          </p>
        )}
        <button type="button" className="btn-primary w-full" onClick={save} disabled={busy}>
          {busy ? <Spinner /> : <IconCheck />} Simpan pemilihan
        </button>
      </div>
    </div>
  );
}

function downloadCsv(name: string, rows: string[][]) {
  const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
  const url = URL.createObjectURL(new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

function KodeTab({ p }: { p: Pemilihan }) {
  const { list: anggota, error: errAnggota } = useAnggotaList();
  const [kode, setKode] = useState<KodePemilih[] | null>(null);
  const [voted, setVoted] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState("");
  const [msg, setMsg] = useState("");
  const [q, setQ] = useState("");

  const load = useCallback(async () => {
    try {
      const [k, v] = await Promise.all([listKode(p.id), listSudahMemilih(p.id)]);
      setKode(k);
      setVoted(new Set(v.map((x) => x.nia)));
    } catch (e) {
      setMsg(firebaseErrorMessage(e));
    }
  }, [p.id]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- muat kode saat tab dibuka
    void load();
  }, [load]);

  const byNia = useMemo(() => new Map((anggota ?? []).map((a) => [a.nia, a])), [anggota]);
  const berhak = useMemo(
    () => (anggota ?? []).filter((a) => a.nia && a.status !== "Nonaktif" && (!p.hanyaTerverifikasi || a.status === "Terverifikasi")),
    [anggota, p.hanyaTerverifikasi],
  );
  const belumPunya = kode ? berhak.filter((a) => !kode.some((k) => k.nia === a.nia)).length : 0;

  const pesan = (k: KodePemilih) =>
    `Assalamu'alaikum ${k.nama}.\n\nKode pemilih Anda untuk "${p.judul}":\n\n*${k.kode}*\nNIA: ${k.nia}\n\nGunakan di ${window.location.origin}/pemilihan/${p.id}\nKode ini rahasia, jangan dibagikan.`;

  async function terbitkan() {
    if (!anggota || !kode) return;
    setBusy("terbit");
    setMsg("");
    try {
      const n = await terbitkanKode(p, anggota, kode);
      setMsg(n ? `${n} kode baru diterbitkan.` : "Semua anggota yang berhak sudah memiliki kode.");
      await load();
    } catch (e) {
      setMsg(firebaseErrorMessage(e));
    } finally {
      setBusy("");
    }
  }

  async function ganti(k: KodePemilih) {
    if (!confirm(`Buat kode baru untuk ${k.nama}? Kode lama tidak berlaku lagi.`)) return;
    setBusy(k.nia);
    try {
      await gantiKode(p.id, k);
      await load();
    } catch (e) {
      setMsg(firebaseErrorMessage(e));
    } finally {
      setBusy("");
    }
  }

  const shown = (kode ?? []).filter((k) => {
    const n = q.trim().toLowerCase();
    return !n || k.nia.toLowerCase().includes(n) || k.nama.toLowerCase().includes(n);
  });

  return (
    <div className="space-y-4">
      <div className="card flex flex-wrap items-center justify-between gap-4 p-5">
        <div className="text-sm text-ink/70">
          <p>
            <strong className="text-ink">{berhak.length}</strong> anggota berhak memilih ·{" "}
            <strong className="text-ink">{kode?.length ?? "…"}</strong> kode diterbitkan ·{" "}
            <strong className="text-ink">{voted.size}</strong> sudah memilih
          </p>
          <p className="mt-1 text-xs text-ink/50">
            Kode bersifat rahasia dan hanya terlihat oleh pengurus. Kirim ke tiap anggota lewat WhatsApp.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className="btn-outline"
            disabled={!kode?.length}
            onClick={() =>
              downloadCsv(`kode-pemilih-${p.id}.csv`, [
                ["NIA", "Nama", "Kode", "No. WA", "Sudah memilih"],
                ...(kode ?? []).map((k) => [
                  k.nia,
                  k.nama,
                  k.kode,
                  String(byNia.get(k.nia)?.data.noWa ?? ""),
                  voted.has(k.nia) ? "Ya" : "Belum",
                ]),
              ])
            }
          >
            <IconDownload /> CSV
          </button>
          <button type="button" className="btn-primary" onClick={terbitkan} disabled={!anggota || !kode || !!busy}>
            {busy === "terbit" ? <Spinner /> : <IconPlus />} Terbitkan kode{belumPunya ? ` (${belumPunya})` : ""}
          </button>
        </div>
      </div>
      {(msg || errAnggota) && <p className="rounded-md border border-ink/10 bg-white p-3 text-sm text-ink/75">{msg || errAnggota}</p>}

      <input className="input max-w-xs py-2 text-sm" placeholder="Cari NIA / nama…" value={q} onChange={(e) => setQ(e.target.value)} />

      <div className="card overflow-x-auto">
        <table className="w-full min-w-[640px] text-sm">
          <thead className="border-b border-ink/10 text-left text-xs tracking-wider text-ink/50 uppercase">
            <tr>
              <th className="p-3">NIA</th>
              <th className="p-3">Nama</th>
              <th className="p-3">Kode</th>
              <th className="p-3">Status</th>
              <th className="p-3 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink/8">
            {kode === null ? (
              <tr>
                <td colSpan={5} className="p-6 text-ink/55">
                  <Spinner /> Memuat…
                </td>
              </tr>
            ) : shown.length === 0 ? (
              <tr>
                <td colSpan={5} className="p-6 text-center text-ink/55">
                  Belum ada kode. Klik “Terbitkan kode”.
                </td>
              </tr>
            ) : (
              shown.map((k) => {
                const wa = String(byNia.get(k.nia)?.data.noWa ?? "");
                const link = wa ? waLink(wa) : "";
                return (
                  <tr key={k.nia}>
                    <td className="p-3 font-mono text-xs">{k.nia}</td>
                    <td className="p-3">{k.nama}</td>
                    <td className="p-3 font-mono font-semibold tracking-[0.2em]">{k.kode}</td>
                    <td className="p-3">
                      {voted.has(k.nia) ? (
                        <span className="text-xs font-semibold text-emerald-700">Sudah memilih</span>
                      ) : (
                        <span className="text-xs text-ink/50">Belum</span>
                      )}
                    </td>
                    <td className="p-3">
                      <div className="flex justify-end gap-1">
                        {link && (
                          <a
                            href={`${link}?text=${encodeURIComponent(pesan(k))}`}
                            target="_blank"
                            rel="noreferrer"
                            className="btn-outline min-h-8 px-2.5 text-xs"
                          >
                            Kirim WA
                          </a>
                        )}
                        <button
                          type="button"
                          className="btn-ghost min-h-8 px-2"
                          title="Buat kode baru"
                          onClick={() => ganti(k)}
                          disabled={voted.has(k.nia) || !!busy}
                        >
                          {busy === k.nia ? <Spinner /> : <IconRefresh />}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function HasilTab({
  p,
  rekap,
  reload,
  onDeleted,
}: {
  p: Pemilihan;
  rekap: Rekap | null;
  reload: () => Promise<void>;
  onDeleted: () => void | Promise<void>;
}) {
  const [voters, setVoters] = useState<{ nia: string; waktu: Date | null }[] | null>(null);
  const [busy, setBusy] = useState("");
  const [msg, setMsg] = useState("");

  const loadVoters = useCallback(async () => {
    try {
      const v = await listSudahMemilih(p.id);
      setVoters(v.sort((a, b) => (b.waktu?.getTime() ?? 0) - (a.waktu?.getTime() ?? 0)));
    } catch (e) {
      setMsg(firebaseErrorMessage(e));
    }
  }, [p.id]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- muat daftar pemilih saat tab dibuka
    void loadVoters();
  }, [loadVoters]);

  const total = rekap?.total ?? 0;
  const max = Math.max(1, ...p.kandidat.map((k) => rekap?.suara[k.id] ?? 0));
  const ranked = [...p.kandidat.map((k, i) => ({ k, i, n: rekap?.suara[k.id] ?? 0 }))].sort((a, b) => b.n - a.n);

  async function reset() {
    if (prompt(`Ketik RESET untuk menghapus seluruh ${total} suara pada "${p.judul}".`) !== "RESET") return;
    setBusy("reset");
    try {
      await resetSuara(p.id);
      await Promise.all([reload(), loadVoters()]);
      setMsg("Seluruh suara telah dikosongkan.");
    } catch (e) {
      setMsg(firebaseErrorMessage(e));
    } finally {
      setBusy("");
    }
  }

  async function remove() {
    if (prompt(`Ketik HAPUS untuk menghapus pemilihan "${p.judul}" beserta seluruh suara & kodenya.`) !== "HAPUS") return;
    setBusy("hapus");
    try {
      await hapusPemilihan(p.id);
      await onDeleted();
    } catch (e) {
      setMsg(firebaseErrorMessage(e));
      setBusy("");
    }
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_340px]">
      <section className="card p-5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg text-navy-800">Perolehan suara</h2>
            <p className="text-sm text-ink/60">{total} suara masuk</p>
          </div>
          <button type="button" className="btn-ghost min-h-9 px-3 text-sm" onClick={() => Promise.all([reload(), loadVoters()])}>
            <IconRefresh /> Muat ulang
          </button>
        </div>
        <ul className="mt-5 space-y-4">
          {ranked.map(({ k, i, n }) => (
            <li key={k.id} className="flex items-center gap-4">
              <FotoKandidat k={k} className="h-12 w-12 shrink-0 rounded-full text-base" />
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="truncate font-semibold">
                    {i + 1}. {k.nama}
                  </span>
                  <span className="shrink-0 font-mono text-sm">
                    {n} <span className="text-ink/50">· {total ? ((n / total) * 100).toFixed(1) : "0.0"}%</span>
                  </span>
                </div>
                <div className="mt-1.5 h-3 overflow-hidden rounded-full bg-ink/8">
                  <div className={`h-full rounded-full ${n === max && n > 0 ? "bg-gold-500" : "bg-navy-700"}`} style={{ width: `${(n / max) * 100}%` }} />
                </div>
              </div>
            </li>
          ))}
        </ul>
        {!p.tampilkanHasil && (
          <p className="mt-5 text-xs text-ink/50">Hasil ini belum terlihat publik. Aktifkan “Tampilkan hasil ke publik” di tab Pengaturan.</p>
        )}
      </section>

      <div className="space-y-6">
        <section className="card p-5">
          <h2 className="font-display text-lg text-navy-800">Daftar hadir</h2>
          <p className="text-xs text-ink/55">NIA yang sudah memilih — tanpa pilihannya.</p>
          <div className="mt-3 max-h-80 divide-y divide-ink/8 overflow-y-auto text-sm">
            {voters === null ? (
              <p className="py-3 text-ink/55">
                <Spinner /> Memuat…
              </p>
            ) : voters.length === 0 ? (
              <p className="py-3 text-ink/55">Belum ada yang memilih.</p>
            ) : (
              voters.map((v) => (
                <div key={v.nia} className="flex justify-between gap-2 py-2">
                  <span className="font-mono text-xs">{v.nia}</span>
                  <span className="text-xs text-ink/50">{formatDateTime(v.waktu)}</span>
                </div>
              ))
            )}
          </div>
        </section>

        <section className="card space-y-3 border-red-200 p-5">
          <h2 className="font-display text-lg text-red-800">Zona berbahaya</h2>
          <button type="button" className="btn-outline w-full text-red-700" onClick={reset} disabled={!!busy}>
            {busy === "reset" ? <Spinner /> : <IconRefresh />} Kosongkan seluruh suara
          </button>
          <button type="button" className="btn-danger w-full" onClick={remove} disabled={!!busy}>
            {busy === "hapus" ? <Spinner /> : <IconTrash />} Hapus pemilihan
          </button>
          {msg && <p className="text-sm text-ink/70">{msg}</p>}
        </section>
      </div>
    </div>
  );
}
