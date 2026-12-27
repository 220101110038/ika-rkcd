"use client";

import { useState } from "react";
import { IconCheck, IconDown, IconPlus, IconTrash, IconUp, Spinner } from "@/components/icons";
import { firebaseErrorMessage, saveFormFields, syncPublicData } from "@/lib/data";
import { KTA_IDS } from "@/lib/defaults";
import { clearConfigCache, useFormFields } from "@/lib/hooks";
import type { FieldType, FormField } from "@/lib/types";
import { PageHeader, Toggle } from "./ui";

const TYPES: { value: FieldType; label: string }[] = [
  { value: "text", label: "Teks singkat" },
  { value: "textarea", label: "Paragraf" },
  { value: "number", label: "Angka" },
  { value: "tel", label: "Nomor telepon" },
  { value: "email", label: "Email" },
  { value: "date", label: "Tanggal" },
  { value: "year", label: "Tahun" },
  { value: "select", label: "Pilihan (dropdown)" },
  { value: "radio", label: "Pilihan (tombol)" },
];

const hasOptions = (t: FieldType) => t === "select" || t === "radio";

export default function FormulirView() {
  const loaded = useFormFields();
  const [fields, setFields] = useState<FormField[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  if (loaded && !fields) setFields(loaded);
  if (!fields || !loaded) {
    return (
      <div className="flex items-center gap-3 py-16 text-navy-700">
        <Spinner /> Memuat formulir…
      </div>
    );
  }

  const update = (i: number, patch: Partial<FormField>) => setFields(fields.map((f, j) => (j === i ? { ...f, ...patch } : f)));
  const move = (i: number, d: -1 | 1) => {
    const j = i + d;
    if (j < 0 || j >= fields.length) return;
    const next = [...fields];
    [next[i], next[j]] = [next[j], next[i]];
    setFields(next);
  };

  const add = () =>
    setFields([
      ...fields,
      { id: `k${Date.now().toString(36)}`, label: "Kolom baru", type: "text", required: false, showInSearch: false },
    ]);

  const save = async () => {
    setMsg(null);
    const bad = fields.find((f) => !f.label.trim() || (hasOptions(f.type) && !(f.options ?? []).filter(Boolean).length));
    if (bad) return setMsg({ ok: false, text: `Lengkapi label & pilihan untuk kolom "${bad.label || "tanpa nama"}".` });
    setBusy(true);
    try {
      const clean = fields.map((f) => ({
        ...f,
        label: f.label.trim(),
        options: hasOptions(f.type) ? (f.options ?? []).map((o) => o.trim()).filter(Boolean) : undefined,
      }));
      await saveFormFields(clean);
      const searchChanged = clean.some((f) => !!f.showInSearch !== !!loaded.find((o) => o.id === f.id)?.showInSearch);
      clearConfigCache();
      if (searchChanged) {
        const n = await syncPublicData(clean);
        setMsg({ ok: true, text: `Formulir disimpan & ${n} data publik disinkronkan.` });
      } else setMsg({ ok: true, text: "Formulir disimpan." });
    } catch (e) {
      setMsg({ ok: false, text: firebaseErrorMessage(e) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader
        title="Formulir Pendataan"
        description="Atur kolom isian. Kolom bertanda INTI dipakai rumus NIA & KTA sehingga tidak dapat dihapus."
        actions={
          <button type="button" className="btn-primary" onClick={save} disabled={busy}>
            {busy ? <Spinner /> : <IconCheck />} Simpan Formulir
          </button>
        }
      />

      {msg && (
        <p
          className={`mb-4 rounded-md px-4 py-3 text-sm ${msg.ok ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"}`}
        >
          {msg.text}
        </p>
      )}

      <ol className="space-y-3">
        {fields.map((f, i) => (
          <li key={f.id} className={`card p-4 sm:p-5 ${f.locked ? "border-navy-700/40" : ""}`}>
            <div className="flex flex-wrap items-start gap-3">
              <div className="flex flex-col gap-1">
                <button
                  type="button"
                  className="btn-ghost min-h-7 px-1.5 py-0.5"
                  onClick={() => move(i, -1)}
                  disabled={i === 0}
                  aria-label="Naikkan"
                >
                  <IconUp />
                </button>
                <button
                  type="button"
                  className="btn-ghost min-h-7 px-1.5 py-0.5"
                  onClick={() => move(i, 1)}
                  disabled={i === fields.length - 1}
                  aria-label="Turunkan"
                >
                  <IconDown />
                </button>
              </div>

              <div className="grid min-w-0 flex-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="label" htmlFor={`lbl-${f.id}`}>
                    Label{" "}
                    {f.locked && (
                      <span className="ml-1 rounded bg-navy-700/[0.07] px-1.5 py-0.5 text-[9px] text-navy-700">INTI</span>
                    )}
                  </label>
                  <input
                    id={`lbl-${f.id}`}
                    className="input py-2.5"
                    value={f.label}
                    onChange={(e) => update(i, { label: e.target.value })}
                  />
                </div>
                <div>
                  <label className="label" htmlFor={`typ-${f.id}`}>
                    Jenis
                  </label>
                  {f.locked ? (
                    <p className="input py-2.5 text-ink/60">
                      {f.type === "image" ? "Pas foto" : (TYPES.find((t) => t.value === f.type)?.label ?? f.type)}
                    </p>
                  ) : (
                    <select
                      id={`typ-${f.id}`}
                      className="input py-2.5"
                      value={f.type}
                      onChange={(e) => update(i, { type: e.target.value as FieldType })}
                    >
                      {TYPES.map((t) => (
                        <option key={t.value} value={t.value}>
                          {t.label}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
                {hasOptions(f.type) && f.id !== "jenisKelamin" && (
                  <div className="sm:col-span-2">
                    <label className="label" htmlFor={`opt-${f.id}`}>
                      Pilihan (satu per baris)
                    </label>
                    <textarea
                      id={`opt-${f.id}`}
                      rows={3}
                      className="input py-2.5"
                      value={(f.options ?? []).join("\n")}
                      onChange={(e) => update(i, { options: e.target.value.split("\n") })}
                    />
                  </div>
                )}
                <div className="sm:col-span-2">
                  <label className="label" htmlFor={`hlp-${f.id}`}>
                    Keterangan (opsional)
                  </label>
                  <input
                    id={`hlp-${f.id}`}
                    className="input py-2.5"
                    value={f.helpText ?? ""}
                    onChange={(e) => update(i, { helpText: e.target.value })}
                  />
                </div>
                <div className="flex flex-wrap gap-x-8 gap-y-3 sm:col-span-2">
                  {(!f.locked || f.id === "foto") && (
                    <Toggle checked={f.required} onChange={(v) => update(i, { required: v })} label="Wajib diisi" />
                  )}
                  {!KTA_IDS.has(f.id) && f.id !== "nama" && (
                    <Toggle
                      checked={!!f.showInSearch}
                      onChange={(v) => update(i, { showInSearch: v })}
                      label="Tampil di Cek Data"
                      description="Terlihat publik saat NIA dicari"
                    />
                  )}
                </div>
              </div>

              {!f.locked && (
                <button
                  type="button"
                  className="btn-ghost min-h-9 px-2 text-red-700"
                  onClick={() => setFields(fields.filter((_, j) => j !== i))}
                  aria-label={`Hapus kolom ${f.label}`}
                >
                  <IconTrash />
                </button>
              )}
            </div>
          </li>
        ))}
      </ol>

      <button type="button" className="btn-outline mt-4 w-full border-dashed py-4" onClick={add}>
        <IconPlus /> Tambah Kolom
      </button>
    </>
  );
}
