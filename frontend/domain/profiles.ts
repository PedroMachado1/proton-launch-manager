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
  type OptiScalerFgInput,
  type OptiScalerFgOutput,
  type OptiScalerMode,
  type OptiScalerTriBool,
  type OptiScalerUpscaler,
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

function normalizeOptiscalerUpscaler(value: unknown): OptiScalerUpscaler {
  return value === 'fsr31' || value === 'xess' || value === 'dlss' || value === 'fsr22'
    ? value
    : '';
}

function normalizeOptiscalerFgInput(value: unknown): OptiScalerFgInput {
  return value === 'Upscaler' ||
    value === 'NvngxFG' ||
    value === 'DLSSG' ||
    value === 'FSRFG' ||
    value === 'XeFG'
    ? value
    : '';
}

function normalizeOptiscalerFgOutput(value: unknown): OptiScalerFgOutput {
  return value === 'FSRFG' || value === 'XeFG' || value === 'DLSSG' ? value : '';
}

function normalizeOptiscalerTriBool(value: unknown): OptiScalerTriBool {
  return value === 'false' || value === 'true' ? value : '';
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

  const protonFsr4Rdna3Upgrade = asBoolean(
    obj.protonFsr4Rdna3Upgrade,
    defaults.protonFsr4Rdna3Upgrade,
  );
  const protonFsr4Upgrade = protonFsr4Rdna3Upgrade
    ? false
    : asBoolean(obj.protonFsr4Upgrade, defaults.protonFsr4Upgrade);

  const protonUseAnrFg = asBoolean(obj.protonUseAnrFg, defaults.protonUseAnrFg);
  let optiscalerFgInput = normalizeOptiscalerFgInput(obj.optiscalerFgInput);
  let optiscalerDisableHudless = normalizeOptiscalerTriBool(obj.optiscalerDisableHudless);

  // Migration for legacy v1.4.x profiles where ANR FG implied NvngxFG + DisableHudless=false.
  if (protonUseAnrFg && obj.optiscalerFgInput === undefined) {
    optiscalerFgInput = 'NvngxFG';
    if (obj.optiscalerDisableHudless === undefined) {
      optiscalerDisableHudless = 'false';
    }
  }

  let optiscalerFgOutput = normalizeOptiscalerFgOutput(obj.optiscalerFgOutput);
  let optiscalerFgEnabled = asBoolean(obj.optiscalerFgEnabled, defaults.optiscalerFgEnabled);
  let optiscalerHudFix = asBoolean(obj.optiscalerHudFix, defaults.optiscalerHudFix);

  if (optiscalerFgInput === 'NvngxFG') {
    optiscalerFgOutput = '';
    optiscalerFgEnabled = false;
    optiscalerHudFix = false;
  } else if (optiscalerFgInput !== 'Upscaler') {
    optiscalerHudFix = false;
  }

  const needsNightly =
    protonUseAnrFg ||
    optiscalerFgInput === 'NvngxFG' ||
    optiscalerFgInput === 'XeFG' ||
    (optiscalerFgInput !== '' && optiscalerFgOutput === 'DLSSG');

  const rawOptiscaler = normalizeOptiscaler(obj.protonUseOptiscaler);
  const protonUseOptiscaler: OptiScalerMode = protonUseAnrFg
    ? 'nightly'
    : rawOptiscaler === '1' && needsNightly
      ? 'nightly'
      : rawOptiscaler;

  return {
    protonUpscalerUpgrade: asBoolean(obj.protonUpscalerUpgrade, defaults.protonUpscalerUpgrade),
    protonUpscalerInfo: asBoolean(obj.protonUpscalerInfo, defaults.protonUpscalerInfo),
    protonRadv: asBoolean(obj.protonRadv, defaults.protonRadv),
    protonHudLevel: normalizeHudLevel(obj.protonHudLevel),
    protonHudHide: asBoolean(obj.protonHudHide, defaults.protonHudHide),
    protonHudGraphs: asBoolean(obj.protonHudGraphs, defaults.protonHudGraphs),
    protonUseOptiscaler,
    protonUseAnrFg,
    optiscalerUpscaler: normalizeOptiscalerUpscaler(obj.optiscalerUpscaler),
    optiscalerFgInput,
    optiscalerFgOutput,
    optiscalerFgEnabled,
    optiscalerHudFix,
    optiscalerDisableHudless,
    optiscalerShowFps: asBoolean(obj.optiscalerShowFps, defaults.optiscalerShowFps),
    optiscalerDisableOverlay: asBoolean(
      obj.optiscalerDisableOverlay,
      defaults.optiscalerDisableOverlay,
    ),
    optiscalerExtraConfig: asString(obj.optiscalerExtraConfig, defaults.optiscalerExtraConfig),
    protonDxvkLowLatency: asBoolean(obj.protonDxvkLowLatency, defaults.protonDxvkLowLatency),
    waylandPrimaryMonitor: asString(obj.waylandPrimaryMonitor, defaults.waylandPrimaryMonitor),
    disableWayland,
    disablePipewire: asBoolean(obj.disablePipewire, defaults.disablePipewire),

    protonFsr4Upgrade,
    protonFsr4Rdna3Upgrade,
    protonMlfgUpgrade: asBoolean(obj.protonMlfgUpgrade, defaults.protonMlfgUpgrade),
    protonXessUpgrade: asBoolean(obj.protonXessUpgrade, defaults.protonXessUpgrade),
    protonEnableNvapi: asBoolean(obj.protonEnableNvapi, defaults.protonEnableNvapi),
    protonDlssUpgrade: asBoolean(obj.protonDlssUpgrade, defaults.protonDlssUpgrade),
    protonEnableNgxUpdater: asBoolean(obj.protonEnableNgxUpdater, defaults.protonEnableNgxUpdater),
    protonDlssIndicator: asBoolean(obj.protonDlssIndicator, defaults.protonDlssIndicator),
    protonHideNvidiaGpu: asBoolean(obj.protonHideNvidiaGpu, defaults.protonHideNvidiaGpu),
    enableWayland,
    enableHdr: asBoolean(obj.enableHdr, defaults.enableHdr),
    dxvkHdr: asBoolean(obj.dxvkHdr, defaults.dxvkHdr),
    enableHdrWsi: asBoolean(obj.enableHdrWsi, defaults.enableHdrWsi),
    useNtsync: asBoolean(obj.useNtsync, defaults.useNtsync),
    protonUseWow64: asBoolean(obj.protonUseWow64, defaults.protonUseWow64),
    protonLocalShaderCache: asBoolean(obj.protonLocalShaderCache, defaults.protonLocalShaderCache),
    wineDllOverrides: asString(obj.wineDllOverrides, defaults.wineDllOverrides),
    protonUseWined3d: asBoolean(obj.protonUseWined3d, defaults.protonUseWined3d),
    protonNoD3d11: asBoolean(obj.protonNoD3d11, defaults.protonNoD3d11),
    noEsync: asBoolean(obj.noEsync, defaults.noEsync),
    noFsync: asBoolean(obj.noFsync, defaults.noFsync),
    protonLog: asBoolean(obj.protonLog, defaults.protonLog),

    gamemode: asBoolean(obj.gamemode, defaults.gamemode),
    mangohud: asBoolean(obj.mangohud, defaults.mangohud),
    obsVkCapture: asBoolean(obj.obsVkCapture, defaults.obsVkCapture),
    dxvkFrameRate: asString(obj.dxvkFrameRate, defaults.dxvkFrameRate),
    vkd3dFrameRate: asString(obj.vkd3dFrameRate, defaults.vkd3dFrameRate),
    unlimitedShaderCache: asBoolean(obj.unlimitedShaderCache, defaults.unlimitedShaderCache),

    gamescopeEnabled: asBoolean(obj.gamescopeEnabled, defaults.gamescopeEnabled),
    gamescopeInternalWidth: asString(obj.gamescopeInternalWidth, defaults.gamescopeInternalWidth),
    gamescopeInternalHeight: asString(obj.gamescopeInternalHeight, defaults.gamescopeInternalHeight),
    gamescopeOutputWidth: asString(obj.gamescopeOutputWidth, defaults.gamescopeOutputWidth),
    gamescopeOutputHeight: asString(obj.gamescopeOutputHeight, defaults.gamescopeOutputHeight),
    gamescopeRefreshRate: asString(obj.gamescopeRefreshRate, defaults.gamescopeRefreshRate),
    gamescopeUnfocusedRefreshRate: asString(
      obj.gamescopeUnfocusedRefreshRate,
      defaults.gamescopeUnfocusedRefreshRate,
    ),
    gamescopeDisplayMode: normalizeDisplayMode(obj.gamescopeDisplayMode),
    gamescopeForceWindowsFullscreen: asBoolean(
      obj.gamescopeForceWindowsFullscreen,
      defaults.gamescopeForceWindowsFullscreen,
    ),
    gamescopeAdaptiveSync: asBoolean(obj.gamescopeAdaptiveSync, defaults.gamescopeAdaptiveSync),
    gamescopeImmediateFlips: asBoolean(obj.gamescopeImmediateFlips, defaults.gamescopeImmediateFlips),
    gamescopeHdrEnabled: asBoolean(obj.gamescopeHdrEnabled, defaults.gamescopeHdrEnabled),
    gamescopeHdrItmEnable: asBoolean(obj.gamescopeHdrItmEnable, defaults.gamescopeHdrItmEnable),
    gamescopeFilter: normalizeFilter(obj.gamescopeFilter),
    gamescopeSharpness: asString(obj.gamescopeSharpness, defaults.gamescopeSharpness),
    gamescopeForceGrabCursor: asBoolean(obj.gamescopeForceGrabCursor, defaults.gamescopeForceGrabCursor),
    gamescopeExposeWayland: asBoolean(obj.gamescopeExposeWayland, defaults.gamescopeExposeWayland),
    gamescopeMangoApp: asBoolean(obj.gamescopeMangoApp, defaults.gamescopeMangoApp),
    gamescopeRt: asBoolean(obj.gamescopeRt, defaults.gamescopeRt),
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
    faugusGameId: asString(obj.faugusGameId, '') || undefined,
    faugusFlatpak: typeof obj.faugusFlatpak === 'boolean' ? obj.faugusFlatpak : undefined,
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
