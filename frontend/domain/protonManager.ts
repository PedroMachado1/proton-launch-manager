import type { UiLanguage } from './types';

export type ProtonFamily = 'salkim' | 'ge';

export type GeArchSetting = 'auto' | 'x86_64' | 'aarch64';

export type SalkimVariantSetting = 'x86_64_v3' | 'x86_64' | 'x86_64_wow64';

export interface ProtonManagerSettings {
  autoUpdateGeLatest: boolean;
  autoUpdateSalkimLatest: boolean;
  geArch: GeArchSetting;
  salkimVariant: SalkimVariantSetting;
}

export interface ProtonRelease {
  tag: string;
  publishedAt: string;
  size: number;
  verified: boolean;
  prerelease: boolean;
}

export interface ProtonInstalledTool {
  name: string;
  toolName: string;
  family: ProtonFamily;
  tag: string | null;
  variant: string;
  role: 'versioned' | 'latest' | 'previous';
}

export interface ProtonFamilyState {
  family: ProtonFamily;
  variant: string;
  latestName: string;
  previousName: string;
  latest: ProtonRelease | null;
  latestInstalled: string | null;
  latestInstalledVariant: string | null;
  latestUpdateAvailable: boolean;
  previousInstalled: string | null;
  previousInstalledVariant: string | null;
  installed: ProtonInstalledTool[];
  releasesRevision: number;
  releasesLoading: boolean;
  releasesError: string | null;
}

export interface ProtonJob {
  kind: 'install' | 'remove';
  family: ProtonFamily;
  target: string;
  tag: string | null;
  stage: 'pending' | 'download' | 'verify' | 'extract' | 'install' | 'remove';
  downloaded: number;
  total: number;
}

export interface ProtonQueuedJob {
  kind: 'install' | 'remove';
  family: ProtonFamily;
  target: string;
  tag: string | null;
}

export interface ProtonJobResult {
  id: number;
  family: ProtonFamily;
  kind: 'install' | 'remove';
  target: string;
  ok: boolean;
  message: string;
}

export interface ProtonManagerState {
  ok: boolean;
  compatDir: string;
  detectedArch: string;
  settings: ProtonManagerSettings;
  families: {
    salkim: ProtonFamilyState;
    ge: ProtonFamilyState;
  };
  job: ProtonJob | null;
  queue: ProtonQueuedJob[];
  lastResult: ProtonJobResult | null;
  restartRequired: boolean;
  error?: string;
}

export interface ProtonReleasesResponse {
  ok: boolean;
  family: ProtonFamily;
  revision: number;
  loading: boolean;
  error: string | null;
  releases: ProtonRelease[];
}

export interface ProtonActionResponse {
  ok: boolean;
  error?: string;
  started?: boolean;
  cancelled?: boolean;
  settings?: ProtonManagerSettings;
}

export function asList<T>(value: T[] | null | undefined | Record<string, never>): T[] {
  return Array.isArray(value) ? value : [];
}

export function formatProtonBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 MB';
  if (bytes >= 1e9) return `${(bytes / 1e9).toFixed(1)} GB`;
  return `${Math.max(1, Math.round(bytes / 1e6))} MB`;
}

export function formatReleaseDate(iso: string, lang: UiLanguage = 'en'): string {
  if (!iso) return lang === 'pt-BR' ? 'Data desconhecida' : 'Unknown date';
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  return parsed.toLocaleDateString(lang === 'pt-BR' ? 'pt-BR' : 'en-US');
}

export function getProtonOperationStatus(
  state: ProtonManagerState | null | undefined,
  kind: 'install' | 'remove',
  target: string,
): 'running' | 'queued' | undefined {
  if (!state) return undefined;
  if (state.job?.kind === kind && state.job.target === target) return 'running';
  return asList(state.queue).some((item) => item.kind === kind && item.target === target)
    ? 'queued'
    : undefined;
}

export function sortInstalledTools(
  tools: ProtonInstalledTool[] | null | undefined,
): ProtonInstalledTool[] {
  return [...asList(tools)].sort((a, b) =>
    b.name.localeCompare(a.name, undefined, { numeric: true }),
  );
}

export function hasAnyProtonUpdate(state: ProtonManagerState | null | undefined): boolean {
  if (!state?.ok || !state.families) return false;
  return Boolean(
    state.families.salkim?.latestUpdateAvailable || state.families.ge?.latestUpdateAvailable,
  );
}

export function countManagedProtons(state: ProtonManagerState | null | undefined): {
  ge: number;
  salkim: number;
  total: number;
} {
  if (!state?.ok || !state.families) return { ge: 0, salkim: 0, total: 0 };
  const countFamily = (fam: ProtonFamilyState | undefined): number => {
    if (!fam) return 0;
    const latest = fam.latestInstalled !== null && fam.latestInstalled !== undefined ? 1 : 0;
    const prev = fam.previousInstalled !== null && fam.previousInstalled !== undefined ? 1 : 0;
    return latest + prev + asList(fam.installed).length;
  };
  const salkim = countFamily(state.families.salkim);
  const ge = countFamily(state.families.ge);
  return { ge, salkim, total: salkim + ge };
}

export type SteamRestartResult =
  | { ok: true; method: 'already_shutting_down' | 'StartRestart(false)' | 'StartRestart(true)' }
  | { ok: false; reason: 'unavailable' | 'blocked' | 'threw' | 'no_response'; error?: string; appId?: number };

export interface SteamRestartHost {
  SteamClient?: {
    User?: {
      StartRestart?: (force: boolean) => unknown;
      RegisterForShutdownStart?: (
        cb: (...args: any[]) => void,
      ) => { unregister?: () => void; Unregister?: () => void } | void;
      RegisterForShutdownFailed?: (
        cb: (state: number, appid: number, success: boolean) => void,
      ) => { unregister?: () => void; Unregister?: () => void } | void;
    };
  };
  SteamUIStore?: {
    BIsShuttingDown?: () => boolean;
    RunningApps?: unknown[];
    MainRunningApp?: unknown;
  };
}

export interface RequestSteamRestartOptions {
  gracefulWaitMs?: number;
  forceWaitMs?: number;
  pollIntervalMs?: number;
}

export async function requestSteamRestart(
  hosts: Array<SteamRestartHost | null | undefined>,
  opts: RequestSteamRestartOptions = {},
): Promise<SteamRestartResult> {
  const uniqueHosts = Array.from(
    new Set(hosts.filter((h): h is SteamRestartHost => Boolean(h && typeof h === 'object'))),
  );

  const isShuttingDown = (): boolean => {
    for (const host of uniqueHosts) {
      try {
        if (
          typeof host.SteamUIStore?.BIsShuttingDown === 'function' &&
          host.SteamUIStore.BIsShuttingDown() === true
        ) {
          return true;
        }
      } catch {
        // Ignore cross-window or disposed store errors.
      }
    }
    return false;
  };

  const hasRunningApps = (): boolean => {
    for (const host of uniqueHosts) {
      try {
        const running = host.SteamUIStore?.RunningApps;
        if (Array.isArray(running) && running.length > 0) return true;
        if (host.SteamUIStore?.MainRunningApp != null) return true;
      } catch {
        // Ignore cross-window or disposed store errors.
      }
    }
    return false;
  };

  if (isShuttingDown()) {
    return { ok: true, method: 'already_shutting_down' };
  }

  let targetUser: NonNullable<NonNullable<SteamRestartHost['SteamClient']>['User']> | undefined;
  for (const host of uniqueHosts) {
    const user = host.SteamClient?.User;
    if (user && typeof user === 'object' && typeof user.StartRestart === 'function') {
      targetUser = user;
      break;
    }
  }

  if (!targetUser) {
    return {
      ok: false,
      reason: 'unavailable',
      error: 'SteamClient.User.StartRestart is unavailable.',
    };
  }

  const user = targetUser;
  let shutdownStarted = false;
  let shutdownFailed = false;
  let failedAppId = 0;
  let wakeWaiter: (() => void) | null = null;
  let startHandle: { unregister?: () => void; Unregister?: () => void } | void;
  let failedHandle: { unregister?: () => void; Unregister?: () => void } | void;
  let startHookRegistered = false;

  const cleanup = () => {
    try {
      startHandle?.unregister?.();
      startHandle?.Unregister?.();
    } catch {
      // Ignore cleanup errors from Steam shutdown.
    }
    try {
      failedHandle?.unregister?.();
      failedHandle?.Unregister?.();
    } catch {
      // Ignore cleanup errors from Steam shutdown.
    }
    startHandle = undefined;
    failedHandle = undefined;
  };

  try {
    if (typeof user.RegisterForShutdownStart === 'function') {
      try {
        startHandle = user.RegisterForShutdownStart(() => {
          shutdownStarted = true;
          wakeWaiter?.();
        });
        startHookRegistered = true;
      } catch {
        startHookRegistered = false;
      }
    }

    if (typeof user.RegisterForShutdownFailed === 'function') {
      try {
        failedHandle = user.RegisterForShutdownFailed((_state, appid, success) => {
          if (success !== true) {
            shutdownFailed = true;
            failedAppId = typeof appid === 'number' ? appid : 0;
            wakeWaiter?.();
          }
        });
      } catch {
        failedHandle = undefined;
      }
    }

    const canObserveShutdown =
      startHookRegistered ||
      uniqueHosts.some((host) => typeof host.SteamUIStore?.BIsShuttingDown === 'function');

    const invoke = async (force: boolean): Promise<{ ok: true } | { ok: false; error: string }> => {
      try {
        const ret = user.StartRestart!(force);
        if (ret && typeof (ret as PromiseLike<unknown>).then === 'function') {
          await ret;
        }
        return { ok: true };
      } catch (err) {
        return {
          ok: false,
          error: err instanceof Error ? err.message : String(err),
        };
      }
    };

    const waitForOutcome = (timeoutMs: number): Promise<'started' | 'failed' | 'timeout'> => {
      if (shutdownStarted || isShuttingDown()) return Promise.resolve('started');
      if (shutdownFailed) return Promise.resolve('failed');

      const pollIntervalMs = opts.pollIntervalMs ?? 100;
      return new Promise((resolve) => {
        let settled = false;
        const finish = (outcome: 'started' | 'failed' | 'timeout') => {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          clearInterval(poller);
          if (wakeWaiter === check) wakeWaiter = null;
          resolve(outcome);
        };
        const check = () => {
          if (shutdownStarted || isShuttingDown()) finish('started');
          else if (shutdownFailed) finish('failed');
        };
        wakeWaiter = check;
        const poller = setInterval(check, pollIntervalMs);
        const timer = setTimeout(() => finish('timeout'), timeoutMs);
      });
    };

    const first = await invoke(false);
    if (!first.ok) {
      return { ok: false, reason: 'threw', error: first.error };
    }

    if (!canObserveShutdown) {
      return { ok: true, method: 'StartRestart(false)' };
    }

    const firstOutcome = await waitForOutcome(opts.gracefulWaitMs ?? 1200);
    if (firstOutcome === 'started') {
      return { ok: true, method: 'StartRestart(false)' };
    }
    if (firstOutcome === 'failed') {
      return { ok: false, reason: 'blocked', appId: failedAppId || undefined };
    }

    if (hasRunningApps()) {
      return { ok: false, reason: 'blocked' };
    }

    const second = await invoke(true);
    if (!second.ok) {
      return { ok: false, reason: 'threw', error: second.error };
    }

    const secondOutcome = await waitForOutcome(opts.forceWaitMs ?? 1500);
    if (secondOutcome === 'started') {
      return { ok: true, method: 'StartRestart(true)' };
    }
    if (secondOutcome === 'failed') {
      return { ok: false, reason: 'blocked', appId: failedAppId || undefined };
    }

    return { ok: false, reason: 'no_response' };
  } finally {
    cleanup();
  }
}
