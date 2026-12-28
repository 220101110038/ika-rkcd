"use client";

import { onAuthStateChanged, signOut, type User } from "firebase/auth";
import { createContext, useContext, useEffect, useState } from "react";
import { isAdmin } from "@/lib/data";
import { auth, isFirebaseConfigured } from "@/lib/firebase";

type AuthState = {
  loading: boolean;
  user: User | null;
  admin: boolean;
  logout: () => Promise<void>;
};

const Ctx = createContext<AuthState>({
  loading: true,
  user: null,
  admin: false,
  logout: async () => {},
});

export const useAuth = () => useContext(Ctx);

/**
 * UID yang baru saja lolos verifikasi server saat login. Dengan ini panel admin
 * tidak perlu menunggu pengecekan Firestore kedua kalinya setelah berpindah halaman.
 */
let verifiedUid: string | null = null;
const verifiedListeners = new Set<(uid: string) => void>();

export async function syncAdminServerSession(user: User): Promise<boolean> {
  try {
    const idToken = await user.getIdToken();
    const res = await fetch("/api/admin/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ idToken }),
    });
    if (res.ok) {
      verifiedUid = user.uid;
      verifiedListeners.forEach((fn) => fn(user.uid));
    }
    return res.ok;
  } catch {
    return false;
  }
}

export async function clearAdminServerSession(): Promise<void> {
  verifiedUid = null;
  try {
    await fetch("/api/admin/session", { method: "DELETE" });
  } catch {
    // Abaikan kegagalan jaringan saat membersihkan cookie
  }
}

export default function AuthProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<Omit<AuthState, "logout">>({
    loading: isFirebaseConfigured,
    user: null,
    admin: false,
  });

  useEffect(() => {
    if (!isFirebaseConfigured) return;
    const onVerified = (uid: string) =>
      setState((s) => (s.user?.uid === uid ? { loading: false, user: s.user, admin: true } : s));
    verifiedListeners.add(onVerified);
    const unsub = onAuthStateChanged(auth(), async (user) => {
      if (!user) {
        setState({ loading: false, user: null, admin: false });
        return;
      }
      if (verifiedUid === user.uid) {
        setState({ loading: false, user, admin: true });
        return;
      }
      setState({ loading: true, user, admin: false });
      let admin = false;
      try {
        await user.getIdToken();
        admin = await isAdmin(user.uid);
      } catch {
        admin = false;
      }
      setState((s) => (s.user?.uid === user.uid && s.admin ? s : { loading: false, user, admin: admin || verifiedUid === user.uid }));
    });
    return () => {
      verifiedListeners.delete(onVerified);
      unsub();
    };
  }, []);

  const logout = async () => {
    await clearAdminServerSession();
    if (isFirebaseConfigured) await signOut(auth());
  };

  return <Ctx.Provider value={{ ...state, logout }}>{children}</Ctx.Provider>;
}
