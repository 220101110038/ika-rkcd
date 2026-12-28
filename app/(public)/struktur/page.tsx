import type { Metadata } from "next";
import PageTransition from "@/components/motion/PageTransition";
import PageHero from "@/components/site/PageHero";
import StrukturView from "@/components/struktur/StrukturView";

export const metadata: Metadata = {
  title: "Struktur Pengurus",
  description: "Susunan pengurus IKA-PMII Rayon KAWAH Chondrodimuko: pimpinan, pengurus harian, serta bidang dan divisi.",
};

export default function StrukturPage() {
  return (
    <PageTransition>
      <>
        <PageHero
          wide
          chip="Kepengurusan"
          title="Struktur Pengurus"
          description="Wajah-wajah yang menggerakkan IKA-PMII Rayon KAWAH Chondrodimuko — dari pimpinan, pengurus harian, hingga setiap bidang dan divisi."
        />
        <div className="mx-auto max-w-6xl px-4 pb-20 sm:pb-24">
          <StrukturView />
        </div>
      </>
    </PageTransition>
  );
}
