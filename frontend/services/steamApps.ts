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
  if (shortcut && typeof details.strShortcutLaunchOptions === 'string' && details.strShortcutLaunchOptions.length > 0) {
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

export async function getSteamLaunchOptions(appId: number): Promise<string> {
  const shortcut = isShortcutApp(appId);
  const directDetails = (window as any).appDetailsStore?.GetAppDetails?.(appId) as AppDetails | null | undefined;
  if (directDetails) {
    return extractLaunchOptionsFromDetails(directDetails, shortcut);
  }

  const registerFn = (window as any).SteamClient?.Apps?.RegisterForAppDetails;
  if (typeof registerFn !== 'function') {
    return '';
  }

  return new Promise<string>((resolve) => {
    let settled = false;
    let handle: { unregister?: () => void } | undefined;

    const finish = (value: string) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      try {
        handle?.unregister?.();
      } catch {
        // Ignora erro ao desregistrar listener ja descartado pela Steam.
      }
      resolve(value);
    };

    const timer = setTimeout(() => {
      finish('');
    }, 1500);

    try {
      handle = registerFn(appId, (details: AppDetails) => {
        finish(extractLaunchOptionsFromDetails(details, shortcut));
      });
    } catch {
      finish('');
    }
  });
}

export async function setSteamLaunchOptions(appId: number, command: string): Promise<void> {
  const appsApi = (window as any).SteamClient?.Apps;
  if (!appsApi) {
    throw new Error('API interna SteamClient.Apps indisponível no contexto atual.');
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

  throw new Error('Método SteamClient.Apps.SetAppLaunchOptions não encontrado nesta versão da Steam.');
}

export async function copyToClipboard(text: string, targetWindow?: Window): Promise<boolean> {
  const win = targetWindow ?? window;
  try {
    if (win.navigator?.clipboard?.writeText) {
      await win.navigator.clipboard.writeText(text);
      return true;
    }
  } catch (err) {
    console.warn('[ProtonLaunchManager] Falha em navigator.clipboard.writeText, tentando fallback DOM:', err);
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
    console.warn('[ProtonLaunchManager] Falha no fallback de cópia para área de transferência:', err);
    return false;
  }
}
