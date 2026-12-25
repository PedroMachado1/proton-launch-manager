import type { AppDetails } from '@steambrew/client';

function getAppOverview(appId: number): any {
  try {
    return (window as any).appStore?.GetAppOverviewByAppID?.(appId) ?? null;
  } catch {
    return null;
  }
}

export function isShortcutApp(appId: number): boolean {
  const overview = getAppOverview(appId);
  if (overview) {
    if (typeof overview.BIsShortcut === 'function') {
      return Boolean(overview.BIsShortcut());
    }
    if (typeof overview.BIsModOrShortcut === 'function') {
      return Boolean(overview.BIsModOrShortcut());
    }
  }
  return appId > 0x7fffffff;
}

export function getAppDisplayName(appId: number): string {
  const overview = getAppOverview(appId);
  const name = overview?.display_name;
  if (typeof name === 'string' && name.trim().length > 0) {
    return name.trim();
  }
  return `App ${appId}`;
}

function extractLaunchOptionsFromDetails(details: AppDetails | null | undefined, shortcut: boolean): string {
  if (!details) return '';
  if (shortcut && typeof details.strShortcutLaunchOptions === 'string') {
    return details.strShortcutLaunchOptions;
  }
  if (typeof details.strLaunchOptions === 'string') {
    return details.strLaunchOptions;
  }
  if (typeof details.strShortcutLaunchOptions === 'string') {
    return details.strShortcutLaunchOptions;
  }
  return '';
}

export async function getSteamAppDetails(appId: number): Promise<AppDetails | null> {
  const shortcut = isShortcutApp(appId);
  const directDetails = (window as any).appDetailsStore?.GetAppDetails?.(appId) as AppDetails | null | undefined;
  if (
    directDetails &&
    (!shortcut ||
      typeof directDetails.strShortcutExe === 'string' ||
      typeof directDetails.strShortcutLaunchOptions === 'string')
  ) {
    return directDetails;
  }

  const registerFn = (window as any).SteamClient?.Apps?.RegisterForAppDetails;
  if (typeof registerFn !== 'function') {
    return directDetails ?? null;
  }

  return new Promise<AppDetails | null>((resolve) => {
    let settled = false;
    let handle: { unregister?: () => void } | undefined;

    const finish = (value: AppDetails | null) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      try {
        handle?.unregister?.();
      } catch {
        // Ignore error unregistering listener already discarded by Steam.
      }
      resolve(value);
    };

    const timer = setTimeout(() => {
      finish(directDetails ?? null);
    }, 1500);

    try {
      handle = registerFn(appId, (details: AppDetails) => {
        finish(details ?? directDetails ?? null);
      });
    } catch {
      finish(directDetails ?? null);
    }
  });
}

export async function getShortcutMetadata(appId: number): Promise<{
  isShortcut: boolean;
  exe: string;
  launchOptions: string;
  startDir: string;
}> {
  const shortcut = isShortcutApp(appId);
  if (!shortcut) {
    return { isShortcut: false, exe: '', launchOptions: '', startDir: '' };
  }
  const details = await getSteamAppDetails(appId);
  return {
    isShortcut: true,
    exe: typeof details?.strShortcutExe === 'string' ? details.strShortcutExe : '',
    launchOptions:
      typeof details?.strShortcutLaunchOptions === 'string'
        ? details.strShortcutLaunchOptions
        : '',
    startDir: typeof details?.strShortcutStartDir === 'string' ? details.strShortcutStartDir : '',
  };
}

export async function getSteamLaunchOptions(appId: number): Promise<string> {
  const shortcut = isShortcutApp(appId);
  const details = await getSteamAppDetails(appId);
  return extractLaunchOptionsFromDetails(details, shortcut);
}

export async function setSteamLaunchOptions(appId: number, command: string): Promise<void> {
  const appsApi = (window as any).SteamClient?.Apps;
  if (!appsApi) {
    throw new Error('Internal SteamClient.Apps API is unavailable in the current context.');
  }

  const shortcut = isShortcutApp(appId);
  if (shortcut && typeof appsApi.SetShortcutLaunchOptions === 'function') {
    await Promise.resolve(appsApi.SetShortcutLaunchOptions(appId, command));
    return;
  }

  if (typeof appsApi.SetAppLaunchOptions === 'function') {
    await Promise.resolve(appsApi.SetAppLaunchOptions(appId, command));
    return;
  }

  throw new Error('SteamClient.Apps.SetAppLaunchOptions method was not found in this Steam version.');
}

export async function copyToClipboard(text: string, targetWindow?: Window): Promise<boolean> {
  const win = targetWindow ?? window;
  try {
    if (win.navigator?.clipboard?.writeText) {
      await win.navigator.clipboard.writeText(text);
      return true;
    }
  } catch (err) {
    console.warn('[ProtonLaunchManager] navigator.clipboard.writeText failed, trying DOM fallback:', err);
  }

  try {
    const doc = win.document ?? document;
    const textarea = doc.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', 'true');
    textarea.style.position = 'fixed';
    textarea.style.left = '-9999px';
    textarea.style.top = '0';
    doc.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const ok = doc.execCommand('copy');
    textarea.remove();
    return ok;
  } catch (err) {
    console.warn('[ProtonLaunchManager] Clipboard DOM copy fallback failed:', err);
    return false;
  }
}
