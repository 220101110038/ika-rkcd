"use client";

import { DEFAULT_BLANKO, getDaftarBlanko, type DaftarBlanko } from "./blanko";
import { createCachedStore, useCachedStore } from "./cached-store";
import { getFormFields, getNiaConfig, getSiteSettings, getStats } from "./data";
import { DEFAULT_FIELDS, DEFAULT_SETTINGS } from "./defaults";
import { DEFAULT_NIA } from "./nia";
import type { FormField, NiaConfig, SiteSettings, Statistik } from "./types";

const settingsStore = createCachedStore<SiteSettings>(getSiteSettings, () => DEFAULT_SETTINGS);
const fieldsStore = createCachedStore<FormField[]>(getFormFields, () => DEFAULT_FIELDS);
const niaStore = createCachedStore<NiaConfig>(getNiaConfig, () => DEFAULT_NIA);
const statsStore = createCachedStore<Statistik | null>(getStats, () => null);
const blankoStore = createCachedStore<DaftarBlanko>(getDaftarBlanko, () => DEFAULT_BLANKO);

/** Kosongkan cache setelah admin menyimpan pengaturan. */
export function clearConfigCache() {
  settingsStore.clear();
  fieldsStore.clear();
  niaStore.clear();
  statsStore.clear();
  blankoStore.clear();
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
