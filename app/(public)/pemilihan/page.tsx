import type { Metadata } from "next";
import PemilihanListView from "@/components/pemilihan/PemilihanListView";
import PageHero from "@/components/site/PageHero";
import PageTransition from "@/components/motion/PageTransition";

export const metadata: Metadata = {
  title: "Pemilihan Ketua",
  description: "Pemilihan Ketua IKA-PMII Rayon KAWAH secara daring — khusus anggota yang sudah terdata dan memiliki NIA.",
};

export default function PemilihanPage() {
  return (
    <PageTransition>
      <>
        <PageHero
          chip="Suara Anggota"
          title="Pemilihan Ketua"
          description="Pemungutan suara daring khusus Alumni & Kader yang sudah terdata dan memiliki NIA. Satu anggota, satu suara, dan pilihan Anda tetap rahasia."
        />
        <div className="mx-auto max-w-5xl px-4 pb-24">
          <PemilihanListView />
        </div>
      </>
    </PageTransition>
  );
}
