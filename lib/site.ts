/** Alamat kanonik situs (tanpa garis miring di akhir). Atur NEXT_PUBLIC_SITE_URL di hosting. */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL?.trim() || "https://www.ikapmii-rkcd.com").replace(/\/+$/, "");
