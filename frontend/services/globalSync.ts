import { buildFaugusLaunchFields, isFaugusNonProtonRunner } from '../domain/faugus';
import { getGlobalBoundAppIds, resolveEffectiveCommandForApp } from '../domain/profiles';
import type { ProfilesStore } from '../domain/types';
import {
  getAnrStatus,
  getSteamLibrarySnapshot,
  installAnrForApp,
  removeAnrForApp,
} from './anrManager';
import { resolveFaugusContextForApp, updateFaugusGame } from './faugusManager';
import { isShortcutApp, setSteamLaunchOptions } from './steamApps';

export interface GlobalSyncResult {
  total: number;
  appliedCount: number;
  failedIds: string[];
  anrFailedCount: number;
}

export async function syncGlobalBoundApps(store: ProfilesStore): Promise<GlobalSyncResult> {
  const boundIds = getGlobalBoundAppIds(store);
  if (boundIds.length === 0) {
    return {
      total: 0,
      appliedCount: 0,
      failedIds: [],
      anrFailedCount: 0,
    };
  }

  const snapshot = await getSteamLibrarySnapshot();
  let appliedCount = 0;
  let anrFailedCount = 0;
  const failedIds: string[] = [];

  for (const idStr of boundIds) {
    const numericId = Number(idStr);
    if (!Number.isSafeInteger(numericId) || numericId <= 0) continue;

    const appProfile = store.apps[idStr];
    const faugusCtx = await resolveFaugusContextForApp(numericId, appProfile);

    if (faugusCtx) {
      const { launchArguments, gameArguments } = buildFaugusLaunchFields(
        store.global,
        {
          extraArgs: appProfile?.extraArgs,
          customPrefixArgs: appProfile?.customPrefixArgs,
          customGamescopeArgs: appProfile?.customGamescopeArgs,
        },
        false,
      );
      const upd = await updateFaugusGame({
        gameId: faugusCtx.gameId,
        isFlatpak: faugusCtx.isFlatpak,
        launchArguments,
        gameArguments,
      });
      if (!upd.ok) {
        failedIds.push(idStr);
        continue;
      }

      if (faugusCtx.hadSteamWrapper && faugusCtx.cleanSteamLaunchOptions) {
        try {
          await setSteamLaunchOptions(numericId, faugusCtx.cleanSteamLaunchOptions);
        } catch (err) {
          console.warn(
            `[ProtonLaunchManager] Failed to clean legacy Steam wrapper for Faugus AppID ${idStr}:`,
            err,
          );
        }
      }

      appliedCount++;

      if (store.global.protonUseAnrFg) {
        if (!isFaugusNonProtonRunner(faugusCtx.game.runner)) {
          const res = await installAnrForApp(numericId, {
            snapshot,
            faugusGameId: faugusCtx.gameId,
            faugusFlatpak: faugusCtx.isFlatpak,
          });
          if (!res.ok) anrFailedCount++;
        }
      } else {
        const status = await getAnrStatus(numericId);
        if (status.ok && status.installedForApp) {
          const res = await removeAnrForApp(numericId, {
            snapshot,
            faugusGameId: faugusCtx.gameId,
            faugusFlatpak: faugusCtx.isFlatpak,
          });
          if (!res.ok) anrFailedCount++;
        }
      }
      continue;
    }

    try {
      await setSteamLaunchOptions(numericId, resolveEffectiveCommandForApp(store, idStr));
      appliedCount++;
    } catch {
      failedIds.push(idStr);
      continue;
    }

    if (store.global.protonUseAnrFg) {
      const isInstalledOrShortcut =
        snapshot.appToLibrary.has(idStr) ||
        isShortcutApp(numericId) ||
        snapshot.libraryPaths.length === 0;
      if (isInstalledOrShortcut) {
        const res = await installAnrForApp(numericId, { snapshot });
        if (!res.ok) anrFailedCount++;
      }
    } else {
      const status = await getAnrStatus(numericId);
      if (status.ok && status.installedForApp) {
        const res = await removeAnrForApp(numericId, { snapshot });
        if (!res.ok) anrFailedCount++;
      }
    }
  }

  return {
    total: boundIds.length,
    appliedCount,
    failedIds,
    anrFailedCount,
  };
}
