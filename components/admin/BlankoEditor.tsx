"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { IconRefresh } from "@/components/icons";
import KartuBlanko, { boxStyle } from "@/components/kta/KartuBlanko";
import {
  defaultElemen,
  ELEMEN_INFO,
  ELEMEN_KEYS,
  ELEMEN_PERSEGI,
  mmKePersen,
  persenKeMm,
  RASIO_KARTU,
  type BlankoKartu,
  type ElemenKartu,
  type ElemenKey,
  type FontTeks,
  type RataTeks,
  type Sisi,
} from "@/lib/blanko";
import type { IsiKartu } from "@/lib/kta";

const MIN = 1.5;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const r2 = (v: number) => Math.round(v * 100) / 100;

type Mode = "move" | "nw" | "ne" | "sw" | "se";
type Drag = { key: ElemenKey; mode: Mode; sx: number; sy: number; cw: number; ch: number; o: ElemenKartu };

function hitung(d: Drag, cx: number, cy: number): Partial<ElemenKartu> {
  const dx = ((cx - d.sx) / d.cw) * 100;
  const dy = ((cy - d.sy) / d.ch) * 100;
  const { x, y, w, h } = d.o;
  if (d.mode === "move") return { x: r2(clamp(x + dx, 0, 100 - w)), y: r2(clamp(y + dy, 0, 100 - h)) };
  const out: Partial<ElemenKartu> = {};
  if (d.mode === "se" || d.mode === "ne") out.w = r2(clamp(w + dx, MIN, 100 - x));
  if (d.mode === "se" || d.mode === "sw") out.h = r2(clamp(h + dy, MIN, 100 - y));
  if (d.mode === "nw" || d.mode === "sw") {
    const nx = clamp(x + dx, 0, x + w - MIN);
    out.x = r2(nx);
    out.w = r2(x + w - nx);
  }
  if (d.mode === "nw" || d.mode === "ne") {
    const ny = clamp(y + dy, 0, y + h - MIN);
    out.y = r2(ny);
    out.h = r2(y + h - ny);
  }
  return out;
}

/** Kunci kotak persegi fisik (tinggi% = lebar% × rasio kartu); sudut berlawanan dari titik tarik tetap diam. */
function persegi(o: ElemenKartu, p: Partial<ElemenKartu>, mode: Mode): Partial<ElemenKartu> {
  const right = o.x + o.w;
  const bottom = o.y + o.h;
  const kiri = mode === "nw" || mode === "sw";
  const atas = mode === "nw" || mode === "ne";
  const maxW = Math.min(kiri ? right : 100 - o.x, (atas ? bottom : 100 - o.y) / RASIO_KARTU);
  const w = clamp(p.w ?? o.w, MIN, maxW);
  const h = w * RASIO_KARTU;
  return { x: r2(kiri ? right - w : o.x), y: r2(atas ? bottom - h : o.y), w: r2(w), h: r2(h) };
}

/** Ubah ukuran kotak persegi ke sisi `mm` milimeter, titik tengah tetap. */
function ukuranMm(o: ElemenKartu, mm: number): Partial<ElemenKartu> {
  const w = Math.min(mmKePersen(mm), 100, 100 / RASIO_KARTU);
  const h = w * RASIO_KARTU;
  const cx = o.x + o.w / 2;
  const cy = o.y + o.h / 2;
  return { x: r2(clamp(cx - w / 2, 0, 100 - w)), y: r2(clamp(cy - h / 2, 0, 100 - h)), w: r2(w), h: r2(h) };
}

/** Editor tata letak: geser & ubah ukuran kotak isian di atas blanko depan/belakang. */
export default function BlankoEditor({
  blanko,
  isi,
  qr,
  onElemen,
}: {
  blanko: BlankoKartu;
  /** Contoh isian untuk pratinjau */
  isi: IsiKartu;
  qr: string;
  onElemen: (key: ElemenKey, patch: Partial<ElemenKartu>) => void;
}) {
  const [sisi, setSisi] = useState<Sisi>("depan");
  const [sel, setSel] = useState<ElemenKey | null>("nama");
  const [drag, setDrag] = useState<Drag | null>(null);
  const onElemenRef = useRef(onElemen);
  useEffect(() => {
    onElemenRef.current = onElemen;
  });

  useEffect(() => {
    if (!drag) return;
    const move = (e: globalThis.PointerEvent) => {
      const p = hitung(drag, e.clientX, e.clientY);
      onElemenRef.current(drag.key, drag.mode !== "move" && ELEMEN_PERSEGI.includes(drag.key) ? persegi(drag.o, p, drag.mode) : p);
    };
    const up = () => setDrag(null);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
  }, [drag]);

  const start = (e: PointerEvent<HTMLElement>, key: ElemenKey, mode: Mode) => {
    const canvas = e.currentTarget.closest<HTMLElement>("[data-kanvas]");
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    e.preventDefault();
    e.stopPropagation();
    setSel(key);
    canvas.focus({ preventScroll: true });
    setDrag({ key, mode, sx: e.clientX, sy: e.clientY, cw: rect.width, ch: rect.height, o: { ...blanko.elemen[key] } });
  };

  const pilih = (k: ElemenKey) => {
    setSel(k);
    setSisi(blanko.elemen[k].sisi);
  };

  const onKey = (e: KeyboardEvent) => {
    if (!sel) return;
    const step = e.shiftKey ? 1 : 0.2;
    const el = blanko.elemen[sel];
    const map: Record<string, Partial<ElemenKartu>> = {
      ArrowLeft: { x: r2(clamp(el.x - step, 0, 100 - el.w)) },
      ArrowRight: { x: r2(clamp(el.x + step, 0, 100 - el.w)) },
      ArrowUp: { y: r2(clamp(el.y - step, 0, 100 - el.h)) },
      ArrowDown: { y: r2(clamp(el.y + step, 0, 100 - el.h)) },
    };
    if (map[e.key]) {
      e.preventDefault();
      onElemen(sel, map[e.key]);
    } else if (e.key === "Escape") setSel(null);
  };

  const cur = sel ? blanko.elemen[sel] : null;
  const info = sel ? ELEMEN_INFO[sel] : null;
  const dragging = drag !== null;

  return (
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_290px]">
      <div className="min-w-0">
        {/* Pilih sisi */}
        <div className="mb-3 inline-grid grid-cols-2 gap-1 rounded-md border border-ink/15 bg-white p-1">
          {(["depan", "belakang"] as const).map((s) => (
            <button
              key={s}
              type="button"
              aria-pressed={sisi === s}
              onClick={() => {
                setSisi(s);
                if (sel && blanko.elemen[sel].sisi !== s) setSel(null);
              }}
              className={`rounded px-4 py-1.5 text-[13px] font-semibold capitalize transition ${
                sisi === s ? "bg-navy-800 text-white" : "text-ink/65 hover:bg-ink/5"
              }`}
            >
              Sisi {s}
            </button>
          ))}
        </div>

        {/* Kanvas */}
        <div
          data-kanvas
          tabIndex={0}
          onKeyDown={onKey}
          onPointerDown={() => setSel(null)}
          aria-label="Kanvas tata letak blanko. Pilih kotak lalu geser dengan mouse atau tombol panah."
          className={`@container relative isolate aspect-[1378/868] rounded-[2.2cqw] shadow-lg ring-1 ring-ink/10 outline-none focus-visible:ring-2 focus-visible:ring-navy-700 ${
            dragging ? "cursor-grabbing select-none" : ""
          }`}
        >
          <div className="absolute inset-0 isolate overflow-hidden rounded-[2.2cqw] bg-white">
            <KartuBlanko blanko={blanko} sisi={sisi} isi={isi} qr={qr} placeholder />
          </div>

          <div className="absolute inset-0">
            {ELEMEN_KEYS.filter((k) => blanko.elemen[k].tampil && blanko.elemen[k].sisi === sisi).map((k) => {
              const e = blanko.elemen[k];
              const active = sel === k;
              return (
                <div
                  key={k}
                  onPointerDown={(ev) => start(ev, k, "move")}
                  style={{ ...boxStyle(e), touchAction: "none" }}
                  className={`group absolute ${dragging && active ? "cursor-grabbing" : "cursor-grab"} ${
                    active
                      ? "z-10 bg-navy-700/10 outline-2 outline-navy-700"
                      : "outline-1 outline-sky-600/60 outline-dashed hover:bg-sky-500/10 hover:outline-sky-600"
                  }`}
                >
                  <span
                    className={`pointer-events-none absolute bottom-full left-0 mb-0.5 rounded-sm px-1 py-px text-[10px] leading-tight font-semibold whitespace-nowrap ${
                      active ? "bg-navy-700 text-white" : "bg-sky-600/85 text-white opacity-0 group-hover:opacity-100"
                    }`}
                  >
                    {ELEMEN_INFO[k].label}
                  </span>
                  {active &&
                    (["nw", "ne", "sw", "se"] as const).map((m) => (
                      <span
                        key={m}
                        onPointerDown={(ev) => start(ev, k, m)}
                        style={{ touchAction: "none" }}
                        className={`absolute h-3.5 w-3.5 rounded-full border-2 border-navy-700 bg-white shadow ${
                          m[0] === "n" ? "-top-1.5" : "-bottom-1.5"
                        } ${m[1] === "w" ? "-left-1.5" : "-right-1.5"} ${
                          m === "nw" || m === "se" ? "cursor-nwse-resize" : "cursor-nesw-resize"
                        }`}
                      />
                    ))}
                </div>
              );
            })}
          </div>
        </div>

        {/* Daftar elemen */}
        <div className="mt-4 flex flex-wrap gap-1.5">
          {ELEMEN_KEYS.map((k) => {
            const e = blanko.elemen[k];
            return (
              <button
                key={k}
                type="button"
                onClick={() => pilih(k)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[12.5px] font-medium transition ${
                  sel === k
                    ? "border-navy-800 bg-navy-800 text-white"
                    : !e.tampil
                      ? "border-dashed border-ink/20 bg-transparent text-ink/40 line-through hover:text-ink/60"
                      : e.sisi === sisi
                        ? "border-ink/15 bg-white text-ink/80 hover:border-ink/30"
                        : "border-ink/10 bg-paper text-ink/45 hover:text-ink/70"
                }`}
              >
                {ELEMEN_INFO[k].label}
                {e.sisi !== sisi && <span className="text-[10px] opacity-70">({e.sisi})</span>}
              </button>
            );
          })}
        </div>
        <div className="mt-2 flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
          <p className="max-w-xl text-[12.5px] text-ink/50">
            Seret kotak untuk memindahkan, tarik titik sudut untuk mengubah ukuran. Tombol panah menggeser halus (Shift +
            panah lebih jauh).
          </p>
          <button
            type="button"
            onClick={() => {
              if (!confirm("Kembalikan semua isian ke posisi awal (sesuai blanko resmi IKA-PMII)?")) return;
              const d = defaultElemen();
              ELEMEN_KEYS.forEach((k) => onElemen(k, d[k]));
            }}
            className="inline-flex shrink-0 items-center gap-1.5 text-[12.5px] font-medium text-ink/55 hover:text-ink"
          >
            <IconRefresh width={14} height={14} /> Atur ulang semua posisi
          </button>
        </div>
      </div>

      {/* Panel properti */}
      <aside className="h-fit rounded-lg border border-ink/10 bg-paper/50 p-4">
        {!sel || !cur || !info ? (
          <p className="text-[13px] text-ink/50">Pilih kotak pada kartu untuk mengatur posisi &amp; tampilannya.</p>
        ) : (
          <div className="space-y-4">
            <div>
              <p className="text-[15px] font-semibold text-ink">{info.label}</p>
              <p className="text-[12.5px] text-ink/50">{info.ket}</p>
            </div>

            <label className="flex cursor-pointer items-center justify-between text-[13px] font-medium text-ink/75">
              Tampilkan di kartu
              <input
                type="checkbox"
                className="h-4 w-4 accent-navy-700"
                checked={cur.tampil}
                onChange={(e) => onElemen(sel, { tampil: e.target.checked })}
              />
            </label>

            <div>
              <p className="mb-1 text-[12.5px] text-ink/60">Letak di sisi</p>
              <div className="grid grid-cols-2 gap-1">
                {(["depan", "belakang"] as const).map((s) => (
                  <Seg
                    key={s}
                    on={cur.sisi === s}
                    onClick={() => {
                      onElemen(sel, { sisi: s });
                      setSisi(s);
                    }}
                  >
                    <span className="capitalize">{s}</span>
                  </Seg>
                ))}
              </div>
            </div>

            {ELEMEN_PERSEGI.includes(sel) && (
              <Slider
                label={info.tipe === "qr" ? "Ukuran QR code" : "Ukuran stempel"}
                value={persenKeMm(cur.w)}
                min={6}
                max={40}
                step={0.5}
                format={(v) => `${v.toFixed(1).replace(".", ",")} mm`}
                onChange={(mm) => onElemen(sel, ukuranMm(cur, mm))}
              />
            )}

            {info.tipe === "stempel" && (
              <Slider
                label="Putar"
                value={cur.putar}
                min={-45}
                max={45}
                step={1}
                format={(v) => `${v}°`}
                onChange={(putar) => onElemen(sel, { putar })}
              />
            )}

            {(info.tipe === "stempel" || info.tipe === "ttd") && (
              <Slider
                label="Ketebalan"
                value={cur.opasitas}
                min={10}
                max={100}
                step={5}
                format={(v) => `${v}%`}
                onChange={(opasitas) => onElemen(sel, { opasitas })}
              />
            )}

            {info.tipe === "teks" && (
              <>
                <Slider
                  label="Ukuran huruf"
                  value={cur.ukuran}
                  min={1}
                  max={7}
                  step={0.05}
                  format={(v) => v.toFixed(1)}
                  onChange={(ukuran) => onElemen(sel, { ukuran })}
                />
                <div className="flex flex-wrap gap-1.5">
                  <Seg on={cur.tebal} onClick={() => onElemen(sel, { tebal: !cur.tebal })}>
                    <b>B</b> Tebal
                  </Seg>
                  <Seg on={cur.kapital} onClick={() => onElemen(sel, { kapital: !cur.kapital })}>
                    AA Kapital
                  </Seg>
                </div>
                <div>
                  <p className="mb-1 text-[12.5px] text-ink/60">Jenis huruf</p>
                  <div className="grid grid-cols-2 gap-1">
                    {(
                      [
                        ["sans", "Arial"],
                        ["condensed", "Ramping"],
                      ] as [FontTeks, string][]
                    ).map(([v, l]) => (
                      <Seg key={v} on={cur.font === v} onClick={() => onElemen(sel, { font: v })}>
                        {l}
                      </Seg>
                    ))}
                  </div>
                </div>
                <label className="flex items-center justify-between text-[13px] text-ink/70">
                  Warna teks
                  <input
                    type="color"
                    value={cur.warna}
                    onChange={(e) => onElemen(sel, { warna: e.target.value })}
                    className="h-8 w-12 cursor-pointer rounded border border-ink/15 bg-white p-0.5"
                  />
                </label>
              </>
            )}

            {(info.tipe === "teks" || info.tipe === "ttd") && (
              <div>
                <p className="mb-1 text-[12.5px] text-ink/60">Perataan</p>
                <div className="grid grid-cols-3 gap-1">
                  {(
                    [
                      ["left", "Kiri"],
                      ["center", "Tengah"],
                      ["right", "Kanan"],
                    ] as [RataTeks, string][]
                  ).map(([v, l]) => (
                    <Seg key={v} on={cur.rata === v} onClick={() => onElemen(sel, { rata: v })}>
                      {l}
                    </Seg>
                  ))}
                </div>
              </div>
            )}

            <div>
              <p className="mb-1 text-[12.5px] text-ink/60">Posisi &amp; ukuran (% kartu)</p>
              <div className="grid grid-cols-4 gap-1.5">
                {(["x", "y", "w", "h"] as const).map((f) => (
                  <label key={f} className="text-center text-[11px] font-medium text-ink/45 uppercase">
                    <input
                      type="number"
                      step={0.1}
                      min={0}
                      max={100}
                      value={cur[f]}
                      onChange={(e) => {
                        const v = Number(e.target.value);
                        if (!Number.isFinite(v)) return;
                        const n = clamp(v, f === "w" || f === "h" ? MIN : 0, 100);
                        if (ELEMEN_PERSEGI.includes(sel) && (f === "w" || f === "h")) {
                          onElemen(sel, persegi(cur, { w: f === "h" ? n / RASIO_KARTU : n }, "se"));
                        } else onElemen(sel, { [f]: n });
                      }}
                      className="mb-0.5 w-full rounded-md border border-ink/15 bg-white px-1 py-1 text-center text-[12.5px] text-ink tabular-nums outline-none focus:border-navy-700"
                    />
                    {f === "w" ? "Lebar" : f === "h" ? "Tinggi" : f}
                  </label>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                const d = defaultElemen()[sel];
                onElemen(sel, d);
                setSisi(d.sisi);
              }}
              className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-ink/55 hover:text-ink"
            >
              <IconRefresh width={14} height={14} /> Kembalikan ke posisi awal
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}

function Seg({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={`rounded-md border px-2.5 py-1.5 text-[12.5px] font-medium transition ${
        on ? "border-navy-800 bg-navy-800 text-white" : "border-ink/15 bg-white text-ink/70 hover:border-ink/30"
      }`}
    >
      {children}
    </button>
  );
}

function Slider({
  label,
  value,
  min,
  max,
  step,
  format,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  format: (v: number) => string;
  onChange: (v: number) => void;
}) {
  return (
    <div>
      <div className="mb-1 flex justify-between text-[12.5px] text-ink/60">
        <span>{label}</span>
        <span className="font-medium text-ink/80 tabular-nums">{format(value)}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-label={label}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-navy-700"
      />
    </div>
  );
}
