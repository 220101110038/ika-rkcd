import HomeView from "@/components/site/home/HomeView";
import PageTransition from "@/components/motion/PageTransition";

export default function HomePage() {
  return (
    <PageTransition>
      <HomeView />
    </PageTransition>
  );
}
