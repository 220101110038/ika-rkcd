import { Suspense } from "react";
import PemilihanDetailView from "@/components/pemilihan/PemilihanDetailView";
import PageTransition from "@/components/motion/PageTransition";

export default function PemilihanDetailPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <PageTransition>
      <Suspense fallback={<div className="mx-auto mt-10 h-64 max-w-5xl" aria-busy />}>
        {params.then(({ id }) => (
          <PemilihanDetailView id={id} />
        ))}
      </Suspense>
    </PageTransition>
  );
}
