"use client";

import type { UploadScope } from "@/lib/cloudinary";
import type { FormField } from "@/lib/types";
import FotoInput from "./FotoInput";

/** Satu kolom formulir lengkap dengan label, bantuan, dan pesan kesalahan. */
export default function FieldInput({
  field: f,
  value,
  onChange,
  error,
  required,
  scope,
}: {
  field: FormField;
  value: string;
  onChange: (v: string) => void;
  error?: string;
  required?: boolean;
  scope?: UploadScope;
}) {
  const id = `f-${f.id}`;
  const req = required ?? f.required;
  const common = {
    id,
    name: f.id,
    value,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": error ? `${id}-err` : f.helpText ? `${id}-help` : undefined,
    placeholder: f.placeholder,
    className: `input ${error ? "border-red-400" : ""}`,
  };

  let control: React.ReactNode;
  switch (f.type) {
    case "textarea":
      control = <textarea {...common} rows={3} onChange={(e) => onChange(e.target.value)} />;
      break;
    case "select":
      control = (
        <select {...common} onChange={(e) => onChange(e.target.value)}>
          <option value="">— Pilih —</option>
          {(f.options ?? []).map((o) => (
            <option key={o} value={o}>
              {o}
            </option>
          ))}
        </select>
      );
      break;
    case "radio":
      control = (
        <div
          role="radiogroup"
          aria-labelledby={`${id}-label`}
          className={
            (f.options ?? []).length <= 3 ? "grid grid-flow-col auto-cols-fr gap-2 sm:flex sm:flex-wrap" : "flex flex-wrap gap-2"
          }
        >
          {(f.options ?? []).map((o) => {
            const on = value === o;
            return (
              <button
                key={o}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => onChange(on && !req ? "" : o)}
                className={`min-h-12 rounded-lg border px-4 py-2.5 text-sm font-semibold transition active:scale-[0.98] sm:min-h-0 sm:rounded-md ${
                  on ? "border-navy-800 bg-navy-800 text-white" : "border-ink/20 bg-white text-ink/75 hover:border-ink/45"
                }`}
              >
                {o}
              </button>
            );
          })}
        </div>
      );
      break;
    case "image":
      control = <FotoInput id={id} value={value} onChange={onChange} scope={scope} invalid={!!error} />;
      break;
    case "year":
      control = (
        <input
          {...common}
          type="text"
          inputMode="numeric"
          maxLength={4}
          placeholder={f.placeholder || "mis. 2019"}
          onChange={(e) => onChange(e.target.value.replace(/\D/g, "").slice(0, 4))}
          className={`${common.className} tabular-nums tracking-[0.08em]`}
        />
      );
      break;
    case "tel":
      control = (
        <input
          {...common}
          type="tel"
          inputMode="numeric"
          pattern="[0-9]*"
          maxLength={15}
          autoComplete="tel"
          onChange={(e) => onChange(e.target.value.replace(/\D/g, "").slice(0, 15))}
          className={`${common.className} tracking-wide`}
        />
      );
      break;
    default:
      control = (
        <input
          {...common}
          autoCapitalize={f.type === "email" ? "none" : undefined}
          type={f.type === "email" ? "email" : f.type === "date" ? "date" : f.type === "number" ? "number" : "text"}
          inputMode={f.type === "number" ? "decimal" : f.type === "email" ? "email" : undefined}
          autoComplete={f.id === "nama" ? "name" : f.type === "email" ? "email" : undefined}
          onChange={(e) => onChange(e.target.value)}
        />
      );
  }

  return (
    <div>
      <label id={`${id}-label`} htmlFor={f.type === "radio" ? undefined : id} className="label">
        {f.label}
        {req && <span className="ml-0.5 text-red-700">*</span>}
      </label>
      {control}
      {f.helpText && !error && (
        <p id={`${id}-help`} className="mt-1.5 text-xs text-ink/55">
          {f.helpText}
        </p>
      )}
      {error && (
        <p id={`${id}-err`} role="alert" className="mt-1.5 flex items-center gap-1 text-xs font-medium text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}
