import type { Metadata } from "next";
import PageTransition from "@/components/motion/PageTransition";
import { RedaksiView } from "@/components/jurnal/views";

export const metadata: Metadata = { title: "Tim Redaksi" };

export default function Page() {
  return (
    <PageTransition>
      <RedaksiView />
    </PageTransition>
  );
}
