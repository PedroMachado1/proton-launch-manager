import { callable } from '@steambrew/client';
import { normalizeProfilesStore } from '../domain/profiles';
import { createDefaultProfilesStore, type ProfilesStore } from '../domain/types';

const LOCAL_STORAGE_KEY = 'plm.profiles.v1';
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

let cachedStore: ProfilesStore = createDefaultProfilesStore();
let cachedPath: string = DEFAULT_PATH_HINT;
let usingFallback = false;
let loadedOnce = false;

const listeners = new Set<(store: ProfilesStore) => void>();

function parseRpcPayload<T>(raw: unknown): T | null {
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
  try {
    const raw = window.localStorage?.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return null;
    return normalizeProfilesStore(JSON.parse(raw));
  } catch (err) {
    console.warn('[ProtonLaunchManager] Falha ao ler backup localStorage:', err);
    return null;
  }
}

function writeLocalFallback(store: ProfilesStore): void {
  try {
    window.localStorage?.setItem(LOCAL_STORAGE_KEY, JSON.stringify(store, null, 2));
  } catch (err) {
    console.warn('[ProtonLaunchManager] Falha ao gravar backup localStorage:', err);
  }
}

function notifyListeners(): void {
  for (const listener of listeners) {
    try {
      listener(cachedStore);
    } catch (err) {
      console.warn('[ProtonLaunchManager] Erro em listener de profiles:', err);
    }
  }
}

export function getCachedStore(): ProfilesStore {
  return cachedStore;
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
        cachedStore = normalizeProfilesStore(JSON.parse(parsed.raw));
      } else {
        const localBackup = readLocalFallback();
        cachedStore = localBackup ?? createDefaultProfilesStore();
      }
      loadedOnce = true;
      notifyListeners();
      return cachedStore;
    }

    if (parsed?.error) {
      console.warn('[ProtonLaunchManager] Backend Lua retornou erro ao carregar perfis:', parsed.error);
    }
  } catch (err) {
    console.warn('[ProtonLaunchManager] Backend Lua indisponível ao carregar perfis, usando fallback localStorage:', err);
  }

  usingFallback = true;
  cachedStore = readLocalFallback() ?? createDefaultProfilesStore();
  loadedOnce = true;
  notifyListeners();
  return cachedStore;
}

export async function saveProfilesStore(nextStore: ProfilesStore): Promise<{ savedToDisk: boolean; path: string; warning?: string }> {
  const normalized = normalizeProfilesStore(nextStore);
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

    const reason = parsed?.error || 'Resposta inválida do backend Lua.';
    console.warn('[ProtonLaunchManager] Falha ao persistir profiles.json no backend Lua:', reason);
    usingFallback = true;
    return {
      savedToDisk: false,
      path: cachedPath,
      warning: `Salvo apenas em cache local do navegador (${reason})`,
    };
  } catch (err) {
    const reason = err instanceof Error ? err.message : String(err);
    console.warn('[ProtonLaunchManager] Erro RPC ao salvar profiles.json:', err);
    usingFallback = true;
    return {
      savedToDisk: false,
      path: cachedPath,
      warning: `Salvo apenas em cache local (backend Lua indisponível: ${reason})`,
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
    // Mantem path padrao/cacheado se o backend ainda nao estiver pronto.
  }
  return cachedPath;
}
