"use client";

import { createCachedStore, useCachedStore } from "./cached-store";
import { getFormFields, getNiaConfig, getSiteSettings, getStats } from "./data";
import { DEFAULT_FIELDS, DEFAULT_SETTINGS } from "./defaults";
import { DEFAULT_NIA } from "./nia";
import type { FormField, NiaConfig, SiteSettings, Statistik } from "./types";

const settingsStore = createCachedStore<SiteSettings>(getSiteSettings, () => DEFAULT_SETTINGS);
const fieldsStore = createCachedStore<FormField[]>(getFormFields, () => DEFAULT_FIELDS);
const niaStore = createCachedStore<NiaConfig>(getNiaConfig, () => DEFAULT_NIA);
const statsStore = createCachedStore<Statistik | null>(getStats, () => null);

/** Kosongkan cache setelah admin menyimpan pengaturan. */
export function clearConfigCache() {
  settingsStore.clear();
  fieldsStore.clear();
  niaStore.clear();
  statsStore.clear();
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
