import crypto from "node:crypto";

export const ADMIN_COOKIE_NAME = "ika_admin_session";
export const ADMIN_SESSION_MAX_AGE = 60 * 60 * 12; // 12 jam

function getSessionSecret(): string {
  return (
    process.env.ADMIN_SESSION_SECRET?.trim() ||
    process.env.CLOUDINARY_API_SECRET?.trim() ||
    `ika-fallback-${process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ?? "dev"}-${process.env.NEXT_PUBLIC_FIREBASE_APP_ID ?? "local"}`
  );
}

function hmacHex(payload: string): string {
  return crypto.createHmac("sha256", getSessionSecret()).update(payload).digest("hex");
}

export function createAdminSessionToken(uid: string): string {
  const exp = Math.floor(Date.now() / 1000) + ADMIN_SESSION_MAX_AGE;
  const payload = `${uid}.${exp}`;
  const sig = hmacHex(payload);
  return `${payload}.${sig}`;
}

export function verifyAdminSessionToken(token: string | undefined): boolean {
  if (!token) return false;
  const parts = token.split(".");
  if (parts.length !== 3) return false;
  const [uid, expStr, sig] = parts;
  if (!uid || !/^\d+$/.test(expStr) || !/^[0-9a-f]{64}$/.test(sig)) return false;

  const exp = Number(expStr);
  if (exp <= Math.floor(Date.now() / 1000)) return false;

  const expected = hmacHex(`${uid}.${expStr}`);
  try {
    return crypto.timingSafeEqual(Buffer.from(sig, "hex"), Buffer.from(expected, "hex"));
  } catch {
    return false;
  }
}

/** Ambil isi token tanpa verifikasi; keabsahannya dibuktikan oleh Firestore di bawah. */
function decodeIdToken(idToken: string): { uid: string; email: string } | null {
  const part = idToken.split(".")[1];
  if (!part) return null;
  try {
    const payload = JSON.parse(Buffer.from(part, "base64url").toString("utf8")) as { sub?: string; email?: string };
    if (!payload.sub || !/^[A-Za-z0-9_-]{1,128}$/.test(payload.sub)) return null;
    return { uid: payload.sub, email: payload.email ?? "" };
  } catch {
    return null;
  }
}

/**
 * Verifikasi admin cukup dengan satu permintaan: membaca admins/{uid} lewat
 * REST Firestore memakai ID token pengguna. Firestore sendiri memeriksa tanda
 * tangan, masa berlaku, dan proyek token, sementara aturan keamanan hanya
 * mengizinkan pemilik token membaca dokumen admins/{uid}-nya. Jadi bila
 * permintaan ini berhasil dan dokumennya ada, token sah dan uid-nya benar.
 */
export async function verifyFirebaseAdminIdToken(idToken: string): Promise<{ uid: string; email: string } | null> {
  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID?.trim();
  if (!projectId || !idToken) return null;
  const claims = decodeIdToken(idToken);
  if (!claims) return null;

  try {
    const res = await fetch(
      `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/databases/(default)/documents/admins/${encodeURIComponent(claims.uid)}`,
      {
        headers: { Authorization: `Bearer ${idToken}` },
        cache: "no-store",
        signal: AbortSignal.timeout(8000),
      },
    );
    return res.ok ? claims : null;
  } catch {
    return null;
  }
}
