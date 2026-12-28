import type { Metadata } from "next";
import PageTransition from "@/components/motion/PageTransition";
import { ArsipView } from "@/components/jurnal/views";

export const metadata: Metadata = { title: "Arsip" };

export default function Page() {
  return (
    <PageTransition>
      <ArsipView />
    </PageTransition>
  );
}
