/** Ukuran KTA standar ID-1 (mm). */
const KTA_W = 85.6;
const KTA_H = 53.98;

/**
 * Lebar hasil render (px): 4000 px / 85,6 mm ≈ 1187 dpi, jauh di atas kebutuhan cetak (300–600 dpi).
 * 4000 × 2520 px ≈ 10 juta piksel, masih di bawah batas kanvas Safari iPhone (16,7 juta piksel).
 */
const TARGET_PX = 4000;

/**
 * Selama ekspor, ganti gambar kartu (blanko, pas foto, TTD, stempel) dengan versi
 * kualitas penuhnya (atribut `data-hd`). Mengembalikan fungsi untuk memulihkan.
 */
async function pakaiGambarHd(node: HTMLElement): Promise<() => void> {
  const imgs = Array.from(node.querySelectorAll<HTMLImageElement>("img[data-hd]")).filter(
    (img) => img.dataset.hd && img.dataset.hd !== img.src,
  );
  const asli = imgs.map((img) => img.src);
  await Promise.all(
    imgs.map(
      (img) =>
        new Promise<void>((resolve) => {
          const done = () => resolve();
          img.addEventListener("load", done, { once: true });
          // Gagal memuat versi HD: kembali ke gambar biasa agar ekspor tetap jalan
          img.addEventListener(
            "error",
            () => {
              img.src = asli[imgs.indexOf(img)];
              resolve();
            },
            { once: true },
          );
          img.src = img.dataset.hd!;
        }),
    ),
  );
  await Promise.all(imgs.map((img) => img.decode().catch(() => undefined)));
  return () => imgs.forEach((img, i) => (img.src = asli[i]));
}

async function renderJpeg(node: HTMLElement): Promise<string> {
  const { toJpeg } = await import("html-to-image");
  const pixelRatio = Math.max(2, TARGET_PX / Math.max(1, node.offsetWidth));
  const opts = {
    pixelRatio,
    quality: 0.98,
    backgroundColor: "#ffffff",
    cacheBust: false,
    timeout: 90000,
    // Animasi kilau hologram tidak ikut dicetak
    filter: (n: HTMLElement) => !(n instanceof HTMLElement && n.dataset?.noExport !== undefined),
    // Hasil unduhan berbentuk persegi panjang penuh: sudut membulat, bayangan & garis tepi
    // hanya untuk tampilan di layar (sudut membulat membuat pojok putih saat dicetak).
    style: { borderRadius: "0", boxShadow: "none", outline: "none", margin: "0" },
  };
  const pulihkan = await pakaiGambarHd(node);
  try {
    // Safari kadang belum menyertakan gambar pada render pertama; render dua kali agar lengkap
    const isSafari = /^((?!chrome|android).)*safari/i.test(navigator.userAgent);
    if (isSafari) await toJpeg(node, opts).catch(() => undefined);
    return await toJpeg(node, opts);
  } finally {
    pulihkan();
  }
}

/** Ekspor sisi-sisi kartu ke PDF seukuran KTA (85,6 x 54 mm), satu sisi per halaman. */
export async function downloadKartuPdf(nodes: HTMLElement[], filename: string): Promise<void> {
  const { jsPDF } = await import("jspdf");
  const pdf = new jsPDF({ orientation: "landscape", unit: "mm", format: [KTA_W, KTA_H], compress: true });
  for (let i = 0; i < nodes.length; i++) {
    const img = await renderJpeg(nodes[i]);
    if (i > 0) pdf.addPage([KTA_W, KTA_H], "landscape");
    pdf.addImage(img, "JPEG", 0, 0, KTA_W, KTA_H, undefined, "NONE");
  }
  pdf.setProperties({ title: filename.replace(/\.pdf$/i, "") });
  pdf.save(filename);
}

/** Unduh satu sisi kartu sebagai gambar JPG (untuk dibagikan di HP). */
export async function downloadKartuImage(node: HTMLElement, filename: string): Promise<void> {
  const img = await renderJpeg(node);
  const a = document.createElement("a");
  a.href = img;
  a.download = filename;
  a.click();
}
