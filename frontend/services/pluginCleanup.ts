import { callable } from '@steambrew/client';
import { resolveFaugusContextForApp, updateFaugusGame } from './faugusManager';
import {
  clearLocalProfilesStorage,
  loadProfilesStore,
  parseRpcPayload,
} from './profileStorage';
import { refreshProtonStateNow } from './protonManager';
import { setSteamLaunchOptions } from './steamApps';

interface LuaPurgeResult {
  ok?: boolean;
  removedAnrApps?: number;
  removedCache?: boolean;
  removedProfilesFile?: boolean;
  errors?: string[];
  error?: string;
}

export interface PluginPurgeResult {
  ok: boolean;
  clearedSteamGames: number;
  clearedFaugusGames: number;
  removedAnrApps: number;
  removedCache: boolean;
  removedProfilesFile: boolean;
  failedGames: string[];
  backendError?: string;
}

const purgeAllDataRpc = callable<[], string>('purge_all_data');

export async function purgeAllPluginData(): Promise<PluginPurgeResult> {
  const store = await loadProfilesStore(true);
  let clearedSteamGames = 0;
  let clearedFaugusGames = 0;
  const failedGames: string[] = [];

  for (const [idStr, profile] of Object.entries(store.apps)) {
    const numericId = Number(idStr);
    if (!Number.isSafeInteger(numericId) || numericId <= 0) continue;

    const preservedArgs = (profile.extraArgs ?? '').trim();

    try {
      const faugusCtx = await resolveFaugusContextForApp(numericId, profile);
      if (faugusCtx) {
        const res = await updateFaugusGame({
          gameId: faugusCtx.gameId,
          isFlatpak: faugusCtx.isFlatpak,
          launchArguments: '',
          gameArguments: preservedArgs,
        });
        if (!res.ok) {
          failedGames.push(idStr);
          continue;
        }
        if (faugusCtx.hadSteamWrapper && faugusCtx.cleanSteamLaunchOptions) {
          try {
            await setSteamLaunchOptions(numericId, faugusCtx.cleanSteamLaunchOptions);
          } catch {
            // Keep Faugus cleanup counted even if legacy Steam cleanup fails.
          }
        }
        clearedFaugusGames++;
        continue;
      }

      await setSteamLaunchOptions(numericId, preservedArgs);
      clearedSteamGames++;
    } catch {
      failedGames.push(idStr);
    }
  }

  let removedAnrApps = 0;
  let removedCache = false;
  let removedProfilesFile = false;
  let backendOk = true;
  let backendError: string | undefined;

  try {
    const raw = await purgeAllDataRpc();
    const parsed = parseRpcPayload<LuaPurgeResult>(raw);
    if (!parsed) {
      backendOk = false;
      backendError = 'Invalid response from Lua backend.';
    } else {
      removedAnrApps = Number(parsed.removedAnrApps ?? 0);
      removedCache = Boolean(parsed.removedCache);
      removedProfilesFile = Boolean(parsed.removedProfilesFile);
      backendOk = Boolean(parsed.ok);
      if (!backendOk) {
        const parts: string[] = [];
        if (Array.isArray(parsed.errors) && parsed.errors.length > 0) {
          parts.push(...parsed.errors.filter((e) => typeof e === 'string' && e.length > 0));
        }
        if (parsed.error) parts.push(parsed.error);
        backendError = parts.join('; ') || 'Unknown backend cleanup error.';
      }
    }
  } catch (err) {
    backendOk = false;
    backendError = err instanceof Error ? err.message : String(err);
  }

  clearLocalProfilesStorage();
  refreshProtonStateNow();

  return {
    ok: backendOk && failedGames.length === 0,
    clearedSteamGames,
    clearedFaugusGames,
    removedAnrApps,
    removedCache,
    removedProfilesFile,
    failedGames,
    backendError,
  };
}
