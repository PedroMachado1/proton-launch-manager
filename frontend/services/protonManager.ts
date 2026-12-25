import { callable, toaster } from '@steambrew/client';
import { getUiStrings } from '../domain/i18n';
import {
  asList,
  requestSteamRestart,
  type ProtonActionResponse,
  type ProtonFamily,
  type ProtonManagerSettings,
  type ProtonManagerState,
  type ProtonRelease,
  type ProtonReleasesResponse,
  type SteamRestartHost,
  type SteamRestartResult,
} from '../domain/protonManager';
import { getCurrentLanguage, parseRpcPayload } from './profileStorage';

const getProtonManagerStateRpc = callable<[], string>('get_proton_manager_state');
const getProtonReleasesRpc = callable<[{ payload: string }], string>('get_proton_releases');
const refreshProtonReleasesRpc = callable<[{ payload: string }], string>('refresh_proton_releases');
const updateProtonSettingsRpc = callable<[{ payload: string }], string>('update_proton_settings');
const installProtonReleaseRpc = callable<[{ payload: string }], string>('install_proton_release');
const installProtonLatestRpc = callable<[{ payload: string }], string>('install_proton_latest');
const removeProtonToolRpc = callable<[{ payload: string }], string>('remove_proton_tool');
const cancelProtonJobRpc = callable<[{ payload: string }], string>('cancel_proton_job');

const FAST_POLL_MS = 500;
const ACTIVE_POLL_MS = 2000;
const BACKGROUND_POLL_MS = 15000;

let cachedState: ProtonManagerState | null = null;
let cachedError: string | null = null;
let lastSeenResultId: number | null = null;
let activeConsumers = 0;
let watcherStarted = false;
let pollTimer: ReturnType<typeof setTimeout> | null = null;
let pollInFlight = false;
let pollQueued = false;

const listeners = new Set<
  (state: ProtonManagerState | null, error: string | null) => void
>();

function notifyListeners(): void {
  for (const listener of listeners) {
    try {
      listener(cachedState, cachedError);
    } catch (err) {
      console.warn('[ProtonLaunchManager] Proton manager listener error:', err);
    }
  }
}

function maybeNotifyJobResult(next: ProtonManagerState): void {
  const result = next.lastResult;
  if (!result || typeof result.id !== 'number') {
    if (lastSeenResultId === null) {
      lastSeenResultId = 0;
    }
    return;
  }

  if (lastSeenResultId === null) {
    lastSeenResultId = result.id;
    return;
  }

  if (result.id !== lastSeenResultId) {
    lastSeenResultId = result.id;
    try {
      const strings = getUiStrings(getCurrentLanguage()).protonManager;
      toaster?.toast?.({
        title: result.ok ? strings.toastTitleOk : strings.toastTitleFail,
        body: result.message,
      });
    } catch (err) {
      console.warn('[ProtonLaunchManager] Failed to show toast:', err);
    }
  }
}

function normalizeState(raw: ProtonManagerState): ProtonManagerState {
  const fixFamily = (fam: ProtonManagerState['families']['salkim']) => ({
    ...fam,
    latestInstalled: fam.latestInstalled ?? null,
    latestInstalledVariant: fam.latestInstalledVariant ?? null,
    previousInstalled: fam.previousInstalled ?? null,
    previousInstalledVariant: fam.previousInstalledVariant ?? null,
    installed: asList(fam.installed),
    releasesError: fam.releasesError ?? null,
    latest: fam.latest ?? null,
  });

  return {
    ...raw,
    families: {
      salkim: fixFamily(raw.families.salkim),
      ge: fixFamily(raw.families.ge),
    },
    job: raw.job ?? null,
    queue: asList(raw.queue),
    lastResult: raw.lastResult ?? null,
    restartRequired: Boolean(raw.restartRequired),
  };
}

function nextPollDelay(state: ProtonManagerState | null): number {
  const busy = Boolean(
    state?.job ||
      state?.families?.salkim?.releasesLoading ||
      state?.families?.ge?.releasesLoading,
  );
  if (busy) return FAST_POLL_MS;
  if (activeConsumers > 0) return ACTIVE_POLL_MS;
  return BACKGROUND_POLL_MS;
}

function scheduleNextPoll(delayMs: number): void {
  if (!watcherStarted) return;
  if (pollTimer !== null) {
    clearTimeout(pollTimer);
  }
  pollTimer = setTimeout(() => {
    pollTimer = null;
    void fetchProtonManagerState();
  }, delayMs);
}

export async function fetchProtonManagerState(): Promise<ProtonManagerState | null> {
  if (pollInFlight) {
    pollQueued = true;
    return cachedState;
  }
  pollInFlight = true;
  try {
    const raw = await getProtonManagerStateRpc();
    const parsed = parseRpcPayload<ProtonManagerState>(raw);
    if (!parsed || !parsed.ok || !parsed.families) {
      cachedError = parsed?.error || 'Invalid response from Lua backend.';
      notifyListeners();
      return cachedState;
    }
    const normalized = normalizeState(parsed);
    cachedState = normalized;
    cachedError = null;
    maybeNotifyJobResult(normalized);
    notifyListeners();
    return normalized;
  } catch (err) {
    cachedError = err instanceof Error ? err.message : String(err);
    notifyListeners();
    return cachedState;
  } finally {
    pollInFlight = false;
    if (pollQueued) {
      pollQueued = false;
      setTimeout(() => {
        void fetchProtonManagerState();
      }, 50);
    } else if (watcherStarted) {
      scheduleNextPoll(nextPollDelay(cachedState));
    }
  }
}

export function getCachedProtonManagerState(): ProtonManagerState | null {
  return cachedState;
}

export function getCachedProtonManagerError(): string | null {
  return cachedError;
}

export function subscribeProtonManagerState(
  listener: (state: ProtonManagerState | null, error: string | null) => void,
): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function refreshProtonStateNow(): void {
  if (pollInFlight) {
    pollQueued = true;
    return;
  }
  if (watcherStarted) {
    scheduleNextPoll(50);
  } else {
    void fetchProtonManagerState();
  }
}

export function acquireProtonManagerActivePoll(): () => void {
  activeConsumers += 1;
  refreshProtonStateNow();
  return () => {
    activeConsumers = Math.max(0, activeConsumers - 1);
  };
}

export function startProtonManagerWatcher(): { stop: () => void } {
  if (watcherStarted) {
    return {
      stop() {
        watcherStarted = false;
        pollQueued = false;
        lastSeenResultId = null;
        if (pollTimer !== null) {
          clearTimeout(pollTimer);
          pollTimer = null;
        }
      },
    };
  }

  watcherStarted = true;
  scheduleNextPoll(400);

  return {
    stop() {
      watcherStarted = false;
      pollQueued = false;
      lastSeenResultId = null;
      if (pollTimer !== null) {
        clearTimeout(pollTimer);
        pollTimer = null;
      }
    },
  };
}

export async function fetchProtonReleases(family: ProtonFamily): Promise<{
  ok: boolean;
  releases: ProtonRelease[];
  error: string | null;
}> {
  try {
    const raw = await getProtonReleasesRpc({ payload: JSON.stringify({ family }) });
    const parsed = parseRpcPayload<ProtonReleasesResponse>(raw);
    if (!parsed || !parsed.ok) {
      return { ok: false, releases: [], error: parsed?.error ?? 'Failed to load releases.' };
    }
    return {
      ok: true,
      releases: asList(parsed.releases),
      error: parsed.error ?? null,
    };
  } catch (err) {
    return {
      ok: false,
      releases: [],
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

async function callAction(
  fn: () => Promise<string>,
): Promise<ProtonActionResponse> {
  try {
    const raw = await fn();
    const parsed = parseRpcPayload<ProtonActionResponse>(raw);
    refreshProtonStateNow();
    if (!parsed) {
      return { ok: false, error: 'Invalid response from Lua backend.' };
    }
    return parsed;
  } catch (err) {
    refreshProtonStateNow();
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}

export function triggerProtonReleasesRefresh(
  family: ProtonFamily | 'all' = 'all',
  force = false,
): Promise<ProtonActionResponse> {
  return callAction(() =>
    refreshProtonReleasesRpc({ payload: JSON.stringify({ family, force }) }),
  );
}

export function updateProtonManagerSettings(
  patch: Partial<ProtonManagerSettings>,
): Promise<ProtonActionResponse> {
  return callAction(() =>
    updateProtonSettingsRpc({ payload: JSON.stringify(patch) }),
  );
}

export function installProtonRelease(
  family: ProtonFamily,
  tag: string,
): Promise<ProtonActionResponse> {
  return callAction(() =>
    installProtonReleaseRpc({ payload: JSON.stringify({ family, tag }) }),
  );
}

export function installProtonLatest(family: ProtonFamily): Promise<ProtonActionResponse> {
  return callAction(() =>
    installProtonLatestRpc({ payload: JSON.stringify({ family }) }),
  );
}

export function removeProtonTool(name: string): Promise<ProtonActionResponse> {
  return callAction(() =>
    removeProtonToolRpc({ payload: JSON.stringify({ name }) }),
  );
}

export function cancelProtonJob(
  target: string,
  opts?: { kind?: 'install' | 'remove'; queued?: boolean },
): Promise<ProtonActionResponse> {
  return callAction(() =>
    cancelProtonJobRpc({
      payload: JSON.stringify({
        target,
        ...(opts?.kind ? { kind: opts.kind } : {}),
        ...(typeof opts?.queued === 'boolean' ? { queued: opts.queued } : {}),
      }),
    }),
  );
}

export async function restartSteamClient(opts?: {
  targetWindow?: Window;
  parentWindow?: Window;
}): Promise<SteamRestartResult> {
  const popupDesktopWin = (
    Reflect.get(globalThis, 'g_PopupManager') as
      | { GetExistingPopup?: (name: string) => { window?: Window } | undefined }
      | undefined
  )?.GetExistingPopup?.('SP Desktop_uid0')?.window;

  const hosts: Array<SteamRestartHost | null | undefined> = [
    globalThis as unknown as SteamRestartHost,
    typeof window !== 'undefined' ? (window as unknown as SteamRestartHost) : undefined,
    opts?.parentWindow as unknown as SteamRestartHost | undefined,
    opts?.targetWindow as unknown as SteamRestartHost | undefined,
    (opts?.targetWindow as unknown as { opener?: SteamRestartHost } | undefined)?.opener,
    popupDesktopWin as unknown as SteamRestartHost | undefined,
  ];

  const res = await requestSteamRestart(hosts);
  if (!res.ok) {
    console.warn('[ProtonLaunchManager] Steam restart failed:', res);
  }
  return res;
}
