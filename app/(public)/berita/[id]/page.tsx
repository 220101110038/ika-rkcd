import type { Metadata } from "next";
import { Suspense } from "react";
import BeritaDetailView from "@/components/berita/BeritaDetailView";
import PageTransition from "@/components/motion/PageTransition";
import { ambilBeritaServer, jsonLdBerita, metadataBerita } from "@/lib/berita-server";

type Props = { params: Promise<{ id: string }> };

/** Judul, ringkasan, dan gambar pratinjau untuk WhatsApp / Facebook / X / Google. */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  return metadataBerita(id);
}

async function Isi({ params }: Props) {
  const { id } = await params;
  // Data dari server (di-cache) agar judul & sampul langsung tampil; bila gagal, klien mengambil sendiri
  const awal = await ambilBeritaServer(id);
  return (
    <>
      {awal && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdBerita(awal) }} />}
      <BeritaDetailView id={id} awal={awal} />
    </>
  );
}

export default function BeritaDetailPage({ params }: Props) {
  return (
    <PageTransition>
      <Suspense fallback={<div className="mx-auto h-96 max-w-3xl px-4 pt-10" aria-busy />}>
        <Isi params={params} />
      </Suspense>
    </PageTransition>
  );
}
