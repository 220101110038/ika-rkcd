import PageTransition from "@/components/motion/PageTransition";
import { JurnalHomeView } from "@/components/jurnal/views";

export default function JurnalPage() {
  return (
    <PageTransition>
      <JurnalHomeView />
    </PageTransition>
  );
}
