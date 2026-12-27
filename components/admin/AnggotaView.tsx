"use client";

/* eslint-disable @next/next/no-img-element -- pas foto anggota */
import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import FieldInput from "@/components/form/FieldInput";
import {
  IconCheck,
  IconDownload,
  IconEdit,
  IconPlus,
  IconRefresh,
  IconSearch,
  IconTrash,
  IconUsers,
  IconX,
  Spinner,
} from "@/components/icons";
import KtaViewer from "@/components/kta/KtaViewer";
import { pasFotoUrl } from "@/lib/cloudinary";
import {
  adminDeleteAnggota,
  adminSetStatus,
  adminUpdateAnggota,
  firebaseErrorMessage,
  registerAnggota,
  type NiaMode,
} from "@/lib/data";
import { KTA_IDS } from "@/lib/defaults";
import { formatDateTime, formatValue } from "@/lib/format";
import { useFormFields, useNiaConfig } from "@/lib/hooks";
import { partsFromValues, renderNia, urutDigits } from "@/lib/nia";
import { STATUS_LIST, type Anggota, type FieldValues, type FormField, type StatusAnggota } from "@/lib/types";
import { validateValues } from "@/lib/validate";
import { Modal, PageHeader, StatusBadge } from "./ui";
import { useAnggotaList } from "./useAnggota";

export default function AnggotaView() {
  const params = useSearchParams();
  const { list, error, reload } = useAnggotaList();
  const fields = useFormFields();
  const [q, setQ] = useState("");
  const [angkatan, setAngkatan] = useState("");
  const [status, setStatus] = useState(params.get("status") ?? "");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);
  const [detail, setDetail] = useState<Anggota | null>(null);
  const [adding, setAdding] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const angkatanList = useMemo(
    () => [...new Set((list ?? []).map((a) => a.data.angkatan).filter(Boolean))].sort().reverse(),
    [list],
  );

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    return (list ?? []).filter(
      (a) =>
        (!angkatan || a.data.angkatan === angkatan) &&
        (!status || a.status === status) &&
        (!term ||
          a.nama.toLowerCase().includes(term) ||
          a.nia.toLowerCase().includes(term) ||
          (a.data.noWa ?? "").includes(term) ||
          (a.data.domisili ?? "").toLowerCase().includes(term)),
    );
  }, [list, q, angkatan, status]);

  const flash = (m: string) => {
    setToast(m);
    setTimeout(() => setToast(null), 3500);
  };

  const bulk = async (s: StatusAnggota) => {
    const items = (list ?? []).filter((a) => selected.has(a.id));
    if (!items.length) return;
    setBusy(true);
    try {
      await adminSetStatus(items, s);
      setSelected(new Set());
      await reload();
      flash(`${items.length} anggota diubah menjadi "${s}".`);
    } catch (e) {
      flash(firebaseErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const quickVerify = async (a: Anggota) => {
    setBusy(true);
    try {
      await adminSetStatus([a], "Terverifikasi");
      await reload();
      flash(`${a.nama} terverifikasi.`);
    } catch (e) {
      flash(firebaseErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const allChecked = filtered.length > 0 && filtered.every((a) => selected.has(a.id));
  const toggleAll = () =>
    setSelected((s) => {
      const next = new Set(s);
      if (allChecked) filtered.forEach((a) => next.delete(a.id));
      else filtered.forEach((a) => next.add(a.id));
      return next;
    });
  const toggle = (id: string) =>
    setSelected((s) => {
      const next = new Set(s);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  return (
    <>
      <PageHeader
        title="Database Anggota"
        description="Kelola data Alumni & Kader. NIA dibuat otomatis sesuai rumus pada menu Rumus NIA."
        actions={
          <>
            <button type="button" className="btn-outline" onClick={() => reload()} disabled={busy}>
              <IconRefresh /> Muat Ulang
            </button>
            <button
              type="button"
              className="btn-outline"
              onClick={() => fields && exportCsv(filtered, fields)}
              disabled={!filtered.length}
            >
              <IconDownload /> Ekspor CSV
            </button>
            <button type="button" className="btn-primary" onClick={() => setAdding(true)} disabled={!fields}>
              <IconPlus /> Tambah Anggota
            </button>
          </>
        }
      />

      <div className="card mb-4 grid gap-3 p-4 sm:grid-cols-[1fr_auto_auto]">
        <div className="relative">
          <IconSearch className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-ink/45" />
          <input
            className="input pl-10"
            placeholder="Cari nama, NIA, WA, domisili…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            aria-label="Cari anggota"
          />
        </div>
        <select
          className="input sm:w-40"
          value={angkatan}
          onChange={(e) => setAngkatan(e.target.value)}
          aria-label="Filter angkatan"
        >
          <option value="">Semua angkatan</option>
          {angkatanList.map((a) => (
            <option key={a} value={a}>
              Angkatan {a}
            </option>
          ))}
        </select>
        <select className="input sm:w-52" value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter status">
          <option value="">Semua status</option>
          {STATUS_LIST.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      {selected.size > 0 && (
        <div className="card mb-4 flex flex-wrap items-center gap-2 border-navy-700/40 p-3 text-sm">
          <span className="px-2 font-medium text-navy-700">{selected.size} dipilih</span>
          <button type="button" className="btn-primary min-h-9 px-3 py-1.5" onClick={() => bulk("Terverifikasi")} disabled={busy}>
            <IconCheck /> Verifikasi
          </button>
          <button type="button" className="btn-outline min-h-9 px-3 py-1.5" onClick={() => bulk("Nonaktif")} disabled={busy}>
            Nonaktifkan
          </button>
          <button
            type="button"
            className="btn-outline min-h-9 px-3 py-1.5"
            onClick={() => bulk("Menunggu Verifikasi")}
            disabled={busy}
          >
            Jadikan Menunggu
          </button>
          <button type="button" className="btn-ghost ml-auto min-h-9 px-3 py-1.5" onClick={() => setSelected(new Set())}>
            <IconX /> Batal
          </button>
        </div>
      )}

      {error ? (
        <p className="card p-5 text-sm text-red-700">{error}</p>
      ) : !list ? (
        <div className="flex items-center gap-3 py-16 text-navy-700">
          <Spinner /> Memuat data…
        </div>
      ) : filtered.length === 0 ? (
        <div className="card p-10 text-center text-sm text-ink/60">
          <IconUsers className="mx-auto mb-3 h-8 w-8 text-ink/45" />
          {list.length === 0 ? "Belum ada anggota terdaftar." : "Tidak ada data yang cocok dengan filter."}
        </div>
      ) : (
        <div className="card overflow-hidden">
          <p className="border-b border-ink/10 px-4 py-2.5 text-xs text-ink/45">
            Menampilkan {filtered.length} dari {list.length} anggota
          </p>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-sm">
              <thead>
                <tr className="border-b border-ink/10 text-left text-[11px] tracking-[0.14em] text-ink/60 uppercase">
                  <th className="w-10 px-4 py-3">
                    <input
                      type="checkbox"
                      checked={allChecked}
                      onChange={toggleAll}
                      aria-label="Pilih semua"
                      className="accent-[#0d1b5c]"
                    />
                  </th>
                  <th className="px-2 py-3">Anggota</th>
                  <th className="px-3 py-3">NIA</th>
                  <th className="px-3 py-3">Angkatan</th>
                  <th className="px-3 py-3">Status</th>
                  <th className="px-3 py-3">Terdaftar</th>
                  <th className="px-4 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink/10">
                {filtered.map((a) => (
                  <tr key={a.id} className={`transition hover:bg-ink/[0.03] ${selected.has(a.id) ? "bg-navy-700/[0.07]" : ""}`}>
                    <td className="px-4 py-3">
                      <input
                        type="checkbox"
                        checked={selected.has(a.id)}
                        onChange={() => toggle(a.id)}
                        aria-label={`Pilih ${a.nama}`}
                        className="accent-[#0d1b5c]"
                      />
                    </td>
                    <td className="px-2 py-3">
                      <button type="button" onClick={() => setDetail(a)} className="flex items-center gap-3 text-left">
                        {a.data.foto ? (
                          <img
                            src={pasFotoUrl(a.data.foto, 80)}
                            alt=""
                            className="h-11 w-8 shrink-0 rounded object-cover ring-1 ring-ink/10"
                          />
                        ) : (
                          <span className="flex h-11 w-8 shrink-0 items-center justify-center rounded bg-ink/[0.04] text-ink/45">
                            <IconUsers width={14} height={14} />
                          </span>
                        )}
                        <span className="min-w-0">
                          <span className="block max-w-[220px] truncate font-medium text-ink hover:text-navy-700">{a.nama}</span>
                          <span className="block text-xs text-ink/45">{a.data.prodi || "-"}</span>
                        </span>
                      </button>
                    </td>
                    <td className="px-3 py-3 font-mono text-[13px] font-bold whitespace-nowrap text-navy-800">{a.nia || "-"}</td>
                    <td className="px-3 py-3 font-mono text-ink/80">{a.data.angkatan || "-"}</td>
                    <td className="px-3 py-3">
                      <StatusBadge status={a.status} />
                    </td>
                    <td className="px-3 py-3 text-xs whitespace-nowrap text-ink/60">{formatDateTime(a.createdAt)}</td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1">
                        {a.status === "Menunggu Verifikasi" && (
                          <button
                            type="button"
                            className="btn-ghost min-h-8 px-2.5 py-1 text-emerald-700"
                            onClick={() => quickVerify(a)}
                            disabled={busy}
                            title="Verifikasi"
                          >
                            <IconCheck /> <span className="hidden xl:inline">Verifikasi</span>
                          </button>
                        )}
                        <button
                          type="button"
                          className="btn-ghost min-h-8 px-2.5 py-1"
                          onClick={() => setDetail(a)}
                          title="Detail & ubah"
                        >
                          <IconEdit />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {detail && fields && (
        <DetailModal
          key={detail.id}
          anggota={detail}
          fields={fields}
          onClose={() => setDetail(null)}
          onSaved={async (m) => {
            setDetail(null);
            await reload();
            flash(m);
          }}
        />
      )}
      {adding && fields && (
        <AddModal
          fields={fields}
          onClose={() => setAdding(false)}
          onSaved={async (m) => {
            setAdding(false);
            await reload();
            flash(m);
          }}
        />
      )}

      {toast && (
        <div
          role="status"
          className="fixed right-4 bottom-4 z-[60] animate-rise rounded-md border border-navy-700/40 bg-white px-4 py-3 text-sm text-navy-700 shadow-2xl"
        >
          {toast}
        </div>
      )}
    </>
  );
}

/* ------------------------------------------------------------------ Detail --- */

function DetailModal({
  anggota: a,
  fields,
  onClose,
  onSaved,
}: {
  anggota: Anggota;
  fields: FormField[];
  onClose: () => void;
  onSaved: (msg: string) => void;
}) {
  const nia = useNiaConfig();
  const [values, setValues] = useState<FieldValues>({ ...a.data, nama: a.nama });
  const [status, setStatus] = useState<StatusAnggota>(a.status);
  const [mode, setMode] = useState<NiaMode["kind"]>("keep");
  const [manual, setManual] = useState(a.nia);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmDel, setConfirmDel] = useState(false);
  const [tab, setTab] = useState<"kta" | "ubah">("kta");

  const pub = {
    nia: a.nia,
    nama: a.nama,
    status: a.status,
    data: a.data,
    diverifikasi: a.diverifikasi,
    updatedAt: a.updatedAt,
  };

  const regenPreview = (() => {
    if (!nia) return "";
    const r = renderNia(nia.format, partsFromValues(values, a.createdAt ?? new Date(2026, 0, 1)), null);
    return typeof r === "string" ? r.replace("#", "#".repeat(urutDigits(nia.format) ?? 4)) : r.error;
  })();

  const save = async () => {
    setError(null);
    const errs = validateValues(fields, values, nia?.format);
    // Data lama/impor boleh belum lengkap selain nama
    if (errs.nama) {
      setErrors(errs);
      return;
    }
    setErrors({});
    setBusy(true);
    try {
      const m: NiaMode = mode === "manual" ? { kind: "manual", nia: manual } : { kind: mode };
      const clean: FieldValues = {};
      for (const f of fields) if (values[f.id]?.trim()) clean[f.id] = values[f.id].trim();
      const baru = await adminUpdateAnggota(fields, a, clean, status, m);
      onSaved(baru !== a.nia ? `Data disimpan. NIA baru: ${baru}` : "Data anggota disimpan.");
    } catch (e) {
      setError(firebaseErrorMessage(e));
      setBusy(false);
    }
  };

  const del = async () => {
    setBusy(true);
    try {
      await adminDeleteAnggota(a);
      onSaved(`${a.nama} dihapus.`);
    } catch (e) {
      setError(firebaseErrorMessage(e));
      setBusy(false);
    }
  };

  return (
    <Modal open onClose={onClose} title={a.nama} wide>
      <div className="mb-5 flex gap-1 rounded-md bg-ink/[0.04] p-1 text-sm">
        {(["kta", "ubah"] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`flex-1 rounded-lg px-3 py-2 font-medium transition ${tab === t ? "bg-navy-700/[0.07] text-ink" : "text-ink/60"}`}
          >
            {t === "kta" ? "KTA & Ringkasan" : "Ubah Data"}
          </button>
        ))}
      </div>

      {tab === "kta" ? (
        <div className="space-y-6">
          <KtaViewer data={pub} allowDownload />
          <dl className="grid gap-x-6 gap-y-3 rounded-md border border-ink/10 p-4 text-sm sm:grid-cols-2">
            {fields
              .filter((f) => f.type !== "image")
              .map((f) => (
                <div key={f.id} className="min-w-0">
                  <dt className="text-[11px] tracking-[0.14em] text-ink/45 uppercase">{f.label}</dt>
                  <dd className="mt-0.5 break-words text-ink/80">
                    {formatValue(f, f.id === "nama" ? a.nama : a.data[f.id])}
                    {!f.showInSearch && !KTA_IDS.has(f.id) && f.id !== "nama" && (
                      <span className="ml-2 text-[10px] text-ink/45">(privat)</span>
                    )}
                  </dd>
                </div>
              ))}
            <div>
              <dt className="text-[11px] tracking-[0.14em] text-ink/45 uppercase">Terdaftar</dt>
              <dd className="mt-0.5 text-ink/80">{formatDateTime(a.createdAt)}</dd>
            </div>
            <div>
              <dt className="text-[11px] tracking-[0.14em] text-ink/45 uppercase">Nomor urut</dt>
              <dd className="mt-0.5 font-mono text-ink/80">
                {a.urut || "-"} <span className="text-xs text-ink/45">({a.kunciUrut || "manual"})</span>
              </dd>
            </div>
          </dl>
        </div>
      ) : (
        <div className="space-y-5">
          <div>
            <label className="label" htmlFor="status">
              Status Keanggotaan
            </label>
            <select id="status" className="input" value={status} onChange={(e) => setStatus(e.target.value as StatusAnggota)}>
              {STATUS_LIST.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </div>

          <fieldset className="rounded-md border border-gold-500/60 bg-gold-200/40 p-4">
            <legend className="px-2 text-xs font-semibold tracking-[0.14em] text-gold-700 uppercase">
              NIA saat ini: <span className="font-mono">{a.nia}</span>
            </legend>
            <div className="space-y-2.5 text-sm">
              <Radio checked={mode === "keep"} onChange={() => setMode("keep")} label="Pertahankan NIA" />
              <Radio
                checked={mode === "regenerate"}
                onChange={() => setMode("regenerate")}
                label="Buat ulang dari rumus (nomor urut baru)"
                hint={`Hasil: ${regenPreview}`}
              />
              <Radio checked={mode === "manual"} onChange={() => setMode("manual")} label="Isi NIA manual (mis. data lama)" />
              {mode === "manual" && (
                <input
                  className="input font-mono tracking-[0.1em] uppercase"
                  value={manual}
                  onChange={(e) => setManual(e.target.value)}
                  aria-label="NIA manual"
                />
              )}
            </div>
          </fieldset>

          <div className="grid gap-5 sm:grid-cols-2">
            {fields.map((f) => (
              <div key={f.id} className={f.type === "textarea" || f.type === "image" ? "sm:col-span-2" : ""}>
                <FieldInput
                  field={f}
                  value={values[f.id] ?? ""}
                  onChange={(v) => setValues((s) => ({ ...s, [f.id]: v }))}
                  error={errors[f.id]}
                />
              </div>
            ))}
          </div>

          {error && <p className="rounded-md bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

          <div className="flex flex-wrap items-center gap-2 border-t border-ink/10 pt-5">
            {confirmDel ? (
              <>
                <span className="text-sm text-red-700">Hapus permanen?</span>
                <button type="button" className="btn-danger" onClick={del} disabled={busy}>
                  Ya, hapus
                </button>
                <button type="button" className="btn-ghost" onClick={() => setConfirmDel(false)}>
                  Batal
                </button>
              </>
            ) : (
              <button type="button" className="btn-ghost text-red-700" onClick={() => setConfirmDel(true)}>
                <IconTrash /> Hapus
              </button>
            )}
            <button type="button" className="btn-primary ml-auto" onClick={save} disabled={busy}>
              {busy && <Spinner />} Simpan Perubahan
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
}

function Radio({ checked, onChange, label, hint }: { checked: boolean; onChange: () => void; label: string; hint?: string }) {
  return (
    <label className="flex cursor-pointer items-start gap-2.5">
      <input type="radio" checked={checked} onChange={onChange} className="mt-1 accent-[#0d1b5c]" />
      <span>
        <span className="text-ink/80">{label}</span>
        {hint && checked && <span className="block font-mono text-xs text-navy-700">{hint}</span>}
      </span>
    </label>
  );
}

/* --------------------------------------------------------------------- Tambah --- */

function AddModal({ fields, onClose, onSaved }: { fields: FormField[]; onClose: () => void; onSaved: (m: string) => void }) {
  const nia = useNiaConfig();
  const [values, setValues] = useState<FieldValues>({});
  const [status, setStatus] = useState<StatusAnggota>("Terverifikasi");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const save = async () => {
    setError(null);
    const errs = validateValues(fields, values, nia?.format);
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setBusy(true);
    try {
      const clean: FieldValues = {};
      for (const f of fields) if (values[f.id]?.trim()) clean[f.id] = values[f.id].trim();
      const r = await registerAnggota(fields, clean, { asAdmin: true, status });
      onSaved(`Anggota ditambahkan dengan NIA ${r.nia}.`);
    } catch (e) {
      setError(firebaseErrorMessage(e));
      setBusy(false);
    }
  };

  return (
    <Modal open onClose={onClose} title="Tambah Anggota" wide>
      <div className="space-y-5">
        <p className="rounded-md border border-navy-700/40 bg-navy-700/[0.07] px-4 py-3 text-sm text-navy-700">
          NIA akan dibuat otomatis dengan rumus <span className="font-mono font-bold text-navy-800">{nia?.format}</span>.
        </p>
        <div>
          <label className="label" htmlFor="add-status">
            Status
          </label>
          <select id="add-status" className="input" value={status} onChange={(e) => setStatus(e.target.value as StatusAnggota)}>
            {STATUS_LIST.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          {fields.map((f) => (
            <div key={f.id} className={f.type === "textarea" || f.type === "image" ? "sm:col-span-2" : ""}>
              <FieldInput
                field={f}
                value={values[f.id] ?? ""}
                onChange={(v) => setValues((s) => ({ ...s, [f.id]: v }))}
                error={errors[f.id]}
              />
            </div>
          ))}
        </div>
        {error && <p className="rounded-md bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
        <div className="flex justify-end gap-2 border-t border-ink/10 pt-5">
          <button type="button" className="btn-ghost" onClick={onClose}>
            Batal
          </button>
          <button type="button" className="btn-primary" onClick={save} disabled={busy}>
            {busy && <Spinner />} Simpan & Buat NIA
          </button>
        </div>
      </div>
    </Modal>
  );
}

/* --------------------------------------------------------------------- Ekspor --- */

function exportCsv(list: Anggota[], fields: FormField[]) {
  const cols = fields.filter((f) => f.id !== "nama" && f.type !== "image");
  const head = ["NIA", "Nama", "Status", ...cols.map((f) => f.label), "Pas Foto (URL)", "Terdaftar", "Diverifikasi"];
  const esc = (v: string) => (/[",\n;]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
  const rows = list.map((a) => [
    a.nia,
    a.nama,
    a.status,
    ...cols.map((f) => a.data[f.id] ?? ""),
    a.data.foto?.startsWith("http") ? a.data.foto : "",
    a.createdAt?.toISOString() ?? "",
    a.diverifikasi?.toISOString() ?? "",
  ]);
  const csv = "\uFEFF" + [head, ...rows].map((r) => r.map((c) => esc(String(c))).join(",")).join("\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `database-anggota-ika-rkcd-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}
