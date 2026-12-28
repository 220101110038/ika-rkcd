"use client";

import { DEFAULT_BLANKO, getDaftarBlanko, type DaftarBlanko } from "./blanko";
import { createCachedStore, useCachedStore } from "./cached-store";
import { getFormFields, getNiaConfig, getSiteSettings, getStats } from "./data";
import { DEFAULT_FIELDS, DEFAULT_SETTINGS } from "./defaults";
import { DEFAULT_NIA } from "./nia";
import { DEFAULT_STRUKTUR, getStruktur, type Struktur } from "./struktur";
import { DEFAULT_PROFIL, getKunjungan, getProfilJurnal, listArtikelPublik, listTerbitanPublik, type Artikel, type ProfilJurnal, type Terbitan } from "./jurnal";
import type { FormField, NiaConfig, SiteSettings, Statistik } from "./types";

const settingsStore = createCachedStore<SiteSettings>(getSiteSettings, () => DEFAULT_SETTINGS);
const fieldsStore = createCachedStore<FormField[]>(getFormFields, () => DEFAULT_FIELDS);
const niaStore = createCachedStore<NiaConfig>(getNiaConfig, () => DEFAULT_NIA);
const statsStore = createCachedStore<Statistik | null>(getStats, () => null);
const blankoStore = createCachedStore<DaftarBlanko>(getDaftarBlanko, () => DEFAULT_BLANKO);
const strukturStore = createCachedStore<Struktur>(getStruktur, () => DEFAULT_STRUKTUR);
const jurnalStore = createCachedStore<ProfilJurnal>(getProfilJurnal, () => DEFAULT_PROFIL);
const terbitanStore = createCachedStore<Terbitan[]>(listTerbitanPublik, () => []);
const artikelStore = createCachedStore<Artikel[]>(listArtikelPublik, () => []);
const kunjunganStore = createCachedStore<number>(getKunjungan, () => 0);

/** Kosongkan cache setelah admin menyimpan pengaturan. */
export function clearConfigCache() {
  settingsStore.clear();
  fieldsStore.clear();
  niaStore.clear();
  statsStore.clear();
  blankoStore.clear();
  strukturStore.clear();
  jurnalStore.clear();
  artikelStore.clear();
  terbitanStore.clear();
}

export function useSiteSettings(): SiteSettings {
  return useCachedStore(settingsStore, DEFAULT_SETTINGS).value ?? DEFAULT_SETTINGS;
}

/** `null` selama dimuat. */
export function useFormFields(): FormField[] | null {
  return useCachedStore(fieldsStore, DEFAULT_FIELDS).value;
}

export function useNiaConfig(): NiaConfig | null {
  return useCachedStore(niaStore, DEFAULT_NIA).value;
}

export function useStats(): Statistik | null {
  return useCachedStore(statsStore, null).value;
}

/** Daftar blanko KTA; `null` selama dimuat (kartu belum dirender agar desain bawaan tidak berkedip). */
export function useDaftarBlanko(): DaftarBlanko | null {
  return useCachedStore(blankoStore, DEFAULT_BLANKO).value;
}

/** Struktur kepengurusan; `null` selama dimuat. */
export function useStruktur(): Struktur | null {
  return useCachedStore(strukturStore, DEFAULT_STRUKTUR).value;
}

/** Profil & kebijakan Journal Sahabat (bawaan dipakai bila belum diatur). */
export function useProfilJurnal(): ProfilJurnal {
  return useCachedStore(jurnalStore, DEFAULT_PROFIL).value ?? DEFAULT_PROFIL;
}

/** Terbitan jurnal yang sudah terbit, terbaru dahulu; `null` selama dimuat. */
export function useTerbitanPublik(): Terbitan[] | null {
  return useCachedStore(terbitanStore, []).value;
}

/** Seluruh artikel jurnal yang sudah terbit; `null` selama dimuat. */
export function useArtikelPublik(): Artikel[] | null {
  return useCachedStore(artikelStore, []).value;
}

/** Total kunjungan beranda jurnal; `null` selama dimuat. */
export function useKunjunganJurnal(): number | null {
  return useCachedStore(kunjunganStore, 0).value;
}
