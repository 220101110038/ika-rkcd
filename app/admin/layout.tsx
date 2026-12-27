import type { Metadata } from "next";
import AuthProvider from "@/components/admin/AuthProvider";

export const metadata: Metadata = {
  title: "Panel Pengurus",
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return <AuthProvider>{children}</AuthProvider>;
}
