import crypto from "node:crypto";

export function parseCloudinaryConfig() {
  let cloudName =
    process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME?.trim() || process.env.CLOUDINARY_CLOUD_NAME?.trim() || "";
  let apiKey = process.env.CLOUDINARY_API_KEY?.trim() || "";
  let apiSecret = process.env.CLOUDINARY_API_SECRET?.trim() || "";

  const cloudinaryUrl = process.env.CLOUDINARY_URL?.trim();
  if (cloudinaryUrl?.startsWith("cloudinary://")) {
    try {
      const parsed = new URL(cloudinaryUrl);
      apiKey ||= decodeURIComponent(parsed.username);
      apiSecret ||= decodeURIComponent(parsed.password);
      cloudName ||= parsed.hostname;
    } catch {
      // abaikan format yang tidak valid
    }
  }

  const rootFolder =
    (process.env.CLOUDINARY_FOLDER?.trim() || "ika-rkcd").replace(/^\/+|\/+$/g, "").replace(/[^a-zA-Z0-9/_-]/g, "-") ||
    "ika-rkcd";
  const uploadPreset = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET?.trim() || "";
  return { cloudName, apiKey, apiSecret, rootFolder, uploadPreset };
}

export function signCloudinaryParams(params: Record<string, string | number>, apiSecret: string): string {
  const toSign = Object.entries(params)
    .filter(([, v]) => v !== undefined && v !== null && v !== "")
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([k, v]) => `${k}=${v}`)
    .join("&");
  return crypto.createHash("sha1").update(toSign + apiSecret).digest("hex");
}
