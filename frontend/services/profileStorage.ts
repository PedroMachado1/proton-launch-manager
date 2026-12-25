import { callable } from '@steambrew/client';
import { normalizeLanguage, normalizeProfilesStore } from '../domain/profiles';
import {
  createDefaultProfilesStore,
  DEFAULT_LANGUAGE,
  type ProfilesStore,
  type UiLanguage,
} from '../domain/types';

const LOCAL_STORAGE_KEY = 'plm.profiles.v1';
const LANGUAGE_STORAGE_KEY = 'plm.language.v1';
const DEFAULT_PATH_HINT = '~/.config/millennium/plugins/launch-manager/profiles.json';

interface LuaLoadResult {
  ok?: boolean;
  exists?: boolean;
  raw?: string;
  path?: string;
  error?: string;
}

interface LuaSaveResult {
  ok?: boolean;
  path?: string;
  error?: string;
}

interface LuaPathResult {
  ok?: boolean;
  path?: string;
  error?: string;
}

const loadProfilesRpc = callable<[], string>('load_profiles');
const saveProfilesRpc = callable<[{ payload: string }], string>('save_profiles');
const getStoragePathRpc = callable<[], string>('get_storage_path');

function getSafeLocalStorage(): Storage | null {
  try {
    const win = typeof window !== 'undefined' ? window : undefined;
    return win?.localStorage ?? null;
  } catch {
    return null;
  }
}

function readStoredLanguage(): UiLanguage {
  const ls = getSafeLocalStorage();
  if (!ls) return DEFAULT_LANGUAGE;
  try {
    return normalizeLanguage(ls.getItem(LANGUAGE_STORAGE_KEY));
  } catch {
    return DEFAULT_LANGUAGE;
  }
}

function writeStoredLanguage(lang: UiLanguage): void {
  const ls = getSafeLocalStorage();
  if (!ls) return;
  try {
    ls.setItem(LANGUAGE_STORAGE_KEY, lang);
  } catch {
    // Ignore storage quota or sandbox restrictions.
  }
}

function hasExplicitLanguageField(rawObj: unknown): rawObj is { language: UiLanguage } {
  if (!rawObj || typeof rawObj !== 'object' || Array.isArray(rawObj)) return false;
  const lang = (rawObj as Record<string, unknown>).language;
  return lang === 'en' || lang === 'pt-BR';
}

let cachedStore: ProfilesStore = {
  ...createDefaultProfilesStore(),
  language: readStoredLanguage(),
};
let cachedPath: string = DEFAULT_PATH_HINT;
let usingFallback = false;
let loadedOnce = false;

const listeners = new Set<(store: ProfilesStore) => void>();

export function parseRpcPayload<T>(raw: unknown): T | null {
  if (raw == null) return null;
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (!trimmed) return null;
    try {
      return JSON.parse(trimmed) as T;
    } catch {
      return null;
    }
  }
  if (typeof raw === 'object') {
    return raw as T;
  }
  return null;
}

function readLocalFallback(): ProfilesStore | null {
  const ls = getSafeLocalStorage();
  if (!ls) return null;
  try {
    const raw = ls.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return null;
    const parsedJson: unknown = JSON.parse(raw);
    const normalized = normalizeProfilesStore(parsedJson);
    if (!hasExplicitLanguageField(parsedJson)) {
      normalized.language = readStoredLanguage();
    }
    return normalized;
  } catch (err) {
    console.warn('[ProtonLaunchManager] Failed to read localStorage backup:', err);
    return null;
  }
}

function writeLocalFallback(store: ProfilesStore): void {
  const ls = getSafeLocalStorage();
  if (!ls) return;
  try {
    ls.setItem(LOCAL_STORAGE_KEY, JSON.stringify(store, null, 2));
  } catch (err) {
    console.warn('[ProtonLaunchManager] Failed to write localStorage backup:', err);
  }
}

function notifyListeners(): void {
  for (const listener of listeners) {
    try {
      listener(cachedStore);
    } catch (err) {
      console.warn('[ProtonLaunchManager] Error in profiles listener:', err);
    }
  }
}

export function getCachedStore(): ProfilesStore {
  return cachedStore;
}

export function getCurrentLanguage(): UiLanguage {
  return normalizeLanguage(cachedStore.language ?? readStoredLanguage());
}

export function getProfilesFilePath(): string {
  return cachedPath;
}

export function isUsingLocalFallback(): boolean {
  return usingFallback;
}

export function subscribeProfilesStore(listener: (store: ProfilesStore) => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export async function setUiLanguage(lang: UiLanguage): Promise<void> {
  const normalizedLang = normalizeLanguage(lang);
  writeStoredLanguage(normalizedLang);
  const baseStore = loadedOnce ? cachedStore : await loadProfilesStore();
  await saveProfilesStore({
    ...baseStore,
    language: normalizedLang,
  });
}

export async function loadProfilesStore(forceReload = false): Promise<ProfilesStore> {
  if (loadedOnce && !forceReload) {
    return cachedStore;
  }

  try {
    const rawResp = await loadProfilesRpc();
    const parsed = parseRpcPayload<LuaLoadResult>(rawResp);
    if (parsed?.path) {
      cachedPath = parsed.path;
    }

    if (parsed?.ok) {
      usingFallback = false;
      if (parsed.exists && typeof parsed.raw === 'string' && parsed.raw.trim().length > 0) {
        const rawJson: unknown = JSON.parse(parsed.raw);
        const normalized = normalizeProfilesStore(rawJson);
        if (hasExplicitLanguageField(rawJson)) {
          writeStoredLanguage(rawJson.language);
        } else {
          normalized.language = readStoredLanguage();
        }
        cachedStore = normalized;
      } else {
        const localBackup = readLocalFallback();
        cachedStore = localBackup ?? {
          ...createDefaultProfilesStore(),
          language: readStoredLanguage(),
        };
      }
      loadedOnce = true;
      notifyListeners();
      return cachedStore;
    }

    if (parsed?.error) {
      console.warn('[ProtonLaunchManager] Lua backend returned an error loading profiles:', parsed.error);
    }
  } catch (err) {
    console.warn('[ProtonLaunchManager] Lua backend unavailable when loading profiles, using localStorage fallback:', err);
  }

  usingFallback = true;
  cachedStore = readLocalFallback() ?? {
    ...createDefaultProfilesStore(),
    language: readStoredLanguage(),
  };
  loadedOnce = true;
  notifyListeners();
  return cachedStore;
}

export async function saveProfilesStore(nextStore: ProfilesStore): Promise<{ savedToDisk: boolean; path: string; warning?: string }> {
  const normalized = normalizeProfilesStore(nextStore);
  writeStoredLanguage(normalized.language ?? DEFAULT_LANGUAGE);
  cachedStore = normalized;
  loadedOnce = true;
  writeLocalFallback(normalized);
  notifyListeners();

  const serialized = JSON.stringify(normalized, null, 2);

  try {
    const rawResp = await saveProfilesRpc({ payload: serialized });
    const parsed = parseRpcPayload<LuaSaveResult>(rawResp);
    if (parsed?.path) {
      cachedPath = parsed.path;
    }

    if (parsed?.ok) {
      usingFallback = false;
      return { savedToDisk: true, path: cachedPath };
    }

    const reason = parsed?.error || 'Invalid response from Lua backend.';
    console.warn('[ProtonLaunchManager] Failed to persist profiles.json on Lua backend:', reason);
    usingFallback = true;
    return {
      savedToDisk: false,
      path: cachedPath,
      warning: `Saved only to browser local cache (${reason})`,
    };
  } catch (err) {
    const reason = err instanceof Error ? err.message : String(err);
    console.warn('[ProtonLaunchManager] RPC error saving profiles.json:', err);
    usingFallback = true;
    return {
      savedToDisk: false,
      path: cachedPath,
      warning: `Saved only to local cache (Lua backend unavailable: ${reason})`,
    };
  }
}

export async function refreshProfilesFilePath(): Promise<string> {
  try {
    const rawResp = await getStoragePathRpc();
    const parsed = parseRpcPayload<LuaPathResult>(rawResp);
    if (parsed?.ok && parsed.path) {
      cachedPath = parsed.path;
    }
  } catch {
    // Keep default/cached path if the backend is not ready yet.
  }
  return cachedPath;
}

export function clearLocalProfilesStorage(): void {
  const ls = getSafeLocalStorage();
  if (ls) {
    try {
      ls.removeItem(LOCAL_STORAGE_KEY);
      ls.removeItem(LANGUAGE_STORAGE_KEY);
    } catch {
      // Ignore storage access errors during cleanup.
    }
  }
  cachedStore = createDefaultProfilesStore();
  loadedOnce = false;
  notifyListeners();
}
