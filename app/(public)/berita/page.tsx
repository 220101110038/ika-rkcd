import type { Metadata } from "next";
import { Suspense } from "react";
import BeritaListView from "@/components/berita/BeritaListView";
import PageHero from "@/components/site/PageHero";
import PageTransition from "@/components/motion/PageTransition";
import { daftarBeritaServer } from "@/lib/berita-server";

export const metadata: Metadata = {
  title: "Berita",
  description: "Kabar kegiatan, liputan, dan gagasan keluarga besar Alumni & Kader IKA-PMII Rayon KAWAH Chondrodimuko.",
};

export default function BeritaPage() {
  return (
    <PageTransition>
      <>
        <PageHero
          wide
          chip="Kabar Keluarga Besar"
          title="Berita"
          description="Liputan kegiatan, kabar alumni, dan gagasan dari Alumni & Kader Rayon KAWAH — ditulis bersama, disunting redaktur."
        />
        <Suspense fallback={<div className="mx-auto h-96 max-w-6xl px-4" aria-busy />}>
          <DaftarDariServer />
        </Suspense>
      </>
    </PageTransition>
  );
}

async function DaftarDariServer() {
  return <BeritaListView awal={await daftarBeritaServer()} />;
}
