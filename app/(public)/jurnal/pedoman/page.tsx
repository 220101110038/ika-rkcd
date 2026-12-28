import type { Metadata } from "next";
import PageTransition from "@/components/motion/PageTransition";
import { PedomanView } from "@/components/jurnal/views";

export const metadata: Metadata = { title: "Pedoman Penulis" };

export default function Page() {
  return (
    <PageTransition>
      <PedomanView />
    </PageTransition>
  );
}
