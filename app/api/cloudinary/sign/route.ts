import crypto from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { ADMIN_COOKIE_NAME, verifyAdminSessionToken, verifyFirebaseAdminIdToken } from "@/lib/server-admin-auth";
import { parseCloudinaryConfig, signCloudinaryParams } from "@/lib/server-cloudinary";

/** "anggota" & "berita" terbuka untuk umum (pendaftar & pengirim tulisan); selain itu khusus pengurus. */
const PUBLIC_SCOPES = new Set(["anggota", "berita"]);
const ALLOWED_SCOPES = new Set(["anggota", "berita", "pengaturan"]);
const ALLOWED_EXT = new Set(["jpg", "jpeg", "png", "webp", "avif"]);

export async function POST(request: NextRequest) {
  const { cloudName, apiKey, apiSecret, rootFolder, uploadPreset } = parseCloudinaryConfig();
  if (!cloudName || ((!apiKey || !apiSecret) && !uploadPreset)) {
    return NextResponse.json(
      { error: "Cloudinary belum dikonfigurasi. Isi variabel CLOUDINARY_* pada .env.local." },
      { status: 503 },
    );
  }

  let body: { scope?: string; filename?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Permintaan tidak valid." }, { status: 400 });
  }

  const scope = ALLOWED_SCOPES.has(body.scope ?? "") ? (body.scope as string) : "anggota";
  if (!PUBLIC_SCOPES.has(scope)) {
    let authorized = verifyAdminSessionToken(request.cookies.get(ADMIN_COOKIE_NAME)?.value);
    if (!authorized) {
      const header = request.headers.get("authorization") ?? "";
      const idToken = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
      authorized = Boolean(idToken && (await verifyFirebaseAdminIdToken(idToken)));
    }
    if (!authorized) return NextResponse.json({ error: "Akses unggahan khusus pengurus." }, { status: 403 });
  }

  const name = (body.filename || "foto.webp").trim();
  const dot = name.lastIndexOf(".");
  const ext = dot > 0 ? name.slice(dot + 1).toLowerCase() : "";
  if (ext && !ALLOWED_EXT.has(ext)) {
    return NextResponse.json({ error: "Format gambar tidak didukung. Gunakan JPG, PNG, atau WebP." }, { status: 400 });
  }
  const base =
    (dot > 0 ? name.slice(0, dot) : name)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 40) || "foto";
  const publicId = `${base}-${crypto.randomBytes(4).toString("hex")}`;
  const folder = `${rootFolder}/${scope}`;

  if (apiKey && apiSecret) {
    const timestamp = Math.floor(Date.now() / 1000);
    const signature = signCloudinaryParams({ folder, public_id: publicId, timestamp }, apiSecret);
    return NextResponse.json({ mode: "signed", cloudName, apiKey, timestamp, signature, folder, publicId });
  }
  return NextResponse.json({ mode: "unsigned", cloudName, uploadPreset, folder, publicId });
}
