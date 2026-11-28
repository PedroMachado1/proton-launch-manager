export type UiLanguage = 'en' | 'pt-BR';

export const DEFAULT_LANGUAGE: UiLanguage = 'en';

export type AppProfileMode = 'global' | 'custom' | 'disabled';

export type ProtonHudLevel = '' | '1' | '2' | '3' | '4' | '5';

export type OptiScalerMode = '' | '1' | 'nightly';

export type GamescopeDisplayMode = '' | 'fullscreen' | 'borderless';

export type GamescopeUpscaleFilter = '' | 'linear' | 'nearest' | 'fsr' | 'nis';

export type OptionSectionId = 'salkim' | 'proton' | 'performance' | 'gamescope';

export interface LaunchOptionsConfig {
  // Seção A: Proton Wineland (Salkim)
  protonUpscalerUpgrade: boolean;
  protonUpscalerInfo: boolean;
  protonRadv: boolean;
  protonHudLevel: ProtonHudLevel;
  protonHudHide: boolean;
  protonHudGraphs: boolean;
  protonUseOptiscaler: OptiScalerMode;
  protonDxvkLowLatency: boolean;
  waylandPrimaryMonitor: string;
  disableWayland: boolean;
  disablePipewire: boolean;

  // Seção B: Proton Oficial / GE-Proton & Compatibilidade Geral
  protonFsr4Upgrade: boolean;
  protonMlfgUpgrade: boolean;
  enableWayland: boolean;
  enableHdr: boolean;
  useNtsync: boolean;
  noEsync: boolean;
  noFsync: boolean;
  protonLog: boolean;

  // Seção C: Utilitários de Performance e Monitoramento (Wrappers)
  gamemode: boolean;
  mangohud: boolean;
  dxvkFrameRate: string;
  unlimitedShaderCache: boolean;

  // Seção D: Gamescope (Micro-compositor Valve)
  gamescopeEnabled: boolean;
  gamescopeInternalWidth: string;
  gamescopeInternalHeight: string;
  gamescopeOutputWidth: string;
  gamescopeOutputHeight: string;
  gamescopeRefreshRate: string;
  gamescopeDisplayMode: GamescopeDisplayMode;
  gamescopeAdaptiveSync: boolean;
  gamescopeImmediateFlips: boolean;
  gamescopeHdrEnabled: boolean;
  gamescopeFilter: GamescopeUpscaleFilter;
  gamescopeForceGrabCursor: boolean;
}

export interface AppProfile {
  mode: AppProfileMode;
  options: LaunchOptionsConfig;
  extraArgs: string;
  customPrefixArgs?: string;
  customGamescopeArgs?: string;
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
    protonDxvkLowLatency: false,
    waylandPrimaryMonitor: '',
    disableWayland: false,
    disablePipewire: false,

    protonFsr4Upgrade: false,
    protonMlfgUpgrade: false,
    enableWayland: false,
    enableHdr: false,
    useNtsync: false,
    noEsync: false,
    noFsync: false,
    protonLog: false,

    gamemode: false,
    mangohud: false,
    dxvkFrameRate: '',
    unlimitedShaderCache: false,

    gamescopeEnabled: false,
    gamescopeInternalWidth: '',
    gamescopeInternalHeight: '',
    gamescopeOutputWidth: '',
    gamescopeOutputHeight: '',
    gamescopeRefreshRate: '',
    gamescopeDisplayMode: '',
    gamescopeAdaptiveSync: false,
    gamescopeImmediateFlips: false,
    gamescopeHdrEnabled: false,
    gamescopeFilter: '',
    gamescopeForceGrabCursor: false,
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
