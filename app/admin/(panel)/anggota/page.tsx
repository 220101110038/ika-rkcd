import { Suspense } from "react";
import AnggotaView from "@/components/admin/AnggotaView";

export const instant = false;

export default function Page() {
  return (
    <Suspense>
      <AnggotaView />
    </Suspense>
  );
}
