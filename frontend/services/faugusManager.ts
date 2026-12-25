import { callable } from '@steambrew/client';
import { detectFaugusShortcut, type FaugusGameRecord } from '../domain/faugus';
import type { AppProfile } from '../domain/types';
import { parseRpcPayload } from './profileStorage';
import { getShortcutMetadata, isShortcutApp } from './steamApps';

export interface FaugusGameResponse {
  ok: boolean;
  found?: boolean;
  game?: FaugusGameRecord;
  error?: string;
}

export interface FaugusUpdateResponse {
  ok: boolean;
  gamesJsonPath?: string;
  isFlatpak?: boolean;
  resolvedPrefix?: string;
  error?: string;
}

export interface ResolvedFaugusContext {
  gameId: string;
  isFlatpak: boolean;
  cleanSteamLaunchOptions: string;
  hadSteamWrapper: boolean;
  legacySteamPrefix: string;
  game: FaugusGameRecord;
}

const getFaugusGameRpc = callable<[{ payload: string }], string>('get_faugus_game');
const updateFaugusGameRpc = callable<[{ payload: string }], string>('update_faugus_game');

export async function getFaugusGame(
  gameId: string,
  isFlatpak?: boolean,
): Promise<FaugusGameResponse> {
  try {
    const raw = await getFaugusGameRpc({
      payload: JSON.stringify({ gameId, isFlatpak: Boolean(isFlatpak) }),
    });
    const parsed = parseRpcPayload<FaugusGameResponse>(raw);
    if (!parsed) {
      return { ok: false, error: 'Invalid response from Lua backend.' };
    }
    return parsed;
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}

export async function updateFaugusGame(params: {
  gameId: string;
  isFlatpak?: boolean;
  launchArguments: string;
  gameArguments: string;
  clearFaugusToggles?: boolean;
}): Promise<FaugusUpdateResponse> {
  try {
    const raw = await updateFaugusGameRpc({
      payload: JSON.stringify({
        gameId: params.gameId,
        isFlatpak: Boolean(params.isFlatpak),
        launchArguments: params.launchArguments,
        gameArguments: params.gameArguments,
        clearFaugusToggles: params.clearFaugusToggles ?? true,
      }),
    });
    const parsed = parseRpcPayload<FaugusUpdateResponse>(raw);
    if (!parsed) {
      return { ok: false, error: 'Invalid response from Lua backend.' };
    }
    return parsed;
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}

export async function resolveFaugusContextForApp(
  appId: number,
  savedProfile?: AppProfile,
): Promise<ResolvedFaugusContext | null> {
  if (!isShortcutApp(appId) && !savedProfile?.faugusGameId) {
    return null;
  }

  const meta = await getShortcutMetadata(appId);
  const detection = detectFaugusShortcut(meta.exe, meta.launchOptions);
  const gameId = detection?.gameId ?? savedProfile?.faugusGameId;
  if (!gameId) {
    return null;
  }
  const isFlatpak = detection?.isFlatpak ?? savedProfile?.faugusFlatpak ?? false;

  const res = await getFaugusGame(gameId, isFlatpak);
  if (!res.ok || !res.found || !res.game) {
    return null;
  }

  return {
    gameId,
    isFlatpak: res.game.isFlatpak ?? isFlatpak,
    cleanSteamLaunchOptions: detection?.cleanSteamLaunchOptions ?? '',
    hadSteamWrapper: detection?.hadSteamWrapper ?? false,
    legacySteamPrefix: detection?.legacySteamPrefix ?? '',
    game: res.game,
  };
}
