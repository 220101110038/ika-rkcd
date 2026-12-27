import SiteFooter from "@/components/site/SiteFooter";
import SiteHeader, { SiteTabBar } from "@/components/site/SiteHeader";

export default function PublicLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <SiteHeader />
      <main className="flex-1">{children}</main>
      <SiteFooter />
      <SiteTabBar />
    </>
  );
}
