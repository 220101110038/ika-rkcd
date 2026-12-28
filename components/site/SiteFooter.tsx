"use client";

import Link from "next/link";
import Logos from "@/components/Logos";
import { ORG_FULL } from "@/lib/defaults";
import { waLink } from "@/lib/format";
import { useSiteSettings } from "@/lib/hooks";
import { MountainEdge } from "./Kawah";

export default function SiteFooter() {
  const s = useSiteSettings();
  const ig = s.instagram.replace(/^@/, "").trim();
  return (
    <footer className="mt-28 text-white">
      <MountainEdge className="text-navy-900" />
      <div className="bg-navy-900">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 pt-6 pb-12 md:grid-cols-[1.5fr_1fr_1fr]">
          <div>
            <Logos size={40} />
            <p className="mt-5 font-display text-lg">{ORG_FULL}</p>
            <p className="mt-2 max-w-sm font-serif text-sm leading-relaxed text-white/65 italic">
              Ikatan Keluarga Alumni Pergerakan Mahasiswa Islam Indonesia.
            </p>
          </div>
          <div>
            <p className="font-sans text-[11px] font-bold tracking-[0.2em] text-gold-400 uppercase">Layanan</p>
            <ul className="mt-4 space-y-2 text-sm text-white/80">
              <li><Link href="/daftar" className="hover:text-white hover:underline">Pendataan anggota</Link></li>
              <li><Link href="/cek-data" className="hover:text-white hover:underline">Cek data &amp; KTA</Link></li>
              <li><Link href="/berita" className="hover:text-white hover:underline">Berita</Link></li>
              <li><Link href="/jurnal" className="hover:text-white hover:underline">Journal Sahabat</Link></li>
              <li><Link href="/struktur" className="hover:text-white hover:underline">Struktur pengurus</Link></li>
              <li><Link href="/pemilihan" className="hover:text-white hover:underline">Pemilihan ketua</Link></li>
              <li><Link href="/admin" className="hover:text-white hover:underline">Panel pengurus</Link></li>
            </ul>
          </div>
          <div>
            <p className="font-sans text-[11px] font-bold tracking-[0.2em] text-gold-400 uppercase">Sekretariat</p>
            <ul className="mt-4 space-y-2 text-sm text-white/80">
              <li>{s.alamat || s.ktaAlamat}</li>
              {s.kontakWa && (
                <li>
                  <a href={waLink(s.kontakWa)} target="_blank" rel="noopener noreferrer" className="hover:text-white hover:underline">
                    WhatsApp {s.kontakNama ? `${s.kontakNama} · ` : ""}{s.kontakWa}
                  </a>
                </li>
              )}
              {ig && (
                <li>
                  <a href={`https://instagram.com/${ig}`} target="_blank" rel="noopener noreferrer" className="hover:text-white hover:underline">
                    Instagram @{ig}
                  </a>
                </li>
              )}
            </ul>
          </div>
        </div>
        <div className="border-t border-white/10">
          <p className="mx-auto max-w-6xl px-4 py-5 text-xs text-white/45">
            Dzikir · Fikir · Amal Sholeh
          </p>
        </div>
      </div>
    </footer>
  );
}
