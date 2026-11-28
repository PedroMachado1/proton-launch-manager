import { buildLaunchCommand, hasAnyActiveOption } from './commandBuilder';
import {
  createDefaultLaunchOptions,
  createDefaultProfilesStore,
  DEFAULT_LANGUAGE,
  type AppProfile,
  type AppProfileMode,
  type GamescopeDisplayMode,
  type GamescopeUpscaleFilter,
  type LaunchOptionsConfig,
  type OptiScalerMode,
  type ProfilesStore,
  type ProtonHudLevel,
  type UiLanguage,
} from './types';

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

function asString(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

function asBoolean(value: unknown, fallback = false): boolean {
  return typeof value === 'boolean' ? value : fallback;
}

function normalizeHudLevel(value: unknown): ProtonHudLevel {
  return value === '1' || value === '2' || value === '3' || value === '4' || value === '5'
    ? value
    : '';
}

function normalizeOptiscaler(value: unknown): OptiScalerMode {
  return value === '1' || value === 'nightly' ? value : '';
}

function normalizeDisplayMode(value: unknown): GamescopeDisplayMode {
  return value === 'fullscreen' || value === 'borderless' ? value : '';
}

function normalizeFilter(value: unknown): GamescopeUpscaleFilter {
  return value === 'linear' || value === 'nearest' || value === 'fsr' || value === 'nis'
    ? value
    : '';
}

function normalizeMode(value: unknown): AppProfileMode {
  return value === 'global' || value === 'custom' || value === 'disabled' ? value : 'global';
}

export function normalizeLanguage(value: unknown): UiLanguage {
  return value === 'pt-BR' ? 'pt-BR' : DEFAULT_LANGUAGE;
}

export function normalizeLaunchOptions(raw: unknown): LaunchOptionsConfig {
  const defaults = createDefaultLaunchOptions();
  const obj = asRecord(raw);
  if (!obj) return defaults;

  const disableWayland = asBoolean(obj.disableWayland, defaults.disableWayland);
  const enableWayland = disableWayland
    ? false
    : asBoolean(obj.enableWayland, defaults.enableWayland);

  return {
    protonUpscalerUpgrade: asBoolean(obj.protonUpscalerUpgrade, defaults.protonUpscalerUpgrade),
    protonUpscalerInfo: asBoolean(obj.protonUpscalerInfo, defaults.protonUpscalerInfo),
    protonRadv: asBoolean(obj.protonRadv, defaults.protonRadv),
    protonHudLevel: normalizeHudLevel(obj.protonHudLevel),
    protonHudHide: asBoolean(obj.protonHudHide, defaults.protonHudHide),
    protonHudGraphs: asBoolean(obj.protonHudGraphs, defaults.protonHudGraphs),
    protonUseOptiscaler: normalizeOptiscaler(obj.protonUseOptiscaler),
    protonDxvkLowLatency: asBoolean(obj.protonDxvkLowLatency, defaults.protonDxvkLowLatency),
    waylandPrimaryMonitor: asString(obj.waylandPrimaryMonitor, defaults.waylandPrimaryMonitor),
    disableWayland,
    disablePipewire: asBoolean(obj.disablePipewire, defaults.disablePipewire),

    protonFsr4Upgrade: asBoolean(obj.protonFsr4Upgrade, defaults.protonFsr4Upgrade),
    protonMlfgUpgrade: asBoolean(obj.protonMlfgUpgrade, defaults.protonMlfgUpgrade),
    enableWayland,
    enableHdr: asBoolean(obj.enableHdr, defaults.enableHdr),
    useNtsync: asBoolean(obj.useNtsync, defaults.useNtsync),
    noEsync: asBoolean(obj.noEsync, defaults.noEsync),
    noFsync: asBoolean(obj.noFsync, defaults.noFsync),
    protonLog: asBoolean(obj.protonLog, defaults.protonLog),

    gamemode: asBoolean(obj.gamemode, defaults.gamemode),
    mangohud: asBoolean(obj.mangohud, defaults.mangohud),
    dxvkFrameRate: asString(obj.dxvkFrameRate, defaults.dxvkFrameRate),
    unlimitedShaderCache: asBoolean(obj.unlimitedShaderCache, defaults.unlimitedShaderCache),

    gamescopeEnabled: asBoolean(obj.gamescopeEnabled, defaults.gamescopeEnabled),
    gamescopeInternalWidth: asString(obj.gamescopeInternalWidth, defaults.gamescopeInternalWidth),
    gamescopeInternalHeight: asString(obj.gamescopeInternalHeight, defaults.gamescopeInternalHeight),
    gamescopeOutputWidth: asString(obj.gamescopeOutputWidth, defaults.gamescopeOutputWidth),
    gamescopeOutputHeight: asString(obj.gamescopeOutputHeight, defaults.gamescopeOutputHeight),
    gamescopeRefreshRate: asString(obj.gamescopeRefreshRate, defaults.gamescopeRefreshRate),
    gamescopeDisplayMode: normalizeDisplayMode(obj.gamescopeDisplayMode),
    gamescopeAdaptiveSync: asBoolean(obj.gamescopeAdaptiveSync, defaults.gamescopeAdaptiveSync),
    gamescopeImmediateFlips: asBoolean(obj.gamescopeImmediateFlips, defaults.gamescopeImmediateFlips),
    gamescopeHdrEnabled: asBoolean(obj.gamescopeHdrEnabled, defaults.gamescopeHdrEnabled),
    gamescopeFilter: normalizeFilter(obj.gamescopeFilter),
    gamescopeForceGrabCursor: asBoolean(obj.gamescopeForceGrabCursor, defaults.gamescopeForceGrabCursor),
  };
}

export function normalizeAppProfile(raw: unknown): AppProfile {
  const obj = asRecord(raw);
  if (!obj) {
    return {
      mode: 'global',
      options: createDefaultLaunchOptions(),
      extraArgs: '',
    };
  }

  return {
    mode: normalizeMode(obj.mode),
    options: normalizeLaunchOptions(obj.options),
    extraArgs: asString(obj.extraArgs, ''),
    customPrefixArgs: asString(obj.customPrefixArgs, '') || undefined,
    customGamescopeArgs: asString(obj.customGamescopeArgs, '') || undefined,
    updatedAt: asString(obj.updatedAt, '') || undefined,
  };
}

export function normalizeProfilesStore(raw: unknown): ProfilesStore {
  const defaults = createDefaultProfilesStore();
  const obj = asRecord(raw);
  if (!obj) return defaults;

  const language = normalizeLanguage(obj.language);
  const global = normalizeLaunchOptions(obj.global);
  const apps: Record<string, AppProfile> = {};

  // Lua cjson can serialize an empty table `{}` as `[]`.
  const rawApps = asRecord(obj.apps);
  if (rawApps) {
    for (const [appId, profile] of Object.entries(rawApps)) {
      if (!/^\d+$/.test(appId)) continue;
      apps[appId] = normalizeAppProfile(profile);
    }
  }

  return {
    version: 1,
    language,
    global,
    apps,
  };
}

export function resolveEffectiveCommandForApp(
  store: ProfilesStore,
  appId: string | number,
): string {
  const key = String(appId);
  const app = store.apps[key];
  const mode: AppProfileMode = app?.mode ?? 'global';

  if (mode === 'disabled') {
    return (app?.extraArgs ?? '').trim();
  }

  const options = mode === 'custom' && app ? app.options : store.global;
  return buildLaunchCommand(options, {
    extraArgs: app?.extraArgs,
    customPrefixArgs: app?.customPrefixArgs,
    customGamescopeArgs: app?.customGamescopeArgs,
  });
}

export function isAppIndicatorActive(
  store: ProfilesStore,
  appId: string | number,
): boolean {
  const key = String(appId);
  const app = store.apps[key];

  if (!app) {
    return hasAnyActiveOption(store.global);
  }

  if (app.mode === 'disabled') {
    return false;
  }

  if (app.mode === 'custom') {
    return (
      hasAnyActiveOption(app.options) ||
      Boolean(app.customPrefixArgs?.trim()) ||
      Boolean(app.customGamescopeArgs?.trim())
    );
  }

  return hasAnyActiveOption(store.global);
}

export function getGlobalBoundAppIds(store: ProfilesStore): string[] {
  return Object.entries(store.apps)
    .filter(([, profile]) => profile.mode === 'global')
    .map(([appId]) => appId);
}
