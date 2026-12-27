"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";
import Logos from "@/components/Logos";
import { IconBallot, IconCard, IconForm, IconHome, IconNews } from "@/components/icons";

export const NAV = [
  { href: "/", label: "Beranda", short: "Beranda", icon: IconHome },
  { href: "/daftar", label: "Pendataan", short: "Daftar", icon: IconForm },
  { href: "/cek-data", label: "Cek KTA", short: "Cek KTA", icon: IconCard },
  { href: "/berita", label: "Berita", short: "Berita", icon: IconNews },
  { href: "/pemilihan", label: "Pemilihan", short: "Pemilu", icon: IconBallot },
];

const isActive = (pathname: string, href: string) =>
  Boolean(pathname) && (href === "/" ? pathname === "/" : pathname.startsWith(href));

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
      className="header-scroll sticky top-0 z-40 border-b border-ink/10 bg-paper/95 pt-[env(safe-area-inset-top)] backdrop-blur-sm"
      style={{ viewTransitionName: "site-header" }}
    >
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-4 px-4 sm:h-16">
        <Link href="/" className="flex min-w-0 items-center gap-2.5 sm:gap-3" aria-label="Beranda IKA-PMII Rayon KAWAH">
          <Logos size={32} preload className="shrink-0 gap-1.5" />
          <span className="min-w-0 border-l border-ink/15 pl-2.5 leading-none sm:pl-3">
            <span className="block font-display text-[14px] font-semibold text-navy-800 sm:text-[15px]">IKA-PMII</span>
            <span className="mt-1 block truncate font-sans text-[9.5px] tracking-[0.12em] text-ink/60 uppercase sm:text-[11px] sm:tracking-[0.14em]">
              Rayon &ldquo;Kawah&rdquo;<span className="hidden min-[380px]:inline"> Chondrodimuko</span>
            </span>
          </span>
        </Link>

        <nav className="ml-auto hidden items-center gap-6 lg:flex xl:gap-7" aria-label="Navigasi utama">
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
      </div>
    </header>
  );
}

/** Bilah navigasi bawah ala aplikasi untuk ponsel & tablet. */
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
  return (
    <>
      {/* Ruang kosong agar konten paling bawah tidak tertutup bilah */}
      <div className="h-[calc(4.25rem+env(safe-area-inset-bottom))] bg-navy-900 lg:hidden" aria-hidden />
      <nav
        aria-label="Navigasi utama"
        className="tabbar fixed inset-x-0 bottom-0 z-40 border-t border-ink/10 bg-paper/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden"
        style={{ viewTransitionName: "site-tabbar" }}
      >
        <ul className="mx-auto grid h-[4.25rem] max-w-lg grid-cols-5 px-1">
          {NAV.map((n) => {
            const on = isActive(pathname, n.href);
            const Icon = n.icon;
            return (
              <li key={n.href}>
                <Link
                  href={n.href}
                  aria-current={on ? "page" : undefined}
                  className={`group flex h-full flex-col items-center justify-center gap-1 text-[10.5px] font-semibold tracking-wide transition-colors ${
                    on ? "text-navy-800" : "text-ink/50 active:text-ink"
                  }`}
                >
                  <span
                    className={`tab-pill flex h-8 w-14 items-center justify-center rounded-full transition-all duration-300 ${
                      on ? "bg-navy-800 text-gold-300 shadow-[0_6px_14px_-6px_rgb(13_27_92/0.7)]" : "group-active:scale-90"
                    }`}
                  >
                    <Icon width={20} height={20} strokeWidth={on ? 2 : 1.8} />
                  </span>
                  {n.short}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}
