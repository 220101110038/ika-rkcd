import { auth, isFirebaseConfigured } from "./firebase";
import { compressImageToFile, cropToDataUrl } from "./image";

export type UploadScope = "anggota" | "berita" | "pengaturan";

type SignResponse =
  | {
      mode: "signed";
      cloudName: string;
      apiKey: string;
      timestamp: number;
      signature: string;
      folder: string;
      publicId: string;
    }
  | { mode: "unsigned"; cloudName: string; uploadPreset: string; folder: string; publicId: string };

/** Cloudinary opsional: bila tidak diisi, pas foto disimpan ringkas langsung di Firestore. */
export const isCloudinaryConfigured = Boolean(process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME);

const MAX_INPUT_BYTES = 15 * 1024 * 1024;

async function requestSignature(scope: UploadScope, filename: string): Promise<SignResponse> {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (isFirebaseConfigured) {
    const token = await auth().currentUser?.getIdToken().catch(() => "");
    if (token) headers.Authorization = `Bearer ${token}`;
  }
  const res = await fetch("/api/cloudinary/sign", {
    method: "POST",
    headers,
    body: JSON.stringify({ scope, filename }),
  });
  const data = (await res.json().catch(() => ({}))) as SignResponse & { error?: string };
  if (!res.ok) throw new Error(data.error || "Gagal menyiapkan unggahan foto.");
  return data;
}

/**
 * Unggah pas foto. Dengan Cloudinary → URL CDN (dipotong 3x4 otomatis saat ditampilkan).
 * Tanpa Cloudinary → gambar dipotong 3x4 & dikompres menjadi data URL (± 40 KB).
 */
export async function uploadFoto(file: File, scope: UploadScope = "anggota"): Promise<string> {
  checkImage(file);
  if (!isCloudinaryConfigured) return cropToDataUrl(file, 480, 640, 0.8);
  return uploadToCloudinary(file, scope);
}

/**
 * Unggah gambar sampul berita (lanskap 16:9). Tanpa Cloudinary → dipotong 16:9
 * & dikompres menjadi data URL (± 100 KB) agar muat di dokumen Firestore.
 */
export async function uploadSampul(file: File, scope: UploadScope = "berita"): Promise<string> {
  checkImage(file);
  if (!isCloudinaryConfigured) return cropToDataUrl(file, 960, 540, 0.72);
  return uploadToCloudinary(file, scope);
}

function checkImage(file: File) {
  if (!file.type.startsWith("image/")) throw new Error("Berkas harus berupa gambar (JPG, PNG, WebP).");
  if (file.size > MAX_INPUT_BYTES) throw new Error("Ukuran gambar terlalu besar (maksimal 15 MB).");
}

/**
 * Unggah gambar utuh (tidak dipotong) untuk blanko KTA, tanda tangan & stempel.
 * Wajib Cloudinary: gambar beresolusi tinggi terlalu besar untuk disimpan di Firestore.
 */
export async function uploadGambar(file: File, maxDim = 4000, quality = 0.95): Promise<string> {
  checkImage(file);
  if (!isCloudinaryConfigured) throw new Error("Unggah blanko memerlukan Cloudinary (isi CLOUDINARY_* di .env.local).");
  // Berkas asli (≤ 9 MB) diunggah apa adanya tanpa kompresi ulang agar kualitas cetak tidak turun;
  // ukuran tampilan diatur lewat transformasi Cloudinary saat ditampilkan.
  if (file.size <= 9 * 1024 * 1024 && /^image\/(png|jpeg|webp)$/.test(file.type)) {
    return uploadToCloudinary(file, "pengaturan", 0, quality);
  }
  return uploadToCloudinary(file, "pengaturan", maxDim, quality);
}

async function uploadToCloudinary(file: File, scope: UploadScope, maxDim = 1400, quality = 0.85): Promise<string> {
  const prepared = maxDim > 0 ? await compressImageToFile(file, maxDim, quality) : file;
  const sign = await requestSignature(scope, prepared.name);
  const form = new FormData();
  form.append("file", prepared);
  form.append("folder", sign.folder);
  form.append("public_id", sign.publicId);
  if (sign.mode === "signed") {
    form.append("api_key", sign.apiKey);
    form.append("timestamp", String(sign.timestamp));
    form.append("signature", sign.signature);
  } else {
    form.append("upload_preset", sign.uploadPreset);
  }
  const res = await fetch(`https://api.cloudinary.com/v1_1/${encodeURIComponent(sign.cloudName)}/image/upload`, {
    method: "POST",
    body: form,
  });
  const data = (await res.json().catch(() => ({}))) as { secure_url?: string; error?: { message?: string } };
  if (!res.ok || !data.secure_url) throw new Error(data.error?.message || "Gagal mengunggah foto.");
  return data.secure_url;
}

const isCloudinaryImage = (url: string) => url.includes("res.cloudinary.com/") && url.includes("/image/upload/");

/** Sampul lanskap terkompresi (transformasi Cloudinary). */
export function sampulUrl(url: string, width = 1200): string {
  if (!url || !isCloudinaryImage(url)) return url;
  return url.replace("/image/upload/", `/image/upload/f_auto,q_auto,c_fill,ar_16:9,g_auto,w_${width}/`);
}

/** Pas foto 3x4 dengan wajah di tengah (transformasi Cloudinary). */
export function pasFotoUrl(url: string, width = 300, hd = false): string {
  if (!url || !isCloudinaryImage(url)) return url;
  const fmt = hd ? "f_jpg,q_100" : "f_auto,q_auto";
  return url.replace("/image/upload/", `/image/upload/${fmt},c_fill,ar_3:4,g_face,w_${width}/`);
}

/**
 * Gambar utuh dengan lebar tertentu. `hd` untuk ekspor PDF: PNG bila `transparan`
 * (TTD / stempel) agar latar tetap tembus pandang, selain itu JPG kualitas penuh.
 */
export function gambarUrl(url: string, width: number, hd = false, transparan = false): string {
  if (!url || !isCloudinaryImage(url)) return url;
  const fmt = hd ? (transparan ? "f_png" : "f_jpg,q_100") : "f_auto,q_auto";
  return url.replace("/image/upload/", `/image/upload/${fmt},c_limit,w_${width}/`);
}

/** Hapus foto dari Cloudinary di latar belakang (hanya saat admin login). */
export async function deleteFromCloudinary(url: string): Promise<void> {
  if (!url?.startsWith("https://res.cloudinary.com/") || !isFirebaseConfigured) return;
  try {
    const token = await auth().currentUser?.getIdToken();
    if (!token) return;
    await fetch("/api/cloudinary/delete", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ urls: [url] }),
    });
  } catch {
    // best-effort
  }
}
