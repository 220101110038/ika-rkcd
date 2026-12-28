import type { Metadata } from "next";
import PageTransition from "@/components/motion/PageTransition";
import { TentangView } from "@/components/jurnal/views";

export const metadata: Metadata = { title: "Tentang Jurnal" };

export default function Page() {
  return (
    <PageTransition>
      <TentangView />
    </PageTransition>
  );
}
