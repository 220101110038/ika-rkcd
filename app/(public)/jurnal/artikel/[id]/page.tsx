import type { Metadata } from "next";
import { Suspense } from "react";
import PageTransition from "@/components/motion/PageTransition";
import { ArtikelView } from "@/components/jurnal/views";
import { metadataArtikel } from "@/lib/jurnal-meta";

type Props = { params: Promise<{ id: string }> };

/** Tag citation_* agar artikel terindeks Google Scholar. */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  return metadataArtikel(id);
}

export default function Page({ params }: Props) {
  return (
    <PageTransition>
      <Suspense fallback={<div className="h-96" aria-busy />}>{params.then(({ id }) => <ArtikelView id={id} />)}</Suspense>
    </PageTransition>
  );
}
