import { callable } from '@steambrew/client';
import { parseRpcPayload } from './profileStorage';

export interface AnrStatus {
  ok: boolean;
  cacheDir?: string;
  hasCache?: boolean;
  cachedTag?: string;
  cachedSha256?: string;
  installedCount?: number;
  installedForApp?: boolean;
  installedTag?: string;
  installedPath?: string;
  configPath?: string;
  prunedCache?: boolean;
  error?: string;
}

export interface AnrReconcileResult {
  ok: boolean;
  skipped?: boolean;
  removedAppIds?: string[];
  prunedCache?: boolean;
  remainingCount?: number;
  error?: string;
}

export interface SteamLibrarySnapshot {
  libraryPaths: string[];
  installedAppIds: string[];
  appToLibrary: Map<string, string>;
}

const getAnrStatusRpc = callable<[{ payload: string }], string>('get_anr_status');
const installAnrRpc = callable<[{ payload: string }], string>('install_anr');
const removeAnrRpc = callable<[{ payload: string }], string>('remove_anr');
const reconcileAnrRpc = callable<[{ payload: string }], string>('reconcile_anr');
const cleanAnrCacheRpc = callable<[], string>('clean_anr_cache');

export async function getSteamLibrarySnapshot(): Promise<SteamLibrarySnapshot> {
  const empty: SteamLibrarySnapshot = {
    libraryPaths: [],
    installedAppIds: [],
    appToLibrary: new Map<string, string>(),
  };

  try {
    const getFolders = (window as any).SteamClient?.InstallFolder?.GetInstallFolders;
    if (typeof getFolders !== 'function') {
      return empty;
    }
    const folders = await getFolders();
    if (!Array.isArray(folders)) {
      return empty;
    }

    const libraryPaths: string[] = [];
    const installedSet = new Set<string>();
    const appToLibrary = new Map<string, string>();

    for (const folder of folders) {
      if (!folder || folder.bIsMounted === false) continue;
      const folderPath = typeof folder.strFolderPath === 'string' ? folder.strFolderPath.trim() : '';
      if (!folderPath) continue;
      libraryPaths.push(folderPath);

      const apps = Array.isArray(folder.vecApps) ? folder.vecApps : [];
      for (const app of apps) {
        const id = app?.nAppID;
        if (typeof id === 'number' && Number.isSafeInteger(id) && id > 0) {
          const idStr = String(id);
          installedSet.add(idStr);
          appToLibrary.set(idStr, folderPath);
        }
      }
    }

    return {
      libraryPaths,
      installedAppIds: Array.from(installedSet),
      appToLibrary,
    };
  } catch (err) {
    console.warn('[ProtonLaunchManager] Failed to inspect Steam install folders:', err);
    return empty;
  }
}

export async function getAnrStatus(appId?: number): Promise<AnrStatus> {
  try {
    const raw = await getAnrStatusRpc({ payload: JSON.stringify(appId ? { appId } : {}) });
    const parsed = parseRpcPayload<AnrStatus>(raw);
    if (!parsed) {
      return { ok: false, error: 'Invalid response from Lua backend.' };
    }
    return parsed;
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}

export async function installAnrForApp(
  appId: number,
  options?: {
    forceUpdate?: boolean;
    snapshot?: SteamLibrarySnapshot;
    faugusGameId?: string;
    faugusFlatpak?: boolean;
  },
): Promise<AnrStatus> {
  try {
    const snapshot = options?.snapshot ?? (await getSteamLibrarySnapshot());
    const libraryPath = snapshot.appToLibrary.get(String(appId));
    const raw = await installAnrRpc({
      payload: JSON.stringify({
        appId,
        libraryPath,
        libraryPaths: snapshot.libraryPaths,
        forceUpdate: Boolean(options?.forceUpdate),
        faugusGameId: options?.faugusGameId,
        faugusFlatpak: Boolean(options?.faugusFlatpak),
      }),
    });
    const parsed = parseRpcPayload<AnrStatus>(raw);
    if (!parsed) {
      return { ok: false, error: 'Invalid response from Lua backend.' };
    }
    return parsed;
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}

export async function removeAnrForApp(
  appId: number,
  options?:
    | SteamLibrarySnapshot
    | {
        snapshot?: SteamLibrarySnapshot;
        faugusGameId?: string;
        faugusFlatpak?: boolean;
      },
): Promise<AnrStatus> {
  try {
    const isSnapshot =
      options !== undefined && 'libraryPaths' in options && 'appToLibrary' in options;
    const snap = isSnapshot
      ? options
      : (options?.snapshot ?? (await getSteamLibrarySnapshot()));
    const faugusGameId = isSnapshot ? undefined : options?.faugusGameId;
    const faugusFlatpak = isSnapshot ? false : Boolean(options?.faugusFlatpak);
    const libraryPath = snap.appToLibrary.get(String(appId));
    const raw = await removeAnrRpc({
      payload: JSON.stringify({
        appId,
        libraryPath,
        libraryPaths: snap.libraryPaths,
        faugusGameId,
        faugusFlatpak,
      }),
    });
    const parsed = parseRpcPayload<AnrStatus>(raw);
    if (!parsed) {
      return { ok: false, error: 'Invalid response from Lua backend.' };
    }
    return parsed;
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}

export async function reconcileAnrWithSteam(): Promise<AnrReconcileResult> {
  try {
    const snapshot = await getSteamLibrarySnapshot();
    if (snapshot.libraryPaths.length === 0) {
      return { ok: true, skipped: true, removedAppIds: [], prunedCache: false };
    }
    const raw = await reconcileAnrRpc({
      payload: JSON.stringify({
        libraryPaths: snapshot.libraryPaths,
        installedAppIds: snapshot.installedAppIds,
        keepCacheIfEmpty: false,
      }),
    });
    const parsed = parseRpcPayload<AnrReconcileResult>(raw);
    if (!parsed) {
      return { ok: false, error: 'Invalid response from Lua backend.' };
    }
    return parsed;
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}

export async function cleanAnrCache(): Promise<{ ok: boolean; prunedCache?: boolean; error?: string }> {
  try {
    const raw = await cleanAnrCacheRpc();
    const parsed = parseRpcPayload<{ ok: boolean; prunedCache?: boolean; error?: string }>(raw);
    if (!parsed) {
      return { ok: false, error: 'Invalid response from Lua backend.' };
    }
    return parsed;
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}

export function startAnrLifecycleWatcher(): { stop: () => void } {
  let stopped = false;
  let timer: ReturnType<typeof setTimeout> | null = null;
  let handle: { unregister?: () => void } | undefined;

  const scheduleReconcile = (delayMs = 1500) => {
    if (stopped) return;
    if (timer !== null) {
      clearTimeout(timer);
    }
    timer = setTimeout(() => {
      timer = null;
      if (stopped) return;
      void reconcileAnrWithSteam().then((res) => {
        if (!res.ok && res.error) {
          console.warn('[ProtonLaunchManager] ANR reconcile failed:', res.error);
        } else if ((res.removedAppIds?.length ?? 0) > 0 || res.prunedCache) {
          console.info('[ProtonLaunchManager] ANR cleaned after Steam library change:', res);
        }
      });
    }, delayMs);
  };

  // Run once shortly after plugin startup to clean up anything uninstalled while Steam was closed.
  scheduleReconcile(2500);

  try {
    const registerFn = (window as any).SteamClient?.InstallFolder?.RegisterForInstallFolderChanges;
    if (typeof registerFn === 'function') {
      handle = registerFn(() => {
        scheduleReconcile(1200);
      });
    }
  } catch (err) {
    console.warn('[ProtonLaunchManager] Could not subscribe to InstallFolder changes:', err);
  }

  return {
    stop() {
      stopped = true;
      if (timer !== null) {
        clearTimeout(timer);
        timer = null;
      }
      try {
        handle?.unregister?.();
      } catch {
        // Ignore error unregistering listener already discarded by Steam.
      }
    },
  };
}
