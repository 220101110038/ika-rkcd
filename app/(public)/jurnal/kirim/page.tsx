import type { Metadata } from "next";
import PageTransition from "@/components/motion/PageTransition";
import { KirimView } from "@/components/jurnal/views";

export const metadata: Metadata = { title: "Kirim Naskah" };

export default function Page() {
  return (
    <PageTransition>
      <KirimView />
    </PageTransition>
  );
}
