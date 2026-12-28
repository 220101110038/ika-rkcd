"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { LOGO } from "@/components/Logos";
import {
  IconBallot,
  IconCard,
  IconDashboard,
  IconForm,
  IconHash,
  IconLogout,
  IconMenu,
  IconNews,
  IconSettings,
  IconUsers,
  IconBook,
  IconX,
  Spinner,
} from "@/components/icons";
import { isFirebaseConfigured } from "@/lib/firebase";
import { clearAdminServerSession, useAuth } from "./AuthProvider";
import FirebaseNotice from "./FirebaseNotice";

const NAV = [
  { href: "/admin", label: "Dashboard", icon: IconDashboard },
  { href: "/admin/anggota", label: "Database Anggota", icon: IconUsers },
  { href: "/admin/berita", label: "Berita", icon: IconNews },
  { href: "/admin/pemilihan", label: "Pemilihan", icon: IconBallot },
  { href: "/admin/jurnal", label: "Journal Sahabat", icon: IconBook },
  { href: "/admin/struktur", label: "Struktur Pengurus", icon: IconUsers },
  { href: "/admin/nia", label: "Rumus NIA", icon: IconHash },
  { href: "/admin/formulir", label: "Formulir", icon: IconForm },
  { href: "/admin/blanko", label: "Blanko KTA", icon: IconCard },
  { href: "/admin/pengaturan", label: "Pengaturan", icon: IconSettings },
];

export default function AdminShell({ children }: { children: React.ReactNode }) {
  const { loading, user, admin, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setOpen(false);
  }

  useEffect(() => {
    if (!isFirebaseConfigured || loading) return;
    if (!user || !admin) {
      void clearAdminServerSession().then(() => router.replace("/admin/login?reauth=1"));
    }
  }, [loading, user, admin, router]);

  if (!isFirebaseConfigured) {
    return (
      <div className="mx-auto max-w-lg px-4 py-20">
        <FirebaseNotice />
      </div>
    );
  }
  if (loading || !user || !admin) {
    return (
      <div className="flex min-h-dvh flex-1 items-center justify-center gap-3 text-navy-700">
        <Spinner /> Memeriksa akses…
      </div>
    );
  }

  const active = (href: string) => (href === "/admin" ? pathname === "/admin" : pathname.startsWith(href));

  const nav = (
    <nav className="space-y-[clamp(0.125rem,0.4dvh,0.25rem)]" aria-label="Menu admin">
      {NAV.map(({ href, label, icon: Icon }) => (
        <Link
          key={href}
          href={href}
          className={`flex items-center gap-3 rounded-md px-3.5 py-[clamp(0.3rem,0.95dvh,0.625rem)] text-sm font-medium transition ${
            active(href) ? "bg-navy-800 text-white" : "text-ink/60 hover:bg-ink/[0.04] hover:text-ink"
          }`}
        >
          <Icon className={active(href) ? "text-navy-700" : ""} /> {label}
        </Link>
      ))}
    </nav>
  );

  const footer = (
    <div className="shrink-0 space-y-2 border-t border-ink/10 pt-3">
      <p className="truncate px-1 text-xs text-ink/45">{user.email}</p>
      <button
        type="button"
        className="btn-ghost min-h-10 w-full justify-start px-3.5 text-red-700 hover:bg-red-50 hover:text-red-700"
        onClick={async () => {
          await logout();
          router.replace("/admin/login");
        }}
      >
        <IconLogout /> Keluar
      </button>
    </div>
  );

  const brand = (
    <Link href="/admin" className="flex items-center gap-3">
      <Image src={LOGO.ika} alt="" sizes="80px" className="h-11 w-11 object-contain" />
      <span className="leading-none">
        <span className="block font-display text-base font-semibold text-ink">IKA-PMII</span>
        <span className="mt-1 block text-[10px] font-semibold tracking-[0.2em] text-gold-700 uppercase">Panel Pengurus</span>
      </span>
    </Link>
  );

  return (
    <div className="flex min-h-dvh flex-1">
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col gap-[clamp(0.75rem,2.5dvh,1.75rem)] overflow-y-auto overscroll-contain [scrollbar-width:none] border-r border-ink/10 bg-white p-5 lg:flex">
        {brand}
        <div className="flex-1 shrink-0">{nav}</div>
        {footer}
      </aside>

      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            className="absolute inset-0 bg-ink/45"
            aria-label="Tutup menu"
            onClick={() => setOpen(false)}
          />
          <aside className="absolute inset-y-0 left-0 flex w-72 max-w-[85vw] animate-rise flex-col gap-[clamp(0.75rem,2.5dvh,1.75rem)] overflow-y-auto overscroll-contain [scrollbar-width:none] border-r border-ink/10 bg-white p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
            <div className="flex items-center justify-between">
              {brand}
              <button type="button" className="btn-ghost min-h-9 px-2" onClick={() => setOpen(false)} aria-label="Tutup menu">
                <IconX />
              </button>
            </div>
            <div className="flex-1 shrink-0">{nav}</div>
            {footer}
          </aside>
        </div>
      )}

      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-ink/10 bg-white px-4 lg:hidden">
          <button type="button" className="btn-ghost min-h-9 px-2" onClick={() => setOpen(true)} aria-label="Buka menu">
            <IconMenu />
          </button>
          <span className="font-sans text-xs font-bold tracking-[0.14em] text-ink uppercase">PANEL PENGURUS</span>
        </header>
        <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">{children}</main>
      </div>
    </div>
  );
}
