"use client";

import { useCallback, useEffect, useState } from "react";
import { firebaseErrorMessage, listAnggota, syncStats } from "@/lib/data";
import type { Anggota } from "@/lib/types";

/** Muat seluruh data anggota (admin) & perbarui ringkasan statistik publik. */
export function useAnggotaList() {
  const [list, setList] = useState<Anggota[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    try {
      const data = await listAnggota();
      setList(data);
      setError(null);
      void syncStats(data).catch(() => undefined);
    } catch (e) {
      setError(firebaseErrorMessage(e));
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- muat data dari Firestore saat halaman dibuka
    void reload();
  }, [reload]);

  return { list, error, reload };
}
