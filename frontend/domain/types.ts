export type UiLanguage = 'en' | 'pt-BR';

export const DEFAULT_LANGUAGE: UiLanguage = 'en';

export type AppProfileMode = 'global' | 'custom' | 'disabled';

export type ProtonHudLevel = '' | '1' | '2' | '3' | '4' | '5';

export type OptiScalerMode = '' | '1' | 'nightly';

export type OptiScalerUpscaler = '' | 'fsr31' | 'xess' | 'dlss' | 'fsr22';

export type OptiScalerFgInput = '' | 'Upscaler' | 'NvngxFG' | 'DLSSG' | 'FSRFG' | 'XeFG';

export type OptiScalerFgOutput = '' | 'FSRFG' | 'XeFG' | 'DLSSG';

export type OptiScalerTriBool = '' | 'false' | 'true';

export type GamescopeDisplayMode = '' | 'fullscreen' | 'borderless';

export type GamescopeUpscaleFilter = '' | 'linear' | 'nearest' | 'fsr' | 'nis';

export type OptionSectionId =
  | 'salkim'
  | 'optiscaler'
  | 'proton'
  | 'performance'
  | 'gamescope'
  | 'mods';

export interface LaunchOptionsConfig {
  // Seção A: Proton Wineland (Salkim)
  protonUpscalerUpgrade: boolean;
  protonUpscalerInfo: boolean;
  protonRadv: boolean;
  protonHudLevel: ProtonHudLevel;
  protonHudHide: boolean;
  protonHudGraphs: boolean;
  protonUseOptiscaler: OptiScalerMode;
  protonUseAnrFg: boolean;
  optiscalerUpscaler: OptiScalerUpscaler;
  optiscalerFgInput: OptiScalerFgInput;
  optiscalerFgOutput: OptiScalerFgOutput;
  optiscalerFgEnabled: boolean;
  optiscalerHudFix: boolean;
  optiscalerDisableHudless: OptiScalerTriBool;
  optiscalerShowFps: boolean;
  optiscalerDisableOverlay: boolean;
  optiscalerExtraConfig: string;
  protonDxvkLowLatency: boolean;
  waylandPrimaryMonitor: string;
  disableWayland: boolean;
  disablePipewire: boolean;

  // Seção B: Proton Oficial / GE-Proton & Compatibilidade Geral
  protonFsr4Upgrade: boolean;
  protonFsr4Rdna3Upgrade: boolean;
  protonMlfgUpgrade: boolean;
  protonXessUpgrade: boolean;
  protonEnableNvapi: boolean;
  protonDlssUpgrade: boolean;
  protonEnableNgxUpdater: boolean;
  protonDlssIndicator: boolean;
  protonHideNvidiaGpu: boolean;
  enableWayland: boolean;
  enableHdr: boolean;
  dxvkHdr: boolean;
  enableHdrWsi: boolean;
  useNtsync: boolean;
  protonUseWow64: boolean;
  protonLocalShaderCache: boolean;
  wineDllOverrides: string;
  protonUseWined3d: boolean;
  protonNoD3d11: boolean;
  noEsync: boolean;
  noFsync: boolean;
  protonLog: boolean;

  // Seção C: Utilitários de Performance e Monitoramento (Wrappers)
  gamemode: boolean;
  mangohud: boolean;
  obsVkCapture: boolean;
  dxvkFrameRate: string;
  vkd3dFrameRate: string;
  unlimitedShaderCache: boolean;

  // Seção D: Gamescope (Micro-compositor Valve)
  gamescopeEnabled: boolean;
  gamescopeInternalWidth: string;
  gamescopeInternalHeight: string;
  gamescopeOutputWidth: string;
  gamescopeOutputHeight: string;
  gamescopeRefreshRate: string;
  gamescopeUnfocusedRefreshRate: string;
  gamescopeDisplayMode: GamescopeDisplayMode;
  gamescopeForceWindowsFullscreen: boolean;
  gamescopeAdaptiveSync: boolean;
  gamescopeImmediateFlips: boolean;
  gamescopeHdrEnabled: boolean;
  gamescopeHdrItmEnable: boolean;
  gamescopeFilter: GamescopeUpscaleFilter;
  gamescopeSharpness: string;
  gamescopeForceGrabCursor: boolean;
  gamescopeExposeWayland: boolean;
  gamescopeMangoApp: boolean;
  gamescopeRt: boolean;
}

export interface AppProfile {
  mode: AppProfileMode;
  options: LaunchOptionsConfig;
  extraArgs: string;
  customPrefixArgs?: string;
  customGamescopeArgs?: string;
  faugusGameId?: string;
  faugusFlatpak?: boolean;
  updatedAt?: string;
}

export interface ProfilesStore {
  version: 1;
  language?: UiLanguage;
  global: LaunchOptionsConfig;
  apps: Record<string, AppProfile>;
}

export interface ParsedLaunchCommand {
  options: LaunchOptionsConfig;
  extraArgs: string;
  customPrefixArgs: string;
  customGamescopeArgs: string;
  hasManagedFlags: boolean;
  hadCommandPlaceholder: boolean;
}

export interface CommandExtras {
  extraArgs?: string;
  customPrefixArgs?: string;
  customGamescopeArgs?: string;
}

export function createDefaultLaunchOptions(): LaunchOptionsConfig {
  return {
    protonUpscalerUpgrade: false,
    protonUpscalerInfo: false,
    protonRadv: false,
    protonHudLevel: '',
    protonHudHide: false,
    protonHudGraphs: false,
    protonUseOptiscaler: '',
    protonUseAnrFg: false,
    optiscalerUpscaler: '',
    optiscalerFgInput: '',
    optiscalerFgOutput: '',
    optiscalerFgEnabled: false,
    optiscalerHudFix: false,
    optiscalerDisableHudless: '',
    optiscalerShowFps: false,
    optiscalerDisableOverlay: false,
    optiscalerExtraConfig: '',
    protonDxvkLowLatency: false,
    waylandPrimaryMonitor: '',
    disableWayland: false,
    disablePipewire: false,

    protonFsr4Upgrade: false,
    protonFsr4Rdna3Upgrade: false,
    protonMlfgUpgrade: false,
    protonXessUpgrade: false,
    protonEnableNvapi: false,
    protonDlssUpgrade: false,
    protonEnableNgxUpdater: false,
    protonDlssIndicator: false,
    protonHideNvidiaGpu: false,
    enableWayland: false,
    enableHdr: false,
    dxvkHdr: false,
    enableHdrWsi: false,
    useNtsync: false,
    protonUseWow64: false,
    protonLocalShaderCache: false,
    wineDllOverrides: '',
    protonUseWined3d: false,
    protonNoD3d11: false,
    noEsync: false,
    noFsync: false,
    protonLog: false,

    gamemode: false,
    mangohud: false,
    obsVkCapture: false,
    dxvkFrameRate: '',
    vkd3dFrameRate: '',
    unlimitedShaderCache: false,

    gamescopeEnabled: false,
    gamescopeInternalWidth: '',
    gamescopeInternalHeight: '',
    gamescopeOutputWidth: '',
    gamescopeOutputHeight: '',
    gamescopeRefreshRate: '',
    gamescopeUnfocusedRefreshRate: '',
    gamescopeDisplayMode: '',
    gamescopeForceWindowsFullscreen: false,
    gamescopeAdaptiveSync: false,
    gamescopeImmediateFlips: false,
    gamescopeHdrEnabled: false,
    gamescopeHdrItmEnable: false,
    gamescopeFilter: '',
    gamescopeSharpness: '',
    gamescopeForceGrabCursor: false,
    gamescopeExposeWayland: false,
    gamescopeMangoApp: false,
    gamescopeRt: false,
  };
}

export function createDefaultProfilesStore(): ProfilesStore {
  return {
    version: 1,
    language: DEFAULT_LANGUAGE,
    global: createDefaultLaunchOptions(),
    apps: {},
  };
}
