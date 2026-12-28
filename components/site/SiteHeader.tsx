"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import Logos from "@/components/Logos";
import { IconArrowRight, IconBallot, IconBook, IconCard, IconForm, IconGrid, IconHome, IconNews, IconShield, IconUsers, IconX } from "@/components/icons";

export const NAV = [
  { href: "/", label: "Beranda", short: "Beranda", icon: IconHome, desc: "Halaman utama" },
  { href: "/daftar", label: "Pendataan", short: "Daftar", icon: IconForm, desc: "Registrasi alumni & NIA" },
  { href: "/cek-data", label: "Cek KTA", short: "Cek KTA", icon: IconCard, desc: "Kartu anggota digital" },
  { href: "/berita", label: "Berita", short: "Berita", icon: IconNews, desc: "Kabar & kegiatan" },
  { href: "/jurnal", label: "Jurnal", short: "Jurnal", icon: IconBook, desc: "Journal Sahabat" },
  { href: "/struktur", label: "Struktur", short: "Struktur", icon: IconUsers, desc: "Susunan pengurus" },
  { href: "/pemilihan", label: "Pemilihan", short: "Pemilu", icon: IconBallot, desc: "E-voting ketua" },
];

/** Bilah bawah ponsel: empat tujuan utama + tombol menu lengkap. */
const TAB = ["/", "/daftar", "/cek-data", "/jurnal"];

const isActive = (pathname: string, href: string) =>
  Boolean(pathname) && (href === "/" ? pathname === "/" : pathname.startsWith(href));

/* Menu layar penuh dibuka dari header maupun bilah bawah. */
const MENU_EVENT = "ika:menu";
const bukaMenu = () => window.dispatchEvent(new Event(MENU_EVENT));

/**
 * Halaman dengan parameter dinamis (/berita/[id], /pemilihan/[id]) baru diketahui
 * path-nya saat permintaan masuk, sehingga bagian yang membaca usePathname()
 * dibungkus Suspense; cadangannya tampilan yang sama tanpa penanda menu aktif.
 */
export default function SiteHeader() {
  return (
    <Suspense fallback={<Header pathname="" />}>
      <HeaderWithPath />
    </Suspense>
  );
}

function HeaderWithPath() {
  return <Header pathname={usePathname()} />;
}

function Header({ pathname }: { pathname: string }) {
  return (
    <header
      className="hdr header-scroll sticky top-0 z-40 pt-[env(safe-area-inset-top)] text-white lg:border-b lg:border-ink/10 lg:bg-paper/95 lg:text-ink lg:backdrop-blur-sm"
      style={{ viewTransitionName: "site-header" }}
    >
      {/* Latar futuristik khusus ponsel & tablet */}
      <div className="hdr-bg pointer-events-none absolute inset-0 lg:hidden" aria-hidden />
      <span className="hdr-scan pointer-events-none absolute inset-x-0 bottom-0 h-px lg:hidden" aria-hidden />

      <div className="relative mx-auto flex h-14 max-w-6xl items-center gap-3 px-3.5 sm:h-16 sm:px-4">
        <Link href="/" className="flex min-w-0 items-center gap-2.5 sm:gap-3" aria-label="Beranda IKA-PMII Rayon KAWAH">
          <span className="hdr-logos flex shrink-0 items-center rounded-full bg-white/95 px-1.5 py-1 lg:bg-transparent lg:p-0">
            <span className="lg:hidden">
              <Logos size={28} preload className="gap-1" />
            </span>
            <span className="hidden lg:block">
              <Logos size={34} preload />
            </span>
          </span>
          <span className="min-w-0 leading-none lg:border-l lg:border-ink/15 lg:pl-3">
            <span className="block font-display text-[15px] font-semibold tracking-tight text-white lg:text-[15px] lg:text-navy-800">IKA-PMII</span>
            <span className="mt-1 flex items-center gap-1.5 font-mono text-[9.5px] tracking-[0.18em] text-gold-300 uppercase lg:font-sans lg:text-[11px] lg:tracking-[0.14em] lg:text-ink/60">
              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400 shadow-[0_0_8px_rgb(52_211_153/0.9)] lg:hidden" aria-hidden />
              <span className="truncate">
                Rayon Kawah<span className="hidden xl:inline"> Chondrodimuko</span>
              </span>
            </span>
          </span>
        </Link>

        <nav className="ml-auto hidden items-center gap-5 lg:flex xl:gap-6" aria-label="Navigasi utama">
          {NAV.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              aria-current={isActive(pathname, n.href) ? "page" : undefined}
              className={`nav-link py-1 text-[15px] font-semibold transition-colors ${
                isActive(pathname, n.href) ? "text-navy-800" : "text-ink/60 hover:text-ink"
              }`}
            >
              {n.label}
            </Link>
          ))}
        </nav>

        <button
          type="button"
          onClick={bukaMenu}
          className="hdr-btn ml-auto flex h-10 items-center gap-2 rounded-full border border-white/15 bg-white/[0.07] pr-3.5 pl-3 text-[12px] font-semibold tracking-wide text-white/90 active:scale-95 lg:hidden"
          aria-label="Buka menu"
        >
          <IconGrid width={16} height={16} />
          Menu
        </button>
      </div>
    </header>
  );
}

/* ------------------------------------------------------------ bilah bawah --- */

/** Bilah navigasi bawah + menu layar penuh untuk ponsel & tablet. */
export function SiteTabBar() {
  return (
    <Suspense fallback={<TabBar pathname="" />}>
      <TabBarWithPath />
    </Suspense>
  );
}

function TabBarWithPath() {
  return <TabBar pathname={usePathname()} />;
}

function TabBar({ pathname }: { pathname: string }) {
  const [open, setOpen] = useState(false);
  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setOpen(false);
  }

  useEffect(() => {
    const h = () => setOpen(true);
    window.addEventListener(MENU_EVENT, h);
    return () => window.removeEventListener(MENU_EVENT, h);
  }, []);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", esc);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", esc);
    };
  }, [open]);

  const tabs = NAV.filter((n) => TAB.includes(n.href));
  const lainAktif = !tabs.some((n) => isActive(pathname, n.href)) && Boolean(pathname);

  return (
    <>
      {/* Ruang kosong agar konten paling bawah tidak tertutup bilah */}
      <div className="h-[calc(4.5rem+env(safe-area-inset-bottom))] bg-navy-900 lg:hidden" aria-hidden />
      <nav
        aria-label="Navigasi utama"
        className="tabbar fixed inset-x-0 bottom-0 z-40 px-3 pb-[calc(0.5rem+env(safe-area-inset-bottom))] lg:hidden"
        style={{ viewTransitionName: "site-tabbar" }}
      >
        <ul className="tabbar-dock mx-auto grid h-[3.75rem] max-w-md grid-cols-5 rounded-[22px] px-1">
          {tabs.map((n) => {
            const on = isActive(pathname, n.href);
            const Icon = n.icon;
            return (
              <li key={n.href}>
                <Link
                  href={n.href}
                  aria-current={on ? "page" : undefined}
                  className={`group flex h-full flex-col items-center justify-center gap-0.5 text-[10px] font-semibold tracking-wide transition-colors ${
                    on ? "text-gold-300" : "text-white/55 active:text-white"
                  }`}
                >
                  <span
                    className={`tab-pill flex h-8 w-12 items-center justify-center rounded-full transition-all duration-300 ${
                      on ? "bg-gold-400 text-navy-900 shadow-[0_0_18px_rgb(254_204_5/0.45)]" : "group-active:scale-90"
                    }`}
                  >
                    <Icon width={19} height={19} strokeWidth={on ? 2.1 : 1.8} />
                  </span>
                  {n.short}
                </Link>
              </li>
            );
          })}
          <li>
            <button
              type="button"
              onClick={() => setOpen(true)}
              aria-expanded={open}
              className={`group flex h-full w-full flex-col items-center justify-center gap-0.5 text-[10px] font-semibold tracking-wide ${
                lainAktif ? "text-gold-300" : "text-white/55"
              }`}
            >
              <span
                className={`tab-pill flex h-8 w-12 items-center justify-center rounded-full transition-all duration-300 ${
                  lainAktif ? "bg-gold-400 text-navy-900 shadow-[0_0_18px_rgb(254_204_5/0.45)]" : "group-active:scale-90"
                }`}
              >
                <IconGrid width={19} height={19} />
              </span>
              Lainnya
            </button>
          </li>
        </ul>
      </nav>

      {open && <MenuSheet pathname={pathname} onClose={() => setOpen(false)} />}
    </>
  );
}

function MenuSheet({ pathname, onClose }: { pathname: string; onClose: () => void }) {
  return (
    <div className="menu-sheet fixed inset-0 z-50 flex flex-col bg-navy-900/97 text-white backdrop-blur-xl lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
      <div className="hdr-bg pointer-events-none absolute inset-0 opacity-70" aria-hidden />
      <div className="relative flex items-center justify-between px-4 pt-[calc(0.75rem+env(safe-area-inset-top))] pb-3">
        <p className="font-mono text-[11px] tracking-[0.24em] text-gold-300 uppercase">Navigasi</p>
        <button
          type="button"
          onClick={onClose}
          className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-white/[0.07] active:scale-95"
          aria-label="Tutup menu"
          autoFocus
        >
          <IconX />
        </button>
      </div>
      <div className="relative flex-1 overflow-y-auto px-4 pb-[calc(1.5rem+env(safe-area-inset-bottom))]">
        <ul className="grid grid-cols-2 gap-3">
          {NAV.map((n, i) => {
            const on = isActive(pathname, n.href);
            const Icon = n.icon;
            return (
              <li key={n.href} className="menu-tile" style={{ "--i": i } as React.CSSProperties}>
                <Link
                  href={n.href}
                  onClick={onClose}
                  aria-current={on ? "page" : undefined}
                  className={`flex h-full flex-col rounded-2xl border p-4 transition active:scale-[0.97] ${
                    on ? "border-gold-400/70 bg-gold-400/12" : "border-white/10 bg-white/[0.04]"
                  }`}
                >
                  <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${on ? "bg-gold-400 text-navy-900" : "bg-white/10 text-gold-300"}`}>
                    <Icon width={20} height={20} />
                  </span>
                  <span className="mt-4 font-display text-[17px] font-semibold">{n.label}</span>
                  <span className="mt-0.5 text-[12px] text-white/55">{n.desc}</span>
                </Link>
              </li>
            );
          })}
        </ul>
        <Link
          href="/admin"
          onClick={onClose}
          className="menu-tile mt-3 flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.04] p-4 active:scale-[0.98]"
          style={{ "--i": NAV.length } as React.CSSProperties}
        >
          <IconShield className="text-gold-300" />
          <span className="flex-1 text-[14px] font-semibold">Panel Pengurus</span>
          <IconArrowRight className="text-white/50" />
        </Link>
      </div>
    </div>
  );
}
