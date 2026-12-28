import type { Metadata } from "next";
import { Suspense } from "react";
import PageTransition from "@/components/motion/PageTransition";
import { CariView } from "@/components/jurnal/views";

export const metadata: Metadata = { title: "Cari Artikel" };

export default function Page() {
  return (
    <PageTransition>
      <Suspense fallback={<div className="h-96" aria-busy />}>
        <CariView />
      </Suspense>
    </PageTransition>
  );
}
