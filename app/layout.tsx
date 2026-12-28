import type { Metadata, Viewport } from "next";
import { Fraunces, JetBrains_Mono, Oswald, Plus_Jakarta_Sans, Source_Sans_3 } from "next/font/google";
import { ORG_FULL } from "@/lib/defaults";
import { SITE_URL } from "@/lib/site";
import "./globals.css";

// Situs: Fraunces (judul & teks naratif, serif berkarakter) + Plus Jakarta Sans (antarmuka, rancangan tipografer Indonesia).
// KTA: Oswald + Source Sans 3, sama persis dengan desain kartu resmi.
const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
  style: ["normal", "italic"],
  axes: ["SOFT", "WONK", "opsz"],
});
const jakarta = Plus_Jakarta_Sans({ variable: "--font-jakarta", subsets: ["latin"], style: ["normal", "italic"] });
const oswald = Oswald({ variable: "--font-oswald", subsets: ["latin"], weight: ["400", "500", "600", "700"] });
const source = Source_Sans_3({ variable: "--font-source", subsets: ["latin"], weight: ["400", "600", "700"], style: ["normal", "italic"] });
const mono = JetBrains_Mono({ variable: "--font-jet", subsets: ["latin"], weight: ["500", "700"] });

const googleVerification = process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION?.trim();

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  applicationName: ORG_FULL,
  title: { default: `Database Anggota · ${ORG_FULL}`, template: `%s · IKA-PMII Rayon KAWAH` },
  description:
    'Database Alumni & Kader IKA-PMII Rayon "KAWAH" Chondrodimuko: pendataan anggota, Nomor Induk Anggota (NIA) otomatis, dan cek Kartu Tanda Anggota (KTA) digital.',
  keywords: ["IKA-PMII", "PMII", "Rayon KAWAH", "Chondrodimuko", "alumni PMII", "database anggota", "KTA digital", "Journal Sahabat"],
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 } },
  openGraph: { type: "website", locale: "id_ID", siteName: ORG_FULL, images: ["/Logo IKA-PMII.png"] },
  twitter: { card: "summary_large_image", images: ["/Logo IKA-PMII.png"] },
  ...(googleVerification ? { verification: { google: googleVerification } } : {}),
};

export const viewport: Viewport = {
  themeColor: "#0b1647",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="id"
      data-scroll-behavior="smooth"
      className={`${fraunces.variable} ${jakarta.variable} ${oswald.variable} ${source.variable} ${mono.variable} h-full`}
    >
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
