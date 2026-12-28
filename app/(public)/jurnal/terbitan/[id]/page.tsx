import type { Metadata } from "next";
import { Suspense } from "react";
import PageTransition from "@/components/motion/PageTransition";
import { TerbitanView } from "@/components/jurnal/views";

export const metadata: Metadata = { title: "Daftar Isi" };

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  return (
    <PageTransition>
      <Suspense fallback={<div className="h-96" aria-busy />}>{params.then(({ id }) => <TerbitanView id={id} />)}</Suspense>
    </PageTransition>
  );
}
