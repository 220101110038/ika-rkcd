"use client";
import { DaftarBatang } from "@/components/jurnal/statistik";
export default function Page() {
  const data = [
    { key: "a", label: "Model Kaderisasi Berbasis Komunitas di Lingkungan Kampus yang Panjang Sekali", sub: "Vol. 1 No. 1 (2026)", nilai: 128, href: "#" },
    { key: "b", label: "Literasi Digital Santri", sub: "Vol. 1 No. 1 (2026)", nilai: 74 },
    { key: "c", label: "Etnosains Tradisi Pesantren", nilai: 31 },
    { key: "d", label: "Artikel tanpa pembaca", nilai: 0 },
  ];
  return <div className="card max-w-xl rounded-2xl p-5 pt-12"><DaftarBatang data={data} satuan="kali dilihat" kosong="-" /></div>;
}
