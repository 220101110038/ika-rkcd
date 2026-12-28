import type { Metadata } from "next";
import PageTransition from "@/components/motion/PageTransition";
import { PenulisView } from "@/components/jurnal/views";

export const metadata: Metadata = { title: "Indeks Penulis" };

export default function Page() {
  return (
    <PageTransition>
      <PenulisView />
    </PageTransition>
  );
}
