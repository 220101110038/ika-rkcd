import type { Metadata } from "next";
import { Suspense } from "react";
import CekDataView from "@/components/site/CekDataView";
import PageHero from "@/components/site/PageHero";
import PageTransition from "@/components/motion/PageTransition";

export const metadata: Metadata = {
  title: "Cek Data & KTA",
  description: "Cek status keanggotaan dan Kartu Tanda Anggota digital IKA-PMII Rayon KAWAH menggunakan NIA.",
};

export default function CekDataPage() {
  return (
    <PageTransition>
      <>
        <PageHero
          chip="Verifikasi Anggota"
          title="Cek Data & KTA"
          description="Masukkan Nomor Induk Anggota (NIA) untuk menampilkan Kartu Tanda Anggota digital dan status verifikasi."
        />
        <div className="mx-auto max-w-3xl px-4">
          <Suspense fallback={<div className="card h-28 animate-pulse" />}>
            <CekDataView />
          </Suspense>
        </div>
      </>
    </PageTransition>
  );
}
