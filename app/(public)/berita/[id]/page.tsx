import { Suspense } from "react";
import BeritaDetailView from "@/components/berita/BeritaDetailView";
import PageTransition from "@/components/motion/PageTransition";

export default function BeritaDetailPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <PageTransition>
      <Suspense fallback={<div className="mx-auto h-96 max-w-3xl px-4 pt-10" aria-busy />}>
        {params.then(({ id }) => (
          <BeritaDetailView id={id} />
        ))}
      </Suspense>
    </PageTransition>
  );
}
