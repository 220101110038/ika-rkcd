import type { Metadata } from "next";
import PageTransition from "@/components/motion/PageTransition";
import { StatistikView } from "@/components/jurnal/statistik";

export const metadata: Metadata = { title: "Statistik" };

export default function Page() {
  return (
    <PageTransition>
      <StatistikView />
    </PageTransition>
  );
}
