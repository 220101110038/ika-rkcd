/**
 * Mengecilkan resolusi & mengompres gambar besar di browser sebelum diunggah ke Cloudinary
 * agar unggahan tetap cepat pada jaringan seluler namun tetap tajam.
 */
export async function compressImageToFile(file: File, maxDim = 1600, quality = 0.82): Promise<File> {
  if (!file.type.startsWith("image/")) throw new Error("Berkas harus berupa gambar.");
  // GIF animasi biarkan apa adanya agar animasinya tidak hilang
  if (file.type === "image/gif" && file.size <= 4 * 1024 * 1024) return file;

  const bitmap = await loadBitmap(file);
  const scale = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height));

  // Jika resolusi sudah kecil dan ukuran file < 450 KB, langsung kirim file asli
  if (scale === 1 && file.size <= 450 * 1024 && /^image\/(webp|jpeg|png)$/.test(file.type)) {
    return file;
  }

  const w = Math.max(1, Math.round(bitmap.width * scale));
  const h = Math.max(1, Math.round(bitmap.height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return file;
  ctx.drawImage(bitmap, 0, 0, w, h);

  // PNG (mis. tanda tangan transparan) jangan jatuh ke JPEG agar latar transparan tidak hilang
  const blob =
    (await canvasToBlob(canvas, "image/webp", quality)) ??
    (await canvasToBlob(canvas, file.type === "image/png" ? "image/png" : "image/jpeg", quality));
  if (!blob) return file;

  const ext = blob.type === "image/webp" ? "webp" : blob.type === "image/png" ? "png" : "jpg";
  const baseName = file.name.replace(/\.[^.]+$/, "") || "foto";
  return new File([blob], `${baseName}.${ext}`, { type: blob.type });
}

function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob((b) => resolve(b && b.type === type ? b : null), type, quality));
}

async function loadBitmap(file: File): Promise<ImageBitmap | HTMLImageElement> {
  if ("createImageBitmap" in window) {
    try {
      return await createImageBitmap(file, { imageOrientation: "from-image" });
    } catch {
      /* fallback di bawah */
    }
  }
  return new Promise((resolve, reject) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("Gambar tidak dapat dibaca."));
    };
    img.src = objectUrl;
  });
}

/**
 * Potong gambar ke rasio tujuan (tengah) lalu kompres menjadi data URL JPEG.
 * Dipakai untuk pas foto bila Cloudinary tidak dikonfigurasi.
 */
export async function cropToDataUrl(file: File, width: number, height: number, quality = 0.8): Promise<string> {
  const bitmap = await loadBitmap(file);
  const target = width / height;
  const srcRatio = bitmap.width / bitmap.height;
  let sw = bitmap.width;
  let sh = bitmap.height;
  if (srcRatio > target) sw = Math.round(bitmap.height * target);
  else sh = Math.round(bitmap.width / target);
  const sx = Math.round((bitmap.width - sw) / 2);
  // Potret: geser sedikit ke atas agar kepala tidak terpotong
  const sy = Math.round((bitmap.height - sh) * 0.3);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Browser tidak mendukung pengolahan gambar.");
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(bitmap, sx, sy, sw, sh, 0, 0, width, height);
  return canvas.toDataURL("image/jpeg", quality);
}
