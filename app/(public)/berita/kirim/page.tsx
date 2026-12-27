import type { Metadata } from "next";
import KirimBeritaView from "@/components/berita/KirimBeritaView";
import PageHero from "@/components/site/PageHero";
import PageTransition from "@/components/motion/PageTransition";

export const metadata: Metadata = {
  title: "Kirim Tulisan",
  description: "Kirim berita, liputan kegiatan, atau opini untuk ditinjau redaktur IKA-PMII Rayon KAWAH.",
};

export default function KirimBeritaPage() {
  return (
    <PageTransition>
      <>
        <PageHero
          wide
          chip="Meja Redaksi"
          title="Kirim Tulisan"
          description="Siapa pun boleh menulis. Tulisan Anda akan ditinjau redaktur terlebih dahulu sebelum tampil di halaman Berita."
        />
        <div className="mx-auto max-w-6xl px-4 pb-24">
          <KirimBeritaView />
        </div>
      </>
    </PageTransition>
  );
}
