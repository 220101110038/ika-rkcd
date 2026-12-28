"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { sendPasswordResetEmail, signInWithEmailAndPassword, signOut } from "firebase/auth";
import Logos from "@/components/Logos";
import { IconShield, Spinner } from "@/components/icons";
import { clearAdminServerSession, syncAdminServerSession, useAuth } from "@/components/admin/AuthProvider";
import FirebaseNotice from "@/components/admin/FirebaseNotice";
import { firebaseErrorMessage } from "@/lib/data";
import { auth, isFirebaseConfigured } from "@/lib/firebase";

export default function LoginView() {
  const router = useRouter();
  const { user, admin, loading } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  // Selama proses login manual berjalan, efek sinkronisasi di bawah tidak boleh
  // ikut campur (dulu efek ini bisa menghapus cookie sesi yang baru dibuat).
  const submitting = useRef(false);

  // Sesi Firebase masih aktif tetapi cookie server kedaluwarsa: sinkronkan otomatis
  useEffect(() => {
    if (loading || !user || submitting.current) return;
    let active = true;
    (async () => {
      if (admin) {
        const ok = await syncAdminServerSession(user);
        if (active && ok) router.replace("/admin");
      } else {
        await clearAdminServerSession();
      }
    })();
    return () => {
      active = false;
    };
  }, [loading, user, admin, router]);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setBusy(true);
    submitting.current = true;
    try {
      const cred = await signInWithEmailAndPassword(auth(), email.trim(), password);
      if (!(await syncAdminServerSession(cred.user))) {
        await signOut(auth());
        setError("Akses ditolak. Akun ini tidak terdaftar sebagai pengurus.");
        setBusy(false);
        submitting.current = false;
        return;
      }
      router.replace("/admin");
    } catch (err) {
      setError(firebaseErrorMessage(err));
      setBusy(false);
      submitting.current = false;
    }
  };

  const onReset = async () => {
    setError(null);
    setInfo(null);
    if (!email.trim()) return setError("Isi email terlebih dahulu untuk mengatur ulang kata sandi.");
    try {
      await sendPasswordResetEmail(auth(), email.trim());
      setInfo("Tautan atur ulang kata sandi telah dikirim ke email Anda (jika terdaftar).");
    } catch (err) {
      setError(firebaseErrorMessage(err));
    }
  };

  return (
    <div className="flex min-h-dvh flex-1 items-center justify-center px-4 py-10">
      <div className="w-full max-w-sm animate-rise">
        <div className="mb-8 text-center">
          <Logos size={48} preload className="mx-auto w-fit gap-3" />
          <p className="mt-6 inline-flex items-center gap-1.5 rounded-full bg-navy-800/[0.07] px-3 py-1 text-xs font-semibold tracking-wide text-navy-800">
            <IconShield width={12} height={12} /> Akses Terbatas
          </p>
          <h1 className="mt-4 font-display text-2xl font-semibold text-ink">Panel Pengurus</h1>
          <p className="mt-1 text-sm text-ink/60">IKA-PMII Rayon &ldquo;KAWAH&rdquo; Chondrodimuko</p>
        </div>
        {!isFirebaseConfigured ? (
          <FirebaseNotice />
        ) : (
          <form onSubmit={onSubmit} className="card space-y-5 p-6">
            <div>
              <label htmlFor="email" className="label">
                Email
              </label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                required
                className="input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="password" className="label">
                Kata Sandi
              </label>
              <input
                id="password"
                type="password"
                autoComplete="current-password"
                required
                className="input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
            {error && (
              <p role="alert" className="rounded-md bg-red-50 px-3 py-2.5 text-sm font-medium text-red-700">
                {error}
              </p>
            )}
            {info && <p className="rounded-md bg-navy-700/[0.07] px-3 py-2.5 text-sm font-medium text-navy-700">{info}</p>}
            <button type="submit" className="btn-primary w-full py-3" disabled={busy}>
              {busy && <Spinner />} Masuk
            </button>
            <button type="button" onClick={onReset} className="w-full text-center text-sm text-navy-700 hover:underline">
              Lupa kata sandi?
            </button>
          </form>
        )}
        <p className="mt-6 text-center">
          <Link href="/" className="text-sm text-ink/60 hover:text-ink">
            &larr; Kembali ke beranda
          </Link>
        </p>
      </div>
    </div>
  );
}
