import type { Metadata } from "next";
import DaftarView from "@/components/site/DaftarView";
import PageHero from "@/components/site/PageHero";
import PageTransition from "@/components/motion/PageTransition";

export const metadata: Metadata = {
  title: "Pendataan Anggota",
  description: "Formulir pendataan Alumni IKA-PMII Rayon KAWAH Chondrodimuko dengan NIA otomatis.",
};

export default function DaftarPage() {
  return (
    <PageTransition>
      <>
        <PageHero
          chip="Pendataan Anggota"
          title="Registrasi Alumni"
          description="Isi biodata Anda dengan benar. Nomor Induk Anggota (NIA) akan dibuat otomatis oleh sistem setelah data terkirim."
        />
        <div className="mx-auto max-w-3xl px-4 pb-12 sm:px-6 sm:pb-16">
          <DaftarView />
        </div>
      </>
    </PageTransition>
  );
}
