import { ViewTransition } from "react";

/**
 * Transisi lembut antarhalaman (React <ViewTransition> + View Transitions API browser).
 * Dipasang di tiap page.tsx — layout tetap ada saat berpindah halaman, jadi enter/exit
 * tidak akan terpicu di sana. Browser tanpa dukungan: berpindah biasa tanpa animasi.
 */
export default function PageTransition({ children }: { children: React.ReactNode }) {
  return (
    <ViewTransition enter="page" exit="page" default="none">
      {children}
    </ViewTransition>
  );
}
