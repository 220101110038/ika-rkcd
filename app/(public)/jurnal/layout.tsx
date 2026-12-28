import type { Metadata } from "next";
import { JurnalFooter, JurnalMasthead, JurnalNav } from "@/components/jurnal/shared";

export const metadata: Metadata = {
  title: { default: "Journal Sahabat", template: "%s — Journal Sahabat" },
  description: "Journal Sahabat: jurnal ilmiah akses terbuka IKA-PMII Rayon KAWAH Chondrodimuko di bidang sains, pendidikan, sosial, budaya, keislaman, dan pengabdian masyarakat.",
};

export default function JurnalLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <JurnalMasthead />
      <JurnalNav />
      <div className="mx-auto max-w-6xl px-4 pt-8 pb-16 sm:pt-10 sm:pb-20">{children}</div>
      <JurnalFooter />
    </>
  );
}
