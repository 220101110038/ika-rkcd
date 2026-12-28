import type { Metadata } from "next";
import PageTransition from "@/components/motion/PageTransition";
import { KontakView } from "@/components/jurnal/views";

export const metadata: Metadata = { title: "Kontak" };

export default function Page() {
  return (
    <PageTransition>
      <KontakView />
    </PageTransition>
  );
}
