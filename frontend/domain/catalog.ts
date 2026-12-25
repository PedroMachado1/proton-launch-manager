import type {
  GamescopeDisplayMode,
  GamescopeUpscaleFilter,
  LaunchOptionsConfig,
  OptiScalerFgInput,
  OptiScalerFgOutput,
  OptiScalerMode,
  OptiScalerTriBool,
  OptiScalerUpscaler,
  OptionSectionId,
  ProtonHudLevel,
  UiLanguage,
} from './types';

export interface HelpEntry {
  title: string;
  whatItDoes: string;
  flag: string;
  whenToUse: string;
  warning?: string;
}

export interface SelectOption<T extends string> {
  value: T;
  label: string;
}

export interface ResolutionPreset {
  id: '' | '1920x1080' | '2560x1440' | '3840x2160' | 'custom';
  label: string;
  width: string;
  height: string;
}

export interface SectionMeta {
  id: OptionSectionId;
  title: string;
  shortTitle: string;
  subtitle: string;
}

export const SECTIONS_META_BY_LANG: Record<UiLanguage, readonly SectionMeta[]> = {
  en: [
    {
      id: 'salkim',
      title: 'Proton Wineland (Salkim)',
      shortTitle: 'Proton Salkim',
      subtitle: 'Variables exclusive to Proton-Salkim/Wineland (Upscalers, RADV, native HUD, DXVK low latency, Wayland, and audio).',
    },
    {
      id: 'optiscaler',
      title: 'OptiScaler & FrameGen',
      shortTitle: 'OptiScaler & FG',
      subtitle: 'OptiScaler pre-game config, Frame Generation (OptiFG, FSR FG, XeFG, DLSSG), and ANR FG add-on.',
    },
    {
      id: 'proton',
      title: 'Official Proton / GE-Proton & Compatibility',
      shortTitle: 'GE-Proton / General',
      subtitle: 'GE-Proton upscalers (FSR 4, MLFG, XeSS, DLSS, NVAPI), Wayland/HDR, NTSync/WOW64, and fallbacks.',
    },
    {
      id: 'performance',
      title: 'Performance & Monitoring Utilities',
      shortTitle: 'Performance',
      subtitle: 'System wrappers (GameMode, MangoHud, OBS capture), DXVK/VKD3D frame limiters, and expanded shader cache.',
    },
    {
      id: 'gamescope',
      title: 'Gamescope (Valve Micro-compositor)',
      shortTitle: 'Gamescope',
      subtitle: 'Internal/output resolution, Hz & unfocused FPS caps, VRR, low latency, HDR/ITM, sharpness, Wayland, and MangoApp.',
    },
    {
      id: 'mods',
      title: 'Mods & DLL Overrides',
      shortTitle: 'Mods & DLLs',
      subtitle: 'Wine DLL overrides (WINEDLLOVERRIDES) for mod loaders, ReShade, SpecialK, and community fixes.',
    },
  ],
  'pt-BR': [
    {
      id: 'salkim',
      title: 'Proton Wineland (Salkim)',
      shortTitle: 'Proton Salkim',
      subtitle: 'Variáveis exclusivas do Proton-Salkim/Wineland (Upscalers, RADV, HUD nativo, baixa latência DXVK, Wayland e áudio).',
    },
    {
      id: 'optiscaler',
      title: 'OptiScaler & FrameGen',
      shortTitle: 'OptiScaler & FG',
      subtitle: 'Pré-configuração do OptiScaler, Frame Generation (OptiFG, FSR FG, XeFG, DLSSG) e addon ANR FG.',
    },
    {
      id: 'proton',
      title: 'Proton Oficial / GE-Proton & Compatibilidade Geral',
      shortTitle: 'GE-Proton / Geral',
      subtitle: 'Upscalers do GE-Proton (FSR 4, MLFG, XeSS, DLSS, NVAPI), Wayland/HDR, NTSync/WOW64 e fallbacks.',
    },
    {
      id: 'performance',
      title: 'Utilitários de Performance e Monitoramento',
      shortTitle: 'Performance',
      subtitle: 'Wrappers (GameMode, MangoHud, captura OBS), limitadores DXVK/VKD3D e cache expandido de shaders.',
    },
    {
      id: 'gamescope',
      title: 'Gamescope (Micro-compositor Valve)',
      shortTitle: 'Gamescope',
      subtitle: 'Resolução interna/saída, limites de Hz e sem foco, VRR, baixa latência, HDR/ITM, nitidez, Wayland e MangoApp.',
    },
    {
      id: 'mods',
      title: 'Mods & Overrides de DLL',
      shortTitle: 'Mods & DLLs',
      subtitle: 'Overrides de DLL do Wine (WINEDLLOVERRIDES) para mod loaders, ReShade, SpecialK e correções da comunidade.',
    },
  ],
};

export const SECTIONS_META: readonly SectionMeta[] = SECTIONS_META_BY_LANG.en;

export function getSectionsMeta(lang: UiLanguage = 'en'): readonly SectionMeta[] {
  return SECTIONS_META_BY_LANG[lang];
}

const PROTON_HUD_OPTIONS_BY_LANG: Record<UiLanguage, readonly SelectOption<ProtonHudLevel>[]> = {
  en: [
    { value: '', label: 'Disabled' },
    { value: '1', label: '1 - Basic (FPS, 1% & 0.1% lows, Wayland/X11)' },
    { value: '2', label: '2 - Intermediate (+ GPU/CPU usage, temp, power, driver & API)' },
    { value: '3', label: '3 - Full (+ Clocks, VRAM, present mode, HDR & VRR)' },
    { value: '4', label: '4 - Advanced (+ Presentation latency metrics)' },
    { value: '5', label: '5 - Everything on the left' },
  ],
  'pt-BR': [
    { value: '', label: 'Desativado' },
    { value: '1', label: '1 - Básico (FPS, 1% e 0.1% lows, Wayland/X11)' },
    { value: '2', label: '2 - Intermediário (+ Uso/Temp/Watts GPU e CPU, Driver e API)' },
    { value: '3', label: '3 - Completo (+ Clocks, VRAM, Modo de Apresentação, HDR e VRR)' },
    { value: '4', label: '4 - Avançado (+ Métricas de Latência de Apresentação)' },
    { value: '5', label: '5 - Tudo na esquerda' },
  ],
};

export const PROTON_HUD_OPTIONS: readonly SelectOption<ProtonHudLevel>[] = PROTON_HUD_OPTIONS_BY_LANG.en;

export function getProtonHudOptions(lang: UiLanguage = 'en'): readonly SelectOption<ProtonHudLevel>[] {
  return PROTON_HUD_OPTIONS_BY_LANG[lang];
}

const OPTISCALER_OPTIONS_BY_LANG: Record<UiLanguage, readonly SelectOption<OptiScalerMode>[]> = {
  en: [
    { value: '', label: 'Disabled' },
    { value: '1', label: '1 - Stable release' },
    { value: 'nightly', label: 'nightly - Latest Nightly' },
  ],
  'pt-BR': [
    { value: '', label: 'Desativado' },
    { value: '1', label: '1 - Versão Estável' },
    { value: 'nightly', label: 'nightly - Última Nightly' },
  ],
};

export const OPTISCALER_OPTIONS: readonly SelectOption<OptiScalerMode>[] = OPTISCALER_OPTIONS_BY_LANG.en;

export function getOptiscalerOptions(lang: UiLanguage = 'en'): readonly SelectOption<OptiScalerMode>[] {
  return OPTISCALER_OPTIONS_BY_LANG[lang];
}

const OPTISCALER_UPSCALER_OPTIONS_BY_LANG: Record<UiLanguage, readonly SelectOption<OptiScalerUpscaler>[]> = {
  en: [
    { value: '', label: 'Auto (OptiScaler default)' },
    { value: 'fsr31', label: 'FSR 3.1 / FSR 4 (fsr31)' },
    { value: 'xess', label: 'Intel XeSS (xess)' },
    { value: 'dlss', label: 'NVIDIA DLSS (dlss)' },
    { value: 'fsr22', label: 'FSR 2.2 (fsr22)' },
  ],
  'pt-BR': [
    { value: '', label: 'Auto (Padrão OptiScaler)' },
    { value: 'fsr31', label: 'FSR 3.1 / FSR 4 (fsr31)' },
    { value: 'xess', label: 'Intel XeSS (xess)' },
    { value: 'dlss', label: 'NVIDIA DLSS (dlss)' },
    { value: 'fsr22', label: 'FSR 2.2 (fsr22)' },
  ],
};

export function getOptiscalerUpscalerOptions(
  lang: UiLanguage = 'en',
): readonly SelectOption<OptiScalerUpscaler>[] {
  return OPTISCALER_UPSCALER_OPTIONS_BY_LANG[lang];
}

const OPTISCALER_FG_INPUT_OPTIONS_BY_LANG: Record<UiLanguage, readonly SelectOption<OptiScalerFgInput>[]> = {
  en: [
    { value: '', label: 'Auto / Off' },
    { value: 'Upscaler', label: 'OptiFG (Upscaler — games without native FG)' },
    { value: 'NvngxFG', label: 'DLSSG via Nvngx (native DLSS-G games · nightly)' },
    { value: 'DLSSG', label: 'DLSSG via Streamline' },
    { value: 'FSRFG', label: 'Native FSR 3.1 FG' },
    { value: 'XeFG', label: 'Native XeSS FG · nightly' },
  ],
  'pt-BR': [
    { value: '', label: 'Auto / Desligado' },
    { value: 'Upscaler', label: 'OptiFG (Upscaler — jogos sem FG nativo)' },
    { value: 'NvngxFG', label: 'DLSSG via Nvngx (jogos com DLSS-G nativo · nightly)' },
    { value: 'DLSSG', label: 'DLSSG via Streamline' },
    { value: 'FSRFG', label: 'FSR 3.1 FG nativo' },
    { value: 'XeFG', label: 'XeSS FG nativo · nightly' },
  ],
};

export function getOptiscalerFgInputOptions(
  lang: UiLanguage = 'en',
): readonly SelectOption<OptiScalerFgInput>[] {
  return OPTISCALER_FG_INPUT_OPTIONS_BY_LANG[lang];
}

const OPTISCALER_FG_OUTPUT_OPTIONS_BY_LANG: Record<UiLanguage, readonly SelectOption<OptiScalerFgOutput>[]> = {
  en: [
    { value: '', label: 'Auto / Default' },
    { value: 'FSRFG', label: 'FSR FG (FSR 3.1 / FSR 4 FG)' },
    { value: 'XeFG', label: 'Intel XeFG' },
    { value: 'DLSSG', label: 'DLSSG / ANR via Streamline · nightly' },
  ],
  'pt-BR': [
    { value: '', label: 'Auto / Padrão' },
    { value: 'FSRFG', label: 'FSR FG (FSR 3.1 / FSR 4 FG)' },
    { value: 'XeFG', label: 'Intel XeFG' },
    { value: 'DLSSG', label: 'DLSSG / ANR via Streamline · nightly' },
  ],
};

export function getOptiscalerFgOutputOptions(
  lang: UiLanguage = 'en',
): readonly SelectOption<OptiScalerFgOutput>[] {
  return OPTISCALER_FG_OUTPUT_OPTIONS_BY_LANG[lang];
}

const OPTISCALER_DISABLE_HUDLESS_OPTIONS_BY_LANG: Record<UiLanguage, readonly SelectOption<OptiScalerTriBool>[]> = {
  en: [
    { value: '', label: 'Auto / Default' },
    { value: 'false', label: 'Keep HUDless active (false)' },
    { value: 'true', label: 'Disable HUDless (true)' },
  ],
  'pt-BR': [
    { value: '', label: 'Auto / Padrão' },
    { value: 'false', label: 'Manter HUDless ativo (false)' },
    { value: 'true', label: 'Desativar HUDless (true)' },
  ],
};

export function getOptiscalerDisableHudlessOptions(
  lang: UiLanguage = 'en',
): readonly SelectOption<OptiScalerTriBool>[] {
  return OPTISCALER_DISABLE_HUDLESS_OPTIONS_BY_LANG[lang];
}

export type OptiScalerQuickPresetId =
  | 'off'
  | 'fsr-only'
  | 'optifg-fsr'
  | 'optifg-xefg'
  | 'anr-dlssg';

export interface OptiScalerQuickPreset {
  id: OptiScalerQuickPresetId;
  label: string;
  summary: string;
  patch: Partial<LaunchOptionsConfig>;
}

const OPTISCALER_QUICK_PRESETS_BY_LANG: Record<UiLanguage, readonly OptiScalerQuickPreset[]> = {
  en: [
    {
      id: 'off',
      label: 'Off',
      summary: 'Disables OptiScaler, Frame Generation, and ANR FG for this profile.',
      patch: {
        protonUseOptiscaler: '',
        protonUseAnrFg: false,
        optiscalerUpscaler: '',
        optiscalerFgInput: '',
        optiscalerFgOutput: '',
        optiscalerFgEnabled: false,
        optiscalerHudFix: false,
        optiscalerDisableHudless: '',
      },
    },
    {
      id: 'fsr-only',
      label: 'FSR 4 Only',
      summary: 'Injects OptiScaler nightly with FSR 3.1 / FSR 4 upscaling and no Frame Generation.',
      patch: {
        protonUseOptiscaler: 'nightly',
        protonUseAnrFg: false,
        optiscalerUpscaler: 'fsr31',
        optiscalerFgInput: '',
        optiscalerFgOutput: '',
        optiscalerFgEnabled: false,
        optiscalerHudFix: false,
        optiscalerDisableHudless: '',
      },
    },
    {
      id: 'optifg-fsr',
      label: 'OptiFG + FSR FG',
      summary: 'For games without native FG (e.g. Death Stranding): OptiFG with FSR 3.1/4 FG and HUDfix.',
      patch: {
        protonUseOptiscaler: 'nightly',
        protonUseAnrFg: false,
        optiscalerUpscaler: 'fsr31',
        optiscalerFgInput: 'Upscaler',
        optiscalerFgOutput: 'FSRFG',
        optiscalerFgEnabled: true,
        optiscalerHudFix: true,
        optiscalerDisableHudless: '',
      },
    },
    {
      id: 'optifg-xefg',
      label: 'OptiFG + XeFG',
      summary: 'Universal alternative for games without native FG using Intel XeFG output and HUDfix.',
      patch: {
        protonUseOptiscaler: 'nightly',
        protonUseAnrFg: false,
        optiscalerUpscaler: 'fsr31',
        optiscalerFgInput: 'Upscaler',
        optiscalerFgOutput: 'XeFG',
        optiscalerFgEnabled: true,
        optiscalerHudFix: true,
        optiscalerDisableHudless: '',
      },
    },
    {
      id: 'anr-dlssg',
      label: 'ANR FG (DLSS-G)',
      summary: 'For games with native DLSS Frame Generation: installs Apex Neural Rendering FG via NvngxFG.',
      patch: {
        protonUseOptiscaler: 'nightly',
        protonUseAnrFg: true,
        optiscalerUpscaler: '',
        optiscalerFgInput: 'NvngxFG',
        optiscalerFgOutput: '',
        optiscalerFgEnabled: false,
        optiscalerHudFix: false,
        optiscalerDisableHudless: 'false',
      },
    },
  ],
  'pt-BR': [
    {
      id: 'off',
      label: 'Desligado',
      summary: 'Desativa OptiScaler, Frame Generation e ANR FG neste perfil.',
      patch: {
        protonUseOptiscaler: '',
        protonUseAnrFg: false,
        optiscalerUpscaler: '',
        optiscalerFgInput: '',
        optiscalerFgOutput: '',
        optiscalerFgEnabled: false,
        optiscalerHudFix: false,
        optiscalerDisableHudless: '',
      },
    },
    {
      id: 'fsr-only',
      label: 'Só FSR 4',
      summary: 'Injeta OptiScaler nightly com upscaling FSR 3.1 / FSR 4, sem Frame Generation.',
      patch: {
        protonUseOptiscaler: 'nightly',
        protonUseAnrFg: false,
        optiscalerUpscaler: 'fsr31',
        optiscalerFgInput: '',
        optiscalerFgOutput: '',
        optiscalerFgEnabled: false,
        optiscalerHudFix: false,
        optiscalerDisableHudless: '',
      },
    },
    {
      id: 'optifg-fsr',
      label: 'OptiFG + FSR FG',
      summary: 'Para jogos sem FG nativo (ex.: Death Stranding): OptiFG com FSR 3.1/4 FG e HUDfix.',
      patch: {
        protonUseOptiscaler: 'nightly',
        protonUseAnrFg: false,
        optiscalerUpscaler: 'fsr31',
        optiscalerFgInput: 'Upscaler',
        optiscalerFgOutput: 'FSRFG',
        optiscalerFgEnabled: true,
        optiscalerHudFix: true,
        optiscalerDisableHudless: '',
      },
    },
    {
      id: 'optifg-xefg',
      label: 'OptiFG + XeFG',
      summary: 'Alternativa universal para jogos sem FG nativo usando saída Intel XeFG e HUDfix.',
      patch: {
        protonUseOptiscaler: 'nightly',
        protonUseAnrFg: false,
        optiscalerUpscaler: 'fsr31',
        optiscalerFgInput: 'Upscaler',
        optiscalerFgOutput: 'XeFG',
        optiscalerFgEnabled: true,
        optiscalerHudFix: true,
        optiscalerDisableHudless: '',
      },
    },
    {
      id: 'anr-dlssg',
      label: 'ANR FG (DLSS-G)',
      summary: 'Para jogos com DLSS Frame Gen nativo: ativa Apex Neural Rendering FG via NvngxFG.',
      patch: {
        protonUseOptiscaler: 'nightly',
        protonUseAnrFg: true,
        optiscalerUpscaler: '',
        optiscalerFgInput: 'NvngxFG',
        optiscalerFgOutput: '',
        optiscalerFgEnabled: false,
        optiscalerHudFix: false,
        optiscalerDisableHudless: 'false',
      },
    },
  ],
};

export function getOptiscalerQuickPresets(
  lang: UiLanguage = 'en',
): readonly OptiScalerQuickPreset[] {
  return OPTISCALER_QUICK_PRESETS_BY_LANG[lang];
}

function getEffectiveOptiModeLocal(options: LaunchOptionsConfig): OptiScalerMode {
  if (options.protonUseAnrFg) return 'nightly';
  if (options.protonUseOptiscaler === '') return '';
  if (
    options.optiscalerFgInput === 'NvngxFG' ||
    options.optiscalerFgInput === 'XeFG' ||
    (options.optiscalerFgInput !== '' && options.optiscalerFgOutput === 'DLSSG')
  ) {
    return 'nightly';
  }
  return options.protonUseOptiscaler;
}

export function detectOptiscalerQuickPreset(
  options: LaunchOptionsConfig,
): OptiScalerQuickPresetId | 'custom' {
  const mode = getEffectiveOptiModeLocal(options);
  if (mode === '' && !options.protonUseAnrFg) {
    return 'off';
  }
  if (
    mode !== '' &&
    !options.protonUseAnrFg &&
    options.optiscalerUpscaler === 'fsr31' &&
    options.optiscalerFgInput === '' &&
    options.optiscalerFgOutput === '' &&
    !options.optiscalerFgEnabled &&
    !options.optiscalerHudFix &&
    options.optiscalerDisableHudless === ''
  ) {
    return 'fsr-only';
  }
  if (
    mode !== '' &&
    !options.protonUseAnrFg &&
    options.optiscalerUpscaler === 'fsr31' &&
    options.optiscalerFgInput === 'Upscaler' &&
    options.optiscalerFgOutput === 'FSRFG' &&
    options.optiscalerFgEnabled &&
    options.optiscalerHudFix &&
    options.optiscalerDisableHudless === ''
  ) {
    return 'optifg-fsr';
  }
  if (
    mode !== '' &&
    !options.protonUseAnrFg &&
    options.optiscalerUpscaler === 'fsr31' &&
    options.optiscalerFgInput === 'Upscaler' &&
    options.optiscalerFgOutput === 'XeFG' &&
    options.optiscalerFgEnabled &&
    options.optiscalerHudFix &&
    options.optiscalerDisableHudless === ''
  ) {
    return 'optifg-xefg';
  }
  if (
    mode === 'nightly' &&
    options.protonUseAnrFg &&
    options.optiscalerUpscaler === '' &&
    options.optiscalerFgInput === 'NvngxFG' &&
    options.optiscalerFgOutput === '' &&
    !options.optiscalerFgEnabled &&
    !options.optiscalerHudFix &&
    options.optiscalerDisableHudless === 'false'
  ) {
    return 'anr-dlssg';
  }
  return 'custom';
}

const GAMESCOPE_DISPLAY_OPTIONS_BY_LANG: Record<UiLanguage, readonly SelectOption<GamescopeDisplayMode>[]> = {
  en: [
    { value: '', label: 'None (Default window)' },
    { value: 'fullscreen', label: 'Fullscreen (-f)' },
    { value: 'borderless', label: 'Borderless window (-b)' },
  ],
  'pt-BR': [
    { value: '', label: 'Nenhum (Janela padrão)' },
    { value: 'fullscreen', label: 'Tela Cheia (-f)' },
    { value: 'borderless', label: 'Janela sem bordas (-b)' },
  ],
};

export const GAMESCOPE_DISPLAY_OPTIONS: readonly SelectOption<GamescopeDisplayMode>[] =
  GAMESCOPE_DISPLAY_OPTIONS_BY_LANG.en;

export function getGamescopeDisplayOptions(
  lang: UiLanguage = 'en',
): readonly SelectOption<GamescopeDisplayMode>[] {
  return GAMESCOPE_DISPLAY_OPTIONS_BY_LANG[lang];
}

const GAMESCOPE_FILTER_OPTIONS_BY_LANG: Record<UiLanguage, readonly SelectOption<GamescopeUpscaleFilter>[]> = {
  en: [
    { value: '', label: 'Gamescope default' },
    { value: 'linear', label: 'linear (Smooth / Bilinear)' },
    { value: 'nearest', label: 'nearest (Pixel Art / Nearest-neighbor)' },
    { value: 'fsr', label: 'fsr (AMD FidelityFX Super Resolution)' },
    { value: 'nis', label: 'nis (NVIDIA Image Scaling)' },
  ],
  'pt-BR': [
    { value: '', label: 'Padrão do Gamescope' },
    { value: 'linear', label: 'linear (Suave / Bilinear)' },
    { value: 'nearest', label: 'nearest (Pixel Art / Vizinho mais próximo)' },
    { value: 'fsr', label: 'fsr (AMD FidelityFX Super Resolution)' },
    { value: 'nis', label: 'nis (NVIDIA Image Scaling)' },
  ],
};

export const GAMESCOPE_FILTER_OPTIONS: readonly SelectOption<GamescopeUpscaleFilter>[] =
  GAMESCOPE_FILTER_OPTIONS_BY_LANG.en;

export function getGamescopeFilterOptions(
  lang: UiLanguage = 'en',
): readonly SelectOption<GamescopeUpscaleFilter>[] {
  return GAMESCOPE_FILTER_OPTIONS_BY_LANG[lang];
}

const RESOLUTION_PRESETS_BY_LANG: Record<UiLanguage, readonly ResolutionPreset[]> = {
  en: [
    { id: '', label: 'Default / Unset', width: '', height: '' },
    { id: '1920x1080', label: '1920x1080 (Full HD)', width: '1920', height: '1080' },
    { id: '2560x1440', label: '2560x1440 (QHD / 1440p)', width: '2560', height: '1440' },
    { id: '3840x2160', label: '3840x2160 (4K UHD)', width: '3840', height: '2160' },
    { id: 'custom', label: 'Custom', width: '', height: '' },
  ],
  'pt-BR': [
    { id: '', label: 'Padrão / Não definir', width: '', height: '' },
    { id: '1920x1080', label: '1920x1080 (Full HD)', width: '1920', height: '1080' },
    { id: '2560x1440', label: '2560x1440 (QHD / 1440p)', width: '2560', height: '1440' },
    { id: '3840x2160', label: '3840x2160 (4K UHD)', width: '3840', height: '2160' },
    { id: 'custom', label: 'Personalizado', width: '', height: '' },
  ],
};

export const RESOLUTION_PRESETS: readonly ResolutionPreset[] = RESOLUTION_PRESETS_BY_LANG.en;

export function getResolutionPresets(lang: UiLanguage = 'en'): readonly ResolutionPreset[] {
  return RESOLUTION_PRESETS_BY_LANG[lang];
}

export const REFRESH_RATE_PRESETS: readonly string[] = ['60', '120', '144', '165', '180', '240'];

export const GAMESCOPE_UNFOCUSED_FPS_PRESETS: readonly string[] = ['15', '30', '60'];

export const GAMESCOPE_SHARPNESS_PRESETS: readonly string[] = ['0', '2', '5', '10', '20'];

export const DXVK_FPS_PRESETS: readonly string[] = ['60', '120', '144', '175'];

export const DLL_OVERRIDE_PRESETS: readonly string[] = [
  'dinput8=n,b',
  'version=n,b',
  'dxgi=n,b',
  'winmm=n,b',
  'bink2w64=n,b',
];

export type HelpKey =
  | 'protonUpscalerUpgrade'
  | 'protonUpscalerInfo'
  | 'protonRadv'
  | 'protonHudLevel'
  | 'protonHudHide'
  | 'protonHudGraphs'
  | 'protonUseOptiscaler'
  | 'protonUseAnrFg'
  | 'optiscalerUpscaler'
  | 'optiscalerFgInput'
  | 'optiscalerFgOutput'
  | 'optiscalerFgEnabled'
  | 'optiscalerHudFix'
  | 'optiscalerDisableHudless'
  | 'optiscalerShowFps'
  | 'optiscalerDisableOverlay'
  | 'optiscalerExtraConfig'
  | 'protonDxvkLowLatency'
  | 'waylandPrimaryMonitor'
  | 'disableWayland'
  | 'disablePipewire'
  | 'protonFsr4Upgrade'
  | 'protonFsr4Rdna3Upgrade'
  | 'protonMlfgUpgrade'
  | 'protonXessUpgrade'
  | 'protonEnableNvapi'
  | 'protonDlssUpgrade'
  | 'protonEnableNgxUpdater'
  | 'protonDlssIndicator'
  | 'protonHideNvidiaGpu'
  | 'enableWayland'
  | 'enableHdr'
  | 'dxvkHdr'
  | 'enableHdrWsi'
  | 'useNtsync'
  | 'protonUseWow64'
  | 'protonLocalShaderCache'
  | 'wineDllOverrides'
  | 'protonUseWined3d'
  | 'protonNoD3d11'
  | 'noEsync'
  | 'noFsync'
  | 'protonLog'
  | 'gamemode'
  | 'mangohud'
  | 'obsVkCapture'
  | 'dxvkFrameRate'
  | 'vkd3dFrameRate'
  | 'unlimitedShaderCache'
  | 'gamescopeEnabled'
  | 'gamescopeInternalResolution'
  | 'gamescopeOutputResolution'
  | 'gamescopeRefreshRate'
  | 'gamescopeUnfocusedRefreshRate'
  | 'gamescopeDisplayMode'
  | 'gamescopeForceWindowsFullscreen'
  | 'gamescopeAdaptiveSync'
  | 'gamescopeImmediateFlips'
  | 'gamescopeHdrEnabled'
  | 'gamescopeHdrItmEnable'
  | 'gamescopeFilter'
  | 'gamescopeSharpness'
  | 'gamescopeForceGrabCursor'
  | 'gamescopeExposeWayland'
  | 'gamescopeMangoApp'
  | 'gamescopeRt'
  | 'extraArgs'
  | 'customPrefixArgs';

export const OPTION_HELP_BY_LANG: Record<UiLanguage, Record<HelpKey, HelpEntry>> = {
  en: {
    // Section A: Proton Wineland (Salkim)
    protonUpscalerUpgrade: {
      title: 'Automatic Upscaler Upgrade (FSR 4 / DLSS / XeSS)',
      whatItDoes:
        'Automatically downloads and swaps the game upscaling and Frame Generation DLLs to the latest versions (including FSR 4 and MLFI on AMD RDNA 4 GPUs) using a shared cache, without modifying original Steam game files.',
      flag: 'PROTON_UPSCALER_UPGRADE=1',
      whenToUse:
        'Ideal on Proton-Salkim to get updated FSR, DLSS, or XeSS versions automatically without touching the game folder.',
      warning: 'FSR 4 and MLFI features require an AMD RDNA 4 GPU and a compatible Proton-Salkim/Wineland build.',
    },
    protonUpscalerInfo: {
      title: 'On-Screen Upscaler Diagnostics Indicator',
      whatItDoes:
        'Displays an on-screen text overlay confirming in real time which FSR/DLSS version, scale factor, and Frame Generation mode is active. Recommended for testing only, then turn off for normal gameplay.',
      flag: 'PROTON_UPSCALER_INFO=1',
      whenToUse: 'Enable temporarily to verify that the upgraded DLL (e.g. FSR 4) is active.',
    },
    protonRadv: {
      title: 'Bundled RADV Vulkan Driver (Mesa Dev / RDNA 4)',
      whatItDoes:
        'Uses the Vulkan RADV driver compiled by the Proton-Salkim team (based on Mesa development builds with extra RDNA 4 and texture streaming optimizations) only for this game, without altering your system driver.',
      flag: 'PROTON_RADV=1',
      whenToUse:
        "Enable if your Linux distribution's default Mesa driver shows texture stuttering, visual artifacts, or lacks recent RDNA 4 features.",
    },
    protonHudLevel: {
      title: 'Proton Salkim Native HUD (PROTON_HUD)',
      whatItDoes:
        'Enables the performance HUD built into DXVK/VKD3D-Proton. Displays FPS, hardware telemetry, HDR, VRR, and Wayland status. Press Ctrl+Shift+O in-game to toggle visibility at any time.',
      flag: 'PROTON_HUD=<1..5>',
      whenToUse:
        'Great native replacement for MangoHud when running Proton-Salkim and checking Wayland, HDR, and VRR status without external wrappers.',
      warning: 'Avoid combining with MangoHud so two overlays do not appear on screen.',
    },
    protonHudHide: {
      title: 'Start Salkim HUD Hidden (,hide)',
      whatItDoes:
        'Appends the ,hide suffix to PROTON_HUD so telemetry runs in the background while keeping the overlay hidden on game launch.',
      flag: 'PROTON_HUD=<level>,hide',
      whenToUse: 'Enable when you want Ctrl+Shift+O ready for quick checks without cluttering the screen while playing.',
    },
    protonHudGraphs: {
      title: 'HUD Frametime & Latency Graphs',
      whatItDoes:
        'Adds real-time graphs to Salkim native HUD to inspect frame pacing stability and render queue latency.',
      flag: 'PROTON_HUD=<level>,fps.graph,latency.queue.graph,latency.display.graph',
      whenToUse: 'Useful while tuning FPS caps, VRR, and low-latency settings to spot micro-stuttering or queue bottlenecks.',
    },
    protonUseOptiscaler: {
      title: 'Automatic OptiScaler (FSR 4 / Frame Gen Injection)',
      whatItDoes:
        'Downloads, installs, and updates OptiScaler automatically in the game prefix. Enabling it unlocks pre-game controls for Default Upscaler, Frame Generation, OptiFG HUDfix, FPS overlay, menu visibility, and custom OptiScaler.ini overrides via PROTON_OPTISCALER_CONFIG.',
      flag: 'PROTON_USE_OPTISCALER=1 | nightly',
      whenToUse: 'Use in single-player games that only ship DLSS/XeSS and lack native FSR 3.1/4, or to inject OptiFG Frame Generation before launching the game.',
      warning: 'ANTI-CHEAT WARNING: Do not enable in competitive online games or titles using active Anti-Cheat (EAC, BattlEye, Vanguard, etc.).',
    },
    protonUseAnrFg: {
      title: 'ANR FG Add-on (Apex Neural Rendering Beta)',
      whatItDoes:
        'Downloads and caches the ANR FG add-on once (shared across games like Proton-Salkim), installs it into the game prefix under umu/OptiScaler/custom/, forces OptiScaler nightly, and sets FrameGen.FGNvngxReplacement=Apex Neural Rendering FG via PROTON_OPTISCALER_CONFIG. Automatically removed when no installed game uses it.',
      flag: 'PROTON_USE_OPTISCALER=nightly PROTON_OPTISCALER_CONFIG="FrameGen.FGInput=NvngxFG;FrameGen.FGNvngxReplacement=Apex Neural Rendering FG;FrameGen.DisableHudless=false"',
      whenToUse: 'NvngxFG mode requires games with native DLSS Frame Generation (DLSS-G enabled in-game). For games without native FG (such as Death Stranding), use FG Input = OptiFG (Upscaler) with FG Output = FSR FG / XeFG, or DLSSG if streamline/sl.interposer.dll is present.',
      warning: 'BETA & ANTI-CHEAT WARNING: ANR FG is beta (closed-source binary). Do not enable in competitive online games with Anti-Cheat.',
    },
    optiscalerUpscaler: {
      title: 'Default Upscaler (Dx12 / Vulkan / Dx11)',
      whatItDoes:
        'Sets Upscalers.Dx12Upscaler, Upscalers.VulkanUpscaler, and Upscalers.Dx11Upscaler in PROTON_OPTISCALER_CONFIG so OptiScaler starts with your preferred backend across all graphics APIs.',
      flag: 'Upscalers.Dx12Upscaler=<val>;Upscalers.VulkanUpscaler=<val>;Upscalers.Dx11Upscaler=<val>',
      whenToUse: 'Choose fsr31 (auto-upgrades to FSR 4 on RDNA 4) on AMD GPUs, xess for Intel XeSS, or leave Auto to keep OptiScaler defaults.',
    },
    optiscalerFgInput: {
      title: 'Frame Generation Input (FGInput)',
      whatItDoes:
        'Selects where OptiScaler gets motion vectors and depth for Frame Generation: OptiFG (Upscaler) for games without native FG (pair with HUDfix), NvngxFG (DLSSG via Nvngx, nightly) for native DLSS-G games, DLSSG via Streamline, native FSRFG (FSR 3.1 FG), or XeFG (nightly).',
      flag: 'FrameGen.FGInput=Upscaler|NvngxFG|DLSSG|FSRFG|XeFG',
      whenToUse: 'Use OptiFG (Upscaler) for titles like Death Stranding that only have DLSS 2/FSR/XeSS upscaling and no native FG toggle. Use NvngxFG only in games with native DLSS-G.',
    },
    optiscalerFgOutput: {
      title: 'Frame Generation Output (FGOutput)',
      whatItDoes:
        'Chooses which Frame Generation backend generates interpolated frames: FSRFG (FSR 3.1 / FSR 4 FG on RDNA 4), XeFG, or DLSSG (Streamline / ANR FG, requires nightly and streamline/sl.interposer.dll).',
      flag: 'FrameGen.FGOutput=FSRFG|XeFG|DLSSG',
      whenToUse: 'Use FSRFG on AMD GPUs (recommended default for OptiFG) or XeFG as a universal alternative. Select DLSSG only when running OptiScaler nightly with ANR FG and Streamline DLLs.',
    },
    optiscalerFgEnabled: {
      title: 'Start Frame Gen Enabled (FrameGen.Enabled)',
      whatItDoes:
        'Injects FrameGen.Enabled=true into PROTON_OPTISCALER_CONFIG so Frame Generation starts active immediately upon launch without opening the Insert overlay.',
      flag: 'FrameGen.Enabled=true',
      whenToUse: 'Automatically enabled when selecting OptiFG (Upscaler) so games without a native FG menu start generating frames right away.',
    },
    optiscalerHudFix: {
      title: 'OptiFG HUDfix (OptiFG.HUDFix)',
      whatItDoes:
        'Enables OptiScaler HUDfix protection when using OptiFG (Upscaler) input to reduce UI ghosting, shimmering, and warping on menus, subtitles, and HUD elements.',
      flag: 'OptiFG.HUDFix=true',
      whenToUse: 'Turn on when using OptiFG (Upscaler) if the HUD or subtitles distort during camera motion.',
    },
    optiscalerDisableHudless: {
      title: 'HUDless Mode (FrameGen.DisableHudless)',
      whatItDoes:
        'Controls whether OptiScaler uses HUDless frames for Frame Generation. Keeping it false improves UI stability when the game provides a HUDless buffer; setting true disables HUDless capture as a compatibility workaround.',
      flag: 'FrameGen.DisableHudless=false|true',
      whenToUse: 'Keep false for ANR FG and normal HUDless games. Switch to true only if a game shows broken colors, flicker, or black frames with HUDless enabled.',
    },
    optiscalerShowFps: {
      title: 'OptiScaler FPS Overlay (Menu.ShowFps)',
      whatItDoes:
        'Displays OptiScaler built-in FPS and frame-time overlay automatically when the game launches.',
      flag: 'Menu.ShowFps=true',
      whenToUse: 'Useful for quickly confirming final Frame Generation output FPS without enabling MangoHud or PROTON_HUD.',
    },
    optiscalerDisableOverlay: {
      title: 'Hide OptiScaler Menu (Menu.OverlayMenu=false)',
      whatItDoes:
        'Disables the interactive OptiScaler ImGui menu (Insert key) while keeping all upscaler and Frame Generation injections active.',
      flag: 'Menu.OverlayMenu=false',
      whenToUse: 'Use once your configuration is finalized to avoid accidental Insert presses or overlay conflicts.',
    },
    optiscalerExtraConfig: {
      title: 'Extra OptiScaler.ini Overrides',
      whatItDoes:
        'Appends custom semicolon-separated Section.Key=Value entries directly into PROTON_OPTISCALER_CONFIG. Managed keys above take precedence to avoid duplicates.',
      flag: 'PROTON_OPTISCALER_CONFIG="Section.Key=Value;..."',
      whenToUse: 'Use for advanced OptiScaler.ini settings not exposed as visual controls (e.g. Spoofing.Dxgi=true, Framerate.FramerateLimit=120, FSR.Fsr4Preset=1).',
    },
    protonDxvkLowLatency: {
      title: 'DXVK Extended Low Latency',
      whatItDoes:
        'Enables advanced frame-queue reduction controls in DXVK and exposes extra render latency and jitter telemetry.',
      flag: 'PROTON_DXVK_LOWLATENCY=1',
      whenToUse: 'Recommended for DirectX 9/10/11 games on DXVK when you want lower input latency and jitter metrics in PROTON_HUD.',
    },
    waylandPrimaryMonitor: {
      title: 'Force Primary Monitor on Wayland',
      whatItDoes:
        'Manually specifies which video output a fullscreen game should open on when using multiple monitors under Wayland.',
      flag: 'WAYLANDDRV_PRIMARY_MONITOR=<output> (e.g. DP-1, DP-2, HDMI-A-1)',
      whenToUse: 'Use in multi-monitor Wayland setups when a game opens on the wrong display.',
    },
    disableWayland: {
      title: 'Disable Native Wayland (Fallback to XWayland)',
      whatItDoes:
        'Proton-Salkim uses native Wayland by default. Enable this only if an older game or launcher hits cursor lock bugs, scaling issues, or black windows on Wayland.',
      flag: 'PROTON_ENABLE_WAYLAND=0',
      whenToUse: 'Compatibility workaround for launchers or legacy titles that break under the native Wine Wayland driver.',
      warning: 'Mutually exclusive with "Enable Native Wayland" in GE-Proton/General; enabling one turns off the other automatically.',
    },
    disablePipewire: {
      title: 'Disable Native PipeWire Audio',
      whatItDoes:
        'Forces Wine audio through the legacy PulseAudio/ALSA path. Useful only if a specific game has crackling or missing audio with the default PipeWire driver.',
      flag: 'PROTON_USE_PIPEWIRE=0',
      whenToUse: 'Enable only to work around crackling, distortion, or silence in Proton-Salkim native PipeWire audio.',
    },

    // Section B: Official Proton / GE-Proton & General Compatibility
    protonFsr4Upgrade: {
      title: 'FSR 4 Upgrade (GE-Proton)',
      whatItDoes:
        'GE-Proton specific variable (not needed on Salkim) that upgrades FSR 3.1 DLLs to FSR 4 on supported AMD RDNA 4 GPUs.',
      flag: 'PROTON_FSR4_UPGRADE=1',
      whenToUse: 'Enable when playing FSR 3.1 games with GE-Proton on AMD RDNA 4 GPUs.',
      warning: 'Requires an FSR 4 capable AMD GPU (RDNA 4) and a recent GE-Proton release. Mutually exclusive with FSR 4 RDNA 3 Upgrade.',
    },
    protonFsr4Rdna3Upgrade: {
      title: 'FSR 4 Upgrade for RDNA 3 (GE-Proton)',
      whatItDoes:
        'Enables the GE-Proton compatibility upgrade path that swaps FSR 3.1 DLLs for the RDNA 3 FSR 4 library on AMD RX 7000 series GPUs.',
      flag: 'PROTON_FSR4_RDNA3_UPGRADE=1',
      whenToUse: 'Use on AMD Radeon RX 7000 (RDNA 3) GPUs with recent GE-Proton builds in FSR 3.1 titles.',
      warning: 'Intended specifically for RDNA 3 GPUs; may incur a higher GPU frame cost than FSR 3.1. Disables standard FSR 4 Upgrade automatically.',
    },
    protonMlfgUpgrade: {
      title: 'MLFG Frame Generation Upgrade (GE-Proton)',
      whatItDoes:
        'GE-Proton specific variable that enables upgrading Machine Learning Frame Generation modules.',
      flag: 'PROTON_MLFG_UPGRADE=1',
      whenToUse: 'Combine with a recent GE-Proton release on supported GPUs to upgrade the ML Frame Generation module.',
    },
    protonXessUpgrade: {
      title: 'Intel XeSS Upgrade (GE-Proton)',
      whatItDoes:
        'Automatically downloads and injects an updated Intel XeSS DLL into games that ship an older XeSS version.',
      flag: 'PROTON_XESS_UPGRADE=1',
      whenToUse: 'Use in games with older XeSS 1.x implementations to benefit from newer XeSS quality and stability improvements.',
    },
    protonEnableNvapi: {
      title: 'Enable NVIDIA NVAPI (DXVK / VKD3D-NVAPI)',
      whatItDoes:
        'Exposes NVIDIA NVAPI calls through DXVK/VKD3D-NVAPI so games detect GeForce capabilities like DLSS, Reflex, and PhysX/RTX extensions.',
      flag: 'PROTON_ENABLE_NVAPI=1',
      whenToUse: 'Enable on NVIDIA GPUs when a game hides DLSS or NVIDIA Reflex options under Proton.',
    },
    protonDlssUpgrade: {
      title: 'Automatic DLSS Upgrade (GE-Proton)',
      whatItDoes:
        'Automatically downloads and injects the latest NVIDIA DLSS Super Resolution, Ray Reconstruction, and Frame Generation DLLs without altering game files.',
      flag: 'PROTON_DLSS_UPGRADE=1',
      whenToUse: 'Recommended on NVIDIA RTX GPUs with GE-Proton to replace outdated game-bundled DLSS DLLs.',
    },
    protonEnableNgxUpdater: {
      title: 'Enable NVIDIA NGX Updater',
      whatItDoes:
        'Allows NVIDIA driver NGX components to fetch and apply updated DLSS transformer/preset models inside the Proton prefix.',
      flag: 'PROTON_ENABLE_NGX_UPDATER=1',
      whenToUse: 'Combine with NVIDIA drivers and PROTON_DLSS_UPGRADE=1 when using newer DLSS overrides.',
    },
    protonDlssIndicator: {
      title: 'On-Screen DLSS Diagnostic Indicator',
      whatItDoes:
        'Displays NVIDIA driver on-screen overlay text showing the active DLSS DLL version, preset letter, and scaling resolution.',
      flag: 'PROTON_DLSS_INDICATOR=1',
      whenToUse: 'Enable temporarily to verify that DLSS or upgraded DLSS presets are active, then disable for regular gameplay.',
    },
    protonHideNvidiaGpu: {
      title: 'Hide NVIDIA GPU (PROTON_HIDE_NVIDIA_GPU)',
      whatItDoes:
        'Hides the dedicated NVIDIA GPU from Wine/DXVK device queries, making the game see another adapter or generic GPU identity.',
      flag: 'PROTON_HIDE_NVIDIA_GPU=1',
      whenToUse: 'Troubleshooting workaround on hybrid-GPU laptops or older titles that crash when querying NVIDIA-specific extensions.',
      warning: 'Disables NVIDIA-only features like DLSS and Reflex while active; leave off unless troubleshooting.',
    },
    enableWayland: {
      title: 'Enable Native Wayland (GE-Proton / Experimental)',
      whatItDoes:
        'Enables the experimental Wayland driver in GE-Proton or Proton Experimental to run without XWayland and unlock native HDR.',
      flag: 'PROTON_ENABLE_WAYLAND=1',
      whenToUse: 'Use on GE-Proton or Proton Experimental when you want native Wayland, lower compositor latency, or HDR without Gamescope.',
      warning: 'Some launchers or games with legacy DRM/Anti-Cheat may have focus or cursor issues on the experimental Wayland driver.',
    },
    enableHdr: {
      title: 'Enable HDR on Wayland',
      whatItDoes:
        'Exposes Wayland compositor HDR support to the game (requires HDR to be enabled on both your monitor and desktop environment).',
      flag: 'PROTON_ENABLE_HDR=1',
      whenToUse: 'Enable alongside the native Wayland driver (or Gamescope with HDR) on calibrated HDR displays.',
    },
    dxvkHdr: {
      title: 'Force DXVK HDR Swapchain (DXVK_HDR)',
      whatItDoes:
        'Instructs DXVK to expose HDR10 output formats and metadata for DirectX 9/10/11 games when running inside an HDR Wayland/Gamescope session.',
      flag: 'DXVK_HDR=1',
      whenToUse: 'Enable for DX11 games whose HDR toggle remains grayed out inside Gamescope --hdr-enabled or native Wayland HDR.',
    },
    enableHdrWsi: {
      title: 'Enable Vulkan HDR WSI Layer (ENABLE_HDR_WSI)',
      whatItDoes:
        'Activates the external Vulkan HDR WSI layer to expose VK_EXT_swapchain_colorspace and HDR metadata extensions to Proton/Gamescope.',
      flag: 'ENABLE_HDR_WSI=1',
      whenToUse: 'Needed on setups or NVIDIA/Mesa combinations that rely on vk-hdr-layer-kwin6 or HDR WSI layer for Wayland HDR.',
    },
    useNtsync: {
      title: 'NTSync Synchronization',
      whatItDoes:
        'Uses the modern Linux kernel NTSync synchronization primitive, reducing CPU overhead and improving frame times in demanding games.',
      flag: 'PROTON_USE_NTSYNC=1',
      whenToUse: 'Recommended on recent Linux kernels (6.14+) with the ntsync module loaded for CPU-bound games.',
    },
    protonUseWow64: {
      title: 'Wine WOW64 Mode (PROTON_USE_WOW64)',
      whatItDoes:
        'Runs 32-bit Windows games through Wine new WOW64 mode without requiring 32-bit host Unix libraries, shrinking prefix overhead.',
      flag: 'PROTON_USE_WOW64=1',
      whenToUse: 'Useful for 32-bit games on minimal/64-bit-only Linux distros or newer GE-Proton builds testing WOW64.',
    },
    protonLocalShaderCache: {
      title: 'Per-Game Local Shader Cache',
      whatItDoes:
        'Stores compiled GPU shaders inside the game own Wine prefix instead of Steam shared shader pre-cache directories.',
      flag: 'PROTON_LOCAL_SHADER_CACHE=1',
      whenToUse: 'Useful to isolate corrupted shader caches per game or when moving/backing up a single game prefix.',
    },
    wineDllOverrides: {
      title: 'Wine DLL Overrides for Mods (WINEDLLOVERRIDES)',
      whatItDoes:
        'Tells Wine which DLLs to load natively from the game folder before built-in Wine DLLs (e.g. dinput8=n,b for mod loaders, ReShade, or SpecialK).',
      flag: 'WINEDLLOVERRIDES="<dll1>=n,b;<dll2>=n,b"',
      whenToUse: 'Required whenever installing asi loaders, script extenders, ReShade (dxgi=n,b), or community fix DLLs in a game directory.',
      warning: 'ANTI-CHEAT WARNING: Do not load unsigned DLL overrides in competitive online games with Anti-Cheat.',
    },
    protonUseWined3d: {
      title: 'Fallback to WineD3D OpenGL (PROTON_USE_WINED3D)',
      whatItDoes:
        'Bypasses DXVK and VKD3D-Proton and translates DirectX calls to OpenGL via Wine built-in WineD3D backend.',
      flag: 'PROTON_USE_WINED3D=1',
      whenToUse: 'Last-resort fallback for GPUs lacking Vulkan support or older titles with severe rendering glitches under DXVK.',
      warning: 'Significantly slower than DXVK/VKD3D-Proton in modern games; use only for legacy titles or troubleshooting.',
    },
    protonNoD3d11: {
      title: 'Disable Direct3D 11 (PROTON_NO_D3D11)',
      whatItDoes:
        'Hides d3d11.dll from the game so hybrid DX9/DX11 titles fall back to Direct3D 9 or an alternate renderer automatically.',
      flag: 'PROTON_NO_D3D11=1',
      whenToUse: 'Helpful in older games that crash or stutter badly on an experimental DX11 path while offering a stable DX9 path.',
    },
    noEsync: {
      title: 'Disable Esync (Troubleshooting)',
      whatItDoes:
        'Diagnostic toggle for very old games that freeze, deadlock, or exhibit sped-up physics under modern Wine synchronization.',
      flag: 'PROTON_NO_ESYNC=1',
      whenToUse: 'Use only to diagnose or work around hangs, deadlocks, or broken physics in classic titles.',
    },
    noFsync: {
      title: 'Disable Fsync (Troubleshooting)',
      whatItDoes:
        'Diagnostic toggle for legacy games that freeze, crash, or desync when using futex/fsync.',
      flag: 'PROTON_NO_FSYNC=1',
      whenToUse: 'Use only when troubleshooting older games that fail under futex/fsync synchronization.',
    },
    protonLog: {
      title: 'Generate Proton Diagnostic Log',
      whatItDoes:
        'Writes a detailed log file (steam-<ID>.log) to your home directory (/home) with error traces, DLL loading, and driver info. Disable once done.',
      flag: 'PROTON_LOG=1',
      whenToUse: 'Enable temporarily when a game fails to launch or crashes to inspect DLL/Vulkan errors.',
      warning: 'Produces large files in /home and can add minor I/O overhead; turn off after troubleshooting.',
    },

    // Section C: Performance & Monitoring Utilities
    gamemode: {
      title: 'GameMode (gamemoderun)',
      whatItDoes:
        'Activates Feral GameMode while the game runs, switching CPU governor to performance, tuning I/O priority, and inhibiting screensavers.',
      flag: 'gamemoderun',
      whenToUse: 'Useful for most desktop Linux games to ensure maximum CPU performance profile and prevent display sleep.',
    },
    mangohud: {
      title: 'MangoHud (mangohud)',
      whatItDoes:
        'Enables the external MangoHud overlay to monitor FPS, frametime, CPU/GPU load, and temperatures. Avoid using together with PROTON_HUD or Gamescope --mangoapp.',
      flag: 'mangohud',
      whenToUse: 'Use when running outside Gamescope and outside Proton-Salkim PROTON_HUD. Inside Gamescope, prefer --mangoapp instead.',
      warning: 'Avoid combining with PROTON_HUD (two overlays) or Gamescope --mangoapp.',
    },
    obsVkCapture: {
      title: 'OBS Vulkan Game Capture (OBS_VKCAPTURE)',
      whatItDoes:
        'Enables the obs-vkcapture Vulkan layer so OBS Studio can capture the game directly with minimal overhead on Wayland and inside Gamescope.',
      flag: 'OBS_VKCAPTURE=1',
      whenToUse: 'Enable when recording or streaming games via the OBS Game Capture (obs-vkcapture) plugin.',
    },
    dxvkFrameRate: {
      title: 'Limit FPS via DXVK (DirectX 8 / 9 / 10 / 11)',
      whatItDoes:
        'Caps frame rate directly inside DXVK for DirectX 8/9/10/11 titles with very consistent frame pacing. For DirectX 12 games, use VKD3D_FRAME_RATE below.',
      flag: 'DXVK_FRAME_RATE=<number> (e.g. 60, 120, 144, 175)',
      whenToUse: 'Ideal for DX9/10/11 titles to cap FPS slightly below your monitor max refresh (e.g. 175 on 180Hz) for stable VRR and lower power draw.',
    },
    vkd3dFrameRate: {
      title: 'Limit FPS via VKD3D-Proton (DirectX 12)',
      whatItDoes:
        'Caps frame rate directly in VKD3D-Proton for DirectX 12 games with lower latency and steadier frame pacing than many in-game limiters.',
      flag: 'VKD3D_FRAME_RATE=<number> (e.g. 60, 120, 144, 175)',
      whenToUse: 'Use on DirectX 12 games where DXVK_FRAME_RATE does not apply, especially to stay within your monitor VRR window.',
    },
    unlimitedShaderCache: {
      title: 'Expanded Shader Cache (12 GB)',
      whatItDoes:
        'Raises Mesa compiled shader disk cache limit to 12 GB and skips cleanup, preventing old shaders from being evicted and causing re-compilation stutters.',
      flag: '__GL_SHADER_DISK_CACHE_SKIP_CLEANUP=1 MESA_SHADER_CACHE_MAX_SIZE=12G',
      whenToUse: 'Highly recommended if you play many modern games or large open-world titles.',
    },

    // Section D: Gamescope (Valve Micro-compositor)
    gamescopeEnabled: {
      title: 'Enable Gamescope',
      whatItDoes:
        'Runs the game inside Valve Wayland micro-compositor. Enables internal upscaling/downsampling, forced borderless/fullscreen, refresh rate caps, and VRR control.',
      flag: 'gamescope [GAMESCOPE_FLAGS] -- %command%',
      whenToUse: 'Enable when you want to isolate the game window, apply supersampling (e.g. 1440p -> 1080p), force VRR/HDR, or lock the cursor.',
      warning: 'Requires the gamescope package installed on your Linux system.',
    },
    gamescopeInternalResolution: {
      title: 'Game Internal Resolution (-w & -h)',
      whatItDoes:
        'Sets the resolution the game sees and renders internally. Setting it higher than your display (e.g. 2560x1440 on a 1080p screen) produces crisp supersampling.',
      flag: '-w <width> -h <height>',
      whenToUse: 'Use 2560x1440 for downsampling on 1080p monitors, or a lower resolution (e.g. 1080p) to upscale via Gamescope (-F fsr) to 4K.',
    },
    gamescopeOutputResolution: {
      title: 'Output / Monitor Resolution (-W & -H)',
      whatItDoes:
        'Sets the actual window or monitor resolution where the final image is presented.',
      flag: '-W <width> -H <height>',
      whenToUse: 'Set to your monitor native resolution (e.g. 1920x1080) whenever using a different internal resolution or fullscreen mode.',
    },
    gamescopeRefreshRate: {
      title: 'Refresh Rate / Hz Limit (-r)',
      whatItDoes:
        'Reports the maximum display refresh rate in Hz to Gamescope and the game.',
      flag: '-r <value> (e.g. 60, 120, 144, 165, 180, 240)',
      whenToUse: 'Set to your monitor maximum refresh rate (e.g. 180 Hz) to prevent games from locking at 60 Hz.',
    },
    gamescopeUnfocusedRefreshRate: {
      title: 'Unfocused FPS Limit (-o)',
      whatItDoes:
        'Limits the nested frame rate when the Gamescope window loses focus (e.g. Alt+Tab), reducing GPU load, fan noise, and power draw.',
      flag: '-o <fps> (e.g. 15, 30, 60)',
      whenToUse: 'Great for heavy games when you frequently Alt+Tab to browsers or Discord without wanting the GPU pinned at 100%.',
    },
    gamescopeDisplayMode: {
      title: 'Display Mode (-f / -b)',
      whatItDoes:
        '-f runs Gamescope in dedicated fullscreen mode; -b creates a borderless window.',
      flag: '-f (Fullscreen) | -b (Borderless) | None',
      whenToUse: 'Prefer -f (Fullscreen) for lowest latency and reliable VRR, or -b when Alt+Tabbing frequently.',
    },
    gamescopeForceWindowsFullscreen: {
      title: 'Force Game Windows Fullscreen (--force-windows-fullscreen)',
      whatItDoes:
        'Forces nested game windows to fill the Gamescope internal resolution bounds instead of opening as smaller centered windows.',
      flag: '--force-windows-fullscreen',
      whenToUse: 'Useful for older games, RPGs, or launchers that ignore fullscreen requests or get stuck in a tiny window inside Gamescope.',
    },
    gamescopeAdaptiveSync: {
      title: 'Adaptive Sync / FreeSync / VRR (--adaptive-sync)',
      whatItDoes:
        'Enables variable refresh rate (FreeSync / G-Sync / VRR) inside Gamescope to eliminate tearing without added V-Sync lag.',
      flag: '--adaptive-sync',
      whenToUse: 'Enable whenever your monitor and DisplayPort/HDMI cable support FreeSync/VRR.',
    },
    gamescopeImmediateFlips: {
      title: 'Immediate Flips / Low Latency (--immediate-flips)',
      whatItDoes:
        'Allows Gamescope to present frames immediately without waiting for the next V-Sync interval when needed, reducing input lag.',
      flag: '--immediate-flips',
      whenToUse: 'Recommended for fast-paced/competitive games or together with VRR to minimize presentation latency.',
    },
    gamescopeHdrEnabled: {
      title: 'HDR in Gamescope (--hdr-enabled)',
      whatItDoes:
        'Enables HDR10 passthrough inside Gamescope (requires your desktop session to already be in HDR mode).',
      flag: '--hdr-enabled',
      whenToUse: 'Use in Wayland sessions with HDR enabled in KDE Plasma/GNOME for games with native HDR or DXVK HDR.',
    },
    gamescopeHdrItmEnable: {
      title: 'Inverse Tone Mapping / Auto-HDR (--hdr-itm-enable)',
      whatItDoes:
        'Enables Inverse Tone Mapping in Gamescope to expand SDR-only games dynamically into an HDR output container.',
      flag: '--hdr-itm-enable',
      whenToUse: 'Use together with --hdr-enabled on SDR games to brighten highlights on HDR displays.',
    },
    gamescopeFilter: {
      title: 'Gamescope Built-in Upscaling (-F)',
      whatItDoes:
        'Selects the spatial scaling filter used when internal resolution (-w/-h) differs from output resolution (-W/-H).',
      flag: '-F <linear | nearest | fsr | nis>',
      whenToUse: 'Use fsr or nis for sharper upscaling from lower resolutions, nearest for pixel art, and linear for smooth downsampling.',
    },
    gamescopeSharpness: {
      title: 'FSR / NIS Upscaler Sharpness (--sharpness)',
      whatItDoes:
        'Controls the sharpening pass strength used by Gamescope FSR or NIS filters, from 0 (maximum sharpness) to 20 (minimum sharpness).',
      flag: '--sharpness <0..20>',
      whenToUse: 'Fine-tune clarity when scaling up with -F fsr or -F nis. Lower values (e.g. 0 to 5) give crisper edges.',
    },
    gamescopeForceGrabCursor: {
      title: 'Force Cursor Grab (--force-grab-cursor)',
      whatItDoes:
        'Prevents the mouse cursor from escaping onto another monitor during first- or third-person games.',
      flag: '--force-grab-cursor',
      whenToUse: 'Essential in multi-monitor setups if the mouse leaves the game window while turning the camera.',
    },
    gamescopeExposeWayland: {
      title: 'Expose Wayland Socket (--expose-wayland)',
      whatItDoes:
        'Exposes an xdg-shell Wayland socket inside Gamescope so native Wayland clients and Wine/Proton Wayland drivers can connect directly instead of XWayland.',
      flag: '--expose-wayland',
      whenToUse: 'Use when combining Gamescope with Proton native Wayland (PROTON_ENABLE_WAYLAND=1) or native Wayland Linux games.',
    },
    gamescopeMangoApp: {
      title: 'Gamescope MangoApp Overlay (--mangoapp)',
      whatItDoes:
        'Renders MangoHud natively as an integrated Gamescope composition layer instead of wrapping the game with the external mangohud command.',
      flag: '--mangoapp',
      whenToUse: 'Preferred way to display MangoHud metrics inside Gamescope without wrapper compatibility issues.',
      warning: 'Do not combine --mangoapp with the external mangohud wrapper or PROTON_HUD at the same time.',
    },
    gamescopeRt: {
      title: 'Real-Time Priority (--rt)',
      whatItDoes:
        'Requests real-time CPU scheduling priority for the Gamescope compositor thread to reduce presentation jitter under heavy system load.',
      flag: '--rt',
      whenToUse: 'Useful if background tasks cause micro-stutters while running inside Gamescope.',
      warning: 'Requires RTKit or rtprio limits configured on your Linux system; otherwise Gamescope logs a permission warning and falls back.',
    },

    // Extras
    extraArgs: {
      title: 'Game Extra Arguments (after %command%)',
      whatItDoes:
        'Preserves and appends parameters passed directly to the game executable after the %command% token, untouched by wrappers or environment variables.',
      flag: '%command% <extra arguments>',
      whenToUse: 'Use for engine-specific launch flags (e.g. -dx11, -dx12, +fps_max 0, -novid, -windowed).',
    },
    customPrefixArgs: {
      title: 'Custom Prefix Arguments (before %command%)',
      whatItDoes:
        'Preserves manual environment variables or wrappers that appeared before %command% and are not covered by the visual controls.',
      flag: '<extra vars/wrappers> ... %command%',
      whenToUse: 'Automatically kept when importing existing Launch Options so advanced manual tweaks are never lost.',
    },
  },
  'pt-BR': {
    // Seção A: Proton Wineland (Salkim)
    protonUpscalerUpgrade: {
      title: 'Upgrade Automático de Upscalers (FSR 4 / DLSS / XeSS)',
      whatItDoes:
        'Ativa o download e a substituição automática das DLLs de upscaling e Frame Generation do jogo para as versões mais recentes (incluindo FSR 4 e MLFI em GPUs AMD RDNA 4) usando cache compartilhado, sem alterar os arquivos originais do jogo na Steam.',
      flag: 'PROTON_UPSCALER_UPGRADE=1',
      whenToUse:
        'Ideal no Proton-Salkim para obter versões atualizadas de FSR, DLSS ou XeSS automaticamente sem modificar a pasta do jogo.',
      warning: 'Recursos de FSR 4 e MLFI requerem GPU AMD RDNA 4 e Proton-Salkim/Wineland compatível.',
    },
    protonUpscalerInfo: {
      title: 'Indicador de Diagnóstico do Upscaler na Tela',
      whatItDoes:
        'Exibe um texto sobreposto na tela confirmando em tempo real qual versão do FSR/DLSS, fator de escala e Frame Generation está rodando. Recomendado ativar apenas para testes e desativar depois para jogar.',
      flag: 'PROTON_UPSCALER_INFO=1',
      whenToUse: 'Use pontualmente para validar se o upgrade de DLL (ex: FSR 4) entrou em ação corretamente.',
    },
    protonRadv: {
      title: 'Driver Vulkan RADV Empacotado (Mesa Dev / RDNA 4)',
      whatItDoes:
        'Usa o driver Vulkan RADV compilado pela equipe do Proton-Salkim (baseado no Mesa em desenvolvimento com otimizações extras para RDNA 4 e streaming de texturas) apenas para este jogo, sem alterar o driver do seu sistema Linux. Use se notar engasgos ou bugs visuais no Mesa padrão.',
      flag: 'PROTON_RADV=1',
      whenToUse: 'Ative quando o Mesa padrão do seu sistema apresentar stuttering de texturas, artefatos ou falta de recursos recentes de RDNA 4.',
    },
    protonHudLevel: {
      title: 'HUD Nativo do Proton Salkim (PROTON_HUD)',
      whatItDoes:
        'Ativa o HUD de desempenho integrado ao DXVK/VKD3D-Proton. Mostra FPS, telemetria de hardware, status de HDR, VRR e Wayland. Pressione Ctrl+Shift+O durante o jogo para mostrar ou ocultar a barra a qualquer momento.',
      flag: 'PROTON_HUD=<1..5>',
      whenToUse: 'Excelente substituto nativo do MangoHud quando você usa Proton-Salkim e quer checar status de Wayland, HDR e VRR sem wrappers externos.',
      warning: 'Evite usar junto com o MangoHud para não duplicar sobreposições na tela.',
    },
    protonHudHide: {
      title: 'Iniciar HUD Salkim Oculto (,hide)',
      whatItDoes:
        'Adiciona o sufixo ,hide ao PROTON_HUD para carregar toda a telemetria em segundo plano, mantendo o HUD invisível ao abrir o jogo.',
      flag: 'PROTON_HUD=<nível>,hide',
      whenToUse: 'Ative quando quiser manter o atalho Ctrl+Shift+O pronto para inspeções rápidas sem poluir a tela durante a jogatina.',
    },
    protonHudGraphs: {
      title: 'Gráficos de Frametime e Latência no HUD',
      whatItDoes:
        'Adiciona gráficos em tempo real ao HUD nativo do Salkim para analisar estabilidade de quadros (frame pacing) e latência da fila de renderização.',
      flag: 'PROTON_HUD=<nível>,fps.graph,latency.queue.graph,latency.display.graph',
      whenToUse: 'Útil durante ajustes finos de FPS, VRR e baixa latência para identificar micro-stuttering e gargalos de fila.',
    },
    protonUseOptiscaler: {
      title: 'OptiScaler Automático (Injeção de FSR 4 / Frame Gen)',
      whatItDoes:
        'Baixa, instala e mantém o OptiScaler atualizado automaticamente no prefixo do jogo. Ativá-lo libera as opções pré-jogo de Upscaler Padrão, Frame Generation, HUDfix do OptiFG, overlay de FPS, visibilidade do menu e overrides extras via PROTON_OPTISCALER_CONFIG.',
      flag: 'PROTON_USE_OPTISCALER=1 | nightly',
      whenToUse: 'Use em jogos single-player que só oferecem DLSS/XeSS e não possuem FSR 3.1/4 nativo, ou para já abrir o jogo com OptiFG configurado.',
      warning: 'ALERTA DE ANTI-CHEAT: Evite ativar em jogos online competitivos ou com Anti-Cheat ativo (EAC, BattlEye, Vanguard, etc.).',
    },
    protonUseAnrFg: {
      title: 'ANR FG Add-on (Apex Neural Rendering Beta)',
      whatItDoes:
        'Baixa e armazena o addon ANR FG uma única vez em cache compartilhado (igual ao Proton-Salkim), instala no prefixo do jogo em umu/OptiScaler/custom/, força OptiScaler nightly e injeta FrameGen.FGNvngxReplacement=Apex Neural Rendering FG via PROTON_OPTISCALER_CONFIG. Removido automaticamente quando nenhum jogo instalado usar mais.',
      flag: 'PROTON_USE_OPTISCALER=nightly PROTON_OPTISCALER_CONFIG="FrameGen.FGInput=NvngxFG;FrameGen.FGNvngxReplacement=Apex Neural Rendering FG;FrameGen.DisableHudless=false"',
      whenToUse: 'O modo NvngxFG exige jogos com DLSS Frame Generation (DLSS-G) nativo ativado no jogo. Para jogos sem FG nativo (como Death Stranding), use FG Input = OptiFG (Upscaler) com FG Output = FSR FG / XeFG, ou DLSSG caso exista streamline/sl.interposer.dll no prefixo.',
      warning: 'ALERTA BETA & ANTI-CHEAT: O ANR FG está em beta (binário fechado). Não ative em jogos online competitivos com Anti-Cheat.',
    },
    optiscalerUpscaler: {
      title: 'Upscaler Padrão (Dx12 / Vulkan / Dx11)',
      whatItDoes:
        'Define Upscalers.Dx12Upscaler, Upscalers.VulkanUpscaler e Upscalers.Dx11Upscaler em PROTON_OPTISCALER_CONFIG para o OptiScaler já abrir com o backend escolhido em todas as APIs gráficas.',
      flag: 'Upscalers.Dx12Upscaler=<val>;Upscalers.VulkanUpscaler=<val>;Upscalers.Dx11Upscaler=<val>',
      whenToUse: 'Escolha fsr31 (faz upgrade automático para FSR 4 em RDNA 4) em placas AMD, xess para Intel XeSS, ou deixe Auto para manter o padrão do OptiScaler.',
    },
    optiscalerFgInput: {
      title: 'Frame Generation Input (FGInput)',
      whatItDoes:
        'Define de onde o OptiScaler captura vetores de movimento e profundidade: OptiFG (Upscaler) para jogos sem FG nativo (combine com HUDfix), NvngxFG (DLSSG via Nvngx, nightly) para jogos com DLSS-G nativo, DLSSG via Streamline, FSRFG nativo (FSR 3.1 FG) ou XeFG (nightly).',
      flag: 'FrameGen.FGInput=Upscaler|NvngxFG|DLSSG|FSRFG|XeFG',
      whenToUse: 'Use OptiFG (Upscaler) em jogos como Death Stranding que só possuem upscaling DLSS 2/FSR/XeSS sem opção nativa de FG. Use NvngxFG apenas em jogos com DLSS-G nativo.',
    },
    optiscalerFgOutput: {
      title: 'Frame Generation Output (FGOutput)',
      whatItDoes:
        'Define qual backend gera os quadros interpolados: FSRFG (FSR 3.1 / FSR 4 FG em RDNA 4), XeFG ou DLSSG (Streamline / ANR FG — exige nightly e streamline/sl.interposer.dll).',
      flag: 'FrameGen.FGOutput=FSRFG|XeFG|DLSSG',
      whenToUse: 'Use FSRFG em placas AMD (recomendado com OptiFG) ou XeFG como alternativa universal. Escolha DLSSG apenas com OptiScaler nightly, ANR FG e DLLs Streamline.',
    },
    optiscalerFgEnabled: {
      title: 'Iniciar Frame Gen Ativado (FrameGen.Enabled)',
      whatItDoes:
        'Injeta FrameGen.Enabled=true em PROTON_OPTISCALER_CONFIG para o Frame Generation já iniciar ligado ao abrir o jogo, sem precisar abrir o menu Insert.',
      flag: 'FrameGen.Enabled=true',
      whenToUse: 'Ligado automaticamente ao escolher OptiFG (Upscaler) para que jogos sem menu nativo de FG já gerem quadros desde o início.',
    },
    optiscalerHudFix: {
      title: 'OptiFG HUDfix (OptiFG.HUDFix)',
      whatItDoes:
        'Ativa a proteção HUDfix do OptiScaler ao usar entrada OptiFG (Upscaler) para reduzir ghosting, distorções e artefatos em menus, legendas e HUD.',
      flag: 'OptiFG.HUDFix=true',
      whenToUse: 'Ative junto ao OptiFG (Upscaler) caso a interface ou legendas apresentem artefatos durante movimentos de câmera.',
    },
    optiscalerDisableHudless: {
      title: 'Modo HUDless (FrameGen.DisableHudless)',
      whatItDoes:
        'Controla se o OptiScaler usa o buffer HUDless no Frame Generation. Manter false melhora a estabilidade da UI quando o jogo envia buffer HUDless; true desativa o HUDless como contorno de compatibilidade.',
      flag: 'FrameGen.DisableHudless=false|true',
      whenToUse: 'Mantenha false para ANR FG e jogos com HUDless funcional. Mude para true apenas se ocorrerem cores quebradas, flicker ou tela preta.',
    },
    optiscalerShowFps: {
      title: 'Overlay de FPS do OptiScaler (Menu.ShowFps)',
      whatItDoes:
        'Exibe automaticamente o overlay nativo de FPS e frametime do OptiScaler ao abrir o jogo.',
      flag: 'Menu.ShowFps=true',
      whenToUse: 'Prático para confirmar o FPS final do Frame Generation sem depender do MangoHud ou PROTON_HUD.',
    },
    optiscalerDisableOverlay: {
      title: 'Ocultar Menu OptiScaler (Menu.OverlayMenu=false)',
      whatItDoes:
        'Desativa o menu interativo do OptiScaler (tecla Insert) mantendo o upscaler e o Frame Generation funcionando em segundo plano.',
      flag: 'Menu.OverlayMenu=false',
      whenToUse: 'Use depois de finalizar seus ajustes para evitar abrir o menu sem querer ou conflitos de overlay.',
    },
    optiscalerExtraConfig: {
      title: 'Overrides Extras do OptiScaler.ini',
      whatItDoes:
        'Adiciona entradas customizadas Seção.Chave=Valor separadas por ponto e vírgula diretamente em PROTON_OPTISCALER_CONFIG. As chaves gerenciadas acima têm prioridade para evitar duplicatas.',
      flag: 'PROTON_OPTISCALER_CONFIG="Secao.Chave=Valor;..."',
      whenToUse: 'Use para ajustes avançados do OptiScaler.ini fora dos controles visuais (ex: Spoofing.Dxgi=true, Framerate.FramerateLimit=120, FSR.Fsr4Preset=1).',
    },
    protonDxvkLowLatency: {
      title: 'Baixa Latência Estendida DXVK',
      whatItDoes:
        'Habilita controles avançados de redução de fila de quadros no DXVK e libera métricas extras de latência de renderização e jitter.',
      flag: 'PROTON_DXVK_LOWLATENCY=1',
      whenToUse: 'Recomendado em jogos DirectX 9/10/11 via DXVK quando você busca menor tempo de resposta e análise de jitter no PROTON_HUD.',
    },
    waylandPrimaryMonitor: {
      title: 'Forçar Monitor Principal no Wayland',
      whatItDoes:
        'Define manualmente em qual saída de vídeo o jogo deve abrir em tela cheia caso você use múltiplos monitores no Wayland e o jogo abra na tela errada.',
      flag: 'WAYLANDDRV_PRIMARY_MONITOR=<saída> (ex: DP-1, DP-2, HDMI-A-1)',
      whenToUse: 'Use em setups multi-monitor no Wayland quando o jogo abre em um monitor secundário.',
    },
    disableWayland: {
      title: 'Desativar Wayland Nativo (Voltar para XWayland)',
      whatItDoes:
        'O Proton-Salkim usa Wayland nativo por padrão. Ative esta opção apenas se algum jogo antigo ou launcher apresentar bugs de cursor preso, escala ou janela preta no Wayland.',
      flag: 'PROTON_ENABLE_WAYLAND=0',
      whenToUse: 'Solução de compatibilidade para launchers ou títulos antigos que quebram sob o driver Wine Wayland nativo.',
      warning: 'Incompatível com "Ativar Wayland Nativo" da seção GE-Proton/Geral; ativar esta opção desmarca a outra automaticamente.',
    },
    disablePipewire: {
      title: 'Desativar Áudio PipeWire Nativo',
      whatItDoes:
        'Força o áudio do Wine a usar o caminho legado PulseAudio/ALSA. Útil apenas se algum jogo específico apresentar chiados ou falha de som no driver PipeWire padrão.',
      flag: 'PROTON_USE_PIPEWIRE=0',
      whenToUse: 'Ative somente para contornar estalos, distorção ou ausência de som no PipeWire nativo do Proton-Salkim.',
    },

    // Seção B: Proton Oficial / GE-Proton & Compatibilidade Geral
    protonFsr4Upgrade: {
      title: 'Upgrade FSR 4 (GE-Proton)',
      whatItDoes:
        'Variável específica para o GE-Proton (não necessária no Salkim) que ativa a atualização das DLLs do FSR 3.1 para o FSR 4 em placas AMD RDNA 4 compatíveis.',
      flag: 'PROTON_FSR4_UPGRADE=1',
      whenToUse: 'Ative ao rodar jogos com FSR 3.1 usando GE-Proton em GPUs AMD RDNA 4.',
      warning: 'Exige GPU AMD compatível com FSR 4 (RDNA 4) e versão recente do GE-Proton. Mutuamente exclusivo com o Upgrade FSR 4 RDNA 3.',
    },
    protonFsr4Rdna3Upgrade: {
      title: 'Upgrade FSR 4 para RDNA 3 (GE-Proton)',
      whatItDoes:
        'Ativa no GE-Proton o caminho de compatibilidade que substitui DLLs FSR 3.1 pela biblioteca FSR 4 voltada para GPUs AMD série RX 7000 (RDNA 3).',
      flag: 'PROTON_FSR4_RDNA3_UPGRADE=1',
      whenToUse: 'Use em GPUs AMD Radeon RX 7000 (RDNA 3) com versões recentes do GE-Proton em jogos com FSR 3.1.',
      warning: 'Voltado especificamente para RDNA 3; pode custar mais desempenho de GPU que FSR 3.1. Desmarca o Upgrade FSR 4 padrão automaticamente.',
    },
    protonMlfgUpgrade: {
      title: 'Upgrade Frame Generation MLFG (GE-Proton)',
      whatItDoes:
        'Variável específica para o GE-Proton que ativa o upgrade do gerador de quadros baseado em Machine Learning.',
      flag: 'PROTON_MLFG_UPGRADE=1',
      whenToUse: 'Combine com GE-Proton recente em GPUs suportadas para atualizar o módulo de Frame Generation via ML.',
    },
    protonXessUpgrade: {
      title: 'Upgrade Intel XeSS (GE-Proton)',
      whatItDoes:
        'Baixa e injeta automaticamente uma DLL mais recente do Intel XeSS em jogos que trazem uma versão antiga embarcada.',
      flag: 'PROTON_XESS_UPGRADE=1',
      whenToUse: 'Use em jogos com XeSS 1.x antigo para aproveitar melhorias de qualidade e estabilidade de versões recentes.',
    },
    protonEnableNvapi: {
      title: 'Ativar NVIDIA NVAPI (DXVK / VKD3D-NVAPI)',
      whatItDoes:
        'Expõe a camada NVAPI da NVIDIA via DXVK/VKD3D-NVAPI para que o jogo reconheça recursos GeForce como DLSS, Reflex e extensões RTX/PhysX.',
      flag: 'PROTON_ENABLE_NVAPI=1',
      whenToUse: 'Ative em placas NVIDIA quando um jogo ocultar as opções de DLSS ou NVIDIA Reflex no Proton.',
    },
    protonDlssUpgrade: {
      title: 'Upgrade Automático de DLSS (GE-Proton)',
      whatItDoes:
        'Baixa e substitui automaticamente as DLLs de DLSS Super Resolution, Ray Reconstruction e Frame Generation sem alterar os arquivos do jogo.',
      flag: 'PROTON_DLSS_UPGRADE=1',
      whenToUse: 'Recomendado em GPUs NVIDIA RTX no GE-Proton para atualizar DLLs DLSS antigas embutidas nos jogos.',
    },
    protonEnableNgxUpdater: {
      title: 'Ativar Atualizador NGX da NVIDIA',
      whatItDoes:
        'Permite que os componentes NGX do driver NVIDIA baixem e apliquem modelos transformer/presets mais novos do DLSS no prefixo.',
      flag: 'PROTON_ENABLE_NGX_UPDATER=1',
      whenToUse: 'Combine com drivers NVIDIA atuais e PROTON_DLSS_UPGRADE=1 ao utilizar modelos DLSS mais novos.',
    },
    protonDlssIndicator: {
      title: 'Indicador de Diagnóstico DLSS na Tela',
      whatItDoes:
        'Exibe um texto sobreposto pelo driver NVIDIA mostrando a versão ativa da DLL DLSS, preset usado e resolução de escala.',
      flag: 'PROTON_DLSS_INDICATOR=1',
      whenToUse: 'Ative temporariamente para confirmar se o DLSS atualizado está ativo e depois desligue para jogar.',
    },
    protonHideNvidiaGpu: {
      title: 'Ocultar GPU NVIDIA (PROTON_HIDE_NVIDIA_GPU)',
      whatItDoes:
        'Esconde a placa NVIDIA dedicada das consultas Wine/DXVK, fazendo o jogo enxergar outra GPU ou adaptador genérico.',
      flag: 'PROTON_HIDE_NVIDIA_GPU=1',
      whenToUse: 'Solução de contorno para notebooks com GPU híbrida ou jogos antigos que fecham ao consultar extensões proprietárias NVIDIA.',
      warning: 'Desabilita recursos exclusivos NVIDIA como DLSS e Reflex enquanto ativo; use apenas para troubleshooting.',
    },
    enableWayland: {
      title: 'Ativar Wayland Nativo (GE-Proton / Experimental)',
      whatItDoes:
        'Habilita o driver Wayland experimental no GE-Proton ou Proton Experimental para rodar fora do XWayland e liberar HDR nativo.',
      flag: 'PROTON_ENABLE_WAYLAND=1',
      whenToUse: 'Use no GE-Proton ou Proton Experimental quando quiser Wayland nativo, menor latência de composição ou HDR sem Gamescope.',
      warning: 'Alguns launchers ou jogos com DRM/Anti-Cheat antigos podem ter problemas de foco/cursor no driver Wayland experimental.',
    },
    enableHdr: {
      title: 'Habilitar HDR no Wayland',
      whatItDoes:
        'Expõe o suporte a HDR do compositor Wayland para o jogo (requer que o monitor e o desktop estejam com HDR ativado).',
      flag: 'PROTON_ENABLE_HDR=1',
      whenToUse: 'Ative junto ao driver Wayland nativo (ou Gamescope com HDR) em monitores HDR calibrados no desktop.',
    },
    dxvkHdr: {
      title: 'Forçar Swapchain HDR no DXVK (DXVK_HDR)',
      whatItDoes:
        'Instrui o DXVK a expor formatos de saída HDR10 e metadados para jogos DirectX 9/10/11 quando rodando em sessão Wayland ou Gamescope com HDR.',
      flag: 'DXVK_HDR=1',
      whenToUse: 'Ative em jogos DX11 cujo botão de HDR fica cinza mesmo usando Gamescope --hdr-enabled ou HDR nativo no Wayland.',
    },
    enableHdrWsi: {
      title: 'Camada Vulkan HDR WSI (ENABLE_HDR_WSI)',
      whatItDoes:
        'Ativa a camada externa Vulkan HDR WSI para expor as extensões VK_EXT_swapchain_colorspace e metadados HDR ao Proton/Gamescope.',
      flag: 'ENABLE_HDR_WSI=1',
      whenToUse: 'Necessário em setups ou combinações NVIDIA/Mesa que dependem do vk-hdr-layer-kwin6 ou camada HDR WSI para HDR no Wayland.',
    },
    useNtsync: {
      title: 'Sincronização NTSync',
      whatItDoes:
        'Utiliza a primitiva de sincronização NTSync do kernel Linux moderno, reduzindo overhead de CPU e melhorando o frametime em jogos pesados.',
      flag: 'PROTON_USE_NTSYNC=1',
      whenToUse: 'Recomendado em distros com kernel recente (6.14+) e módulo ntsync ativo para jogos limitados por CPU.',
    },
    protonUseWow64: {
      title: 'Modo Wine WOW64 (PROTON_USE_WOW64)',
      whatItDoes:
        'Executa jogos Windows 32-bit pelo novo modo WOW64 do Wine sem depender de bibliotecas Unix 32-bit no sistema, reduzindo tamanho e overhead do prefixo.',
      flag: 'PROTON_USE_WOW64=1',
      whenToUse: 'Útil em jogos 32-bit em sistemas apenas 64-bit ou ao testar o modo WOW64 em builds recentes do GE-Proton.',
    },
    protonLocalShaderCache: {
      title: 'Cache de Shaders Local por Jogo',
      whatItDoes:
        'Armazena shaders compilados da GPU dentro do próprio prefixo Wine do jogo em vez do diretório compartilhado de pré-cache da Steam.',
      flag: 'PROTON_LOCAL_SHADER_CACHE=1',
      whenToUse: 'Útil para isolar caches de shader corrompidos por título ou ao fazer backup isolado do prefixo de um jogo.',
    },
    wineDllOverrides: {
      title: 'Overrides de DLL do Wine para Mods (WINEDLLOVERRIDES)',
      whatItDoes:
        'Diz ao Wine para carregar DLLs nativas da pasta do jogo antes das internas do Wine (ex: dinput8=n,b para mod loaders, ReShade ou SpecialK).',
      flag: 'WINEDLLOVERRIDES="<dll1>=n,b;<dll2>=n,b"',
      whenToUse: 'Obrigatório ao usar loaders de mods (.asi), Script Extenders, ReShade (dxgi=n,b) ou correções da comunidade via DLL.',
      warning: 'ALERTA DE ANTI-CHEAT: Não use overrides de DLL não assinadas em jogos online competitivos com Anti-Cheat.',
    },
    protonUseWined3d: {
      title: 'Fallback para WineD3D OpenGL (PROTON_USE_WINED3D)',
      whatItDoes:
        'Ignora o DXVK e o VKD3D-Proton e traduz chamadas DirectX para OpenGL usando o backend WineD3D nativo do Wine.',
      flag: 'PROTON_USE_WINED3D=1',
      whenToUse: 'Último recurso para GPUs sem Vulkan ou jogos antigos com falhas gráficas graves no DXVK.',
      warning: 'Desempenho muito inferior ao DXVK/VKD3D-Proton em jogos modernos; use apenas em títulos clássicos ou diagnóstico.',
    },
    protonNoD3d11: {
      title: 'Desativar Direct3D 11 (PROTON_NO_D3D11)',
      whatItDoes:
        'Oculta a d3d11.dll para forçar jogos híbridos (DX9/DX11) a usarem Direct3D 9 ou outro renderizador alternativo automaticamente.',
      flag: 'PROTON_NO_D3D11=1',
      whenToUse: 'Útil em jogos antigos que travam ou têm stuttering severo no caminho DX11 experimental e oferecem DX9 estável.',
    },
    noEsync: {
      title: 'Desativar Esync (Troubleshooting)',
      whatItDoes:
        'Opções de diagnóstico para jogos muito antigos que travam ou apresentam física acelerada devido às sincronizações modernas do Wine.',
      flag: 'PROTON_NO_ESYNC=1',
      whenToUse: 'Use apenas para diagnosticar ou contornar travamentos, deadlocks ou física quebrada em jogos clássicos.',
    },
    noFsync: {
      title: 'Desativar Fsync (Troubleshooting)',
      whatItDoes:
        'Opções de diagnóstico para jogos muito antigos que travam ou apresentam física acelerada devido às sincronizações modernas do Wine.',
      flag: 'PROTON_NO_FSYNC=1',
      whenToUse: 'Use apenas em troubleshooting de jogos antigos que falham ou dessincronizam com futex/fsync.',
    },
    protonLog: {
      title: 'Gerar Log de Diagnóstico do Proton',
      whatItDoes:
        'Salva um arquivo de log detalhado (steam-<ID>.log) na sua pasta pessoal (/home) com informações de erro, carregamento de DLLs e drivers. Desative após diagnosticar.',
      flag: 'PROTON_LOG=1',
      whenToUse: 'Ative temporariamente quando um jogo não abrir ou fechar sozinho para investigar erros de DLL/Vulkan.',
      warning: 'Gera arquivos grandes em /home e pode causar leve impacto de I/O; desligue após investigar o problema.',
    },

    // Seção C: Utilitários de Performance e Monitoramento
    gamemode: {
      title: 'GameMode (gamemoderun)',
      whatItDoes:
        'Ativa o daemon Feral GameMode durante o jogo, ajustando o governador da CPU para desempenho máximo, prioridades de I/O e impedindo a suspensão da tela.',
      flag: 'gamemoderun',
      whenToUse: 'Útil na maioria dos jogos no desktop Linux para garantir perfil de performance da CPU e evitar descanso de tela.',
    },
    mangohud: {
      title: 'MangoHud (mangohud)',
      whatItDoes:
        'Ativa a sobreposição externa MangoHud para monitorar FPS, frametime, uso de CPU/GPU e temperaturas. Evite usar junto com PROTON_HUD ou Gamescope --mangoapp.',
      flag: 'mangohud',
      whenToUse: 'Use fora do Gamescope e do PROTON_HUD. Dentro do Gamescope, dê preferência à flag --mangoapp.',
      warning: 'Evite combinar com PROTON_HUD (dois HUDs) ou com Gamescope --mangoapp.',
    },
    obsVkCapture: {
      title: 'Captura OBS Vulkan (OBS_VKCAPTURE)',
      whatItDoes:
        'Habilita a camada obs-vkcapture no Vulkan para que o OBS Studio capture o jogo diretamente com baixo overhead no Wayland e no Gamescope.',
      flag: 'OBS_VKCAPTURE=1',
      whenToUse: 'Ative ao gravar ou transmitir jogos pelo plugin Game Capture (obs-vkcapture) do OBS Studio.',
    },
    dxvkFrameRate: {
      title: 'Limitar FPS via DXVK (DirectX 8 / 9 / 10 / 11)',
      whatItDoes:
        'Limita a taxa de quadros diretamente na camada DXVK para jogos DirectX 8/9/10/11 com excelente estabilidade de frametime. Para DirectX 12, use VKD3D_FRAME_RATE abaixo.',
      flag: 'DXVK_FRAME_RATE=<número> (ex: 60, 120, 144, 175)',
      whenToUse: 'Ideal em títulos DX9/10/11 para travar o FPS ligeiramente abaixo do limite do monitor (ex: 175 em 180Hz) garantindo VRR estável.',
    },
    vkd3dFrameRate: {
      title: 'Limitar FPS via VKD3D-Proton (DirectX 12)',
      whatItDoes:
        'Limita a taxa de quadros diretamente na camada VKD3D-Proton para jogos DirectX 12, oferecendo menor latência e frametime mais firme que limitadores internos.',
      flag: 'VKD3D_FRAME_RATE=<número> (ex: 60, 120, 144, 175)',
      whenToUse: 'Use em jogos DirectX 12 onde DXVK_FRAME_RATE não tem efeito, mantendo o FPS dentro da janela do FreeSync/VRR.',
    },
    unlimitedShaderCache: {
      title: 'Cache de Shaders Sem Limite de Tamanho',
      whatItDoes:
        'Expande o limite de armazenamento de shaders compilados do Mesa para 12 GB, evitando que shaders antigos sejam apagados e causem engasgos (stuttering) novamente.',
      flag: '__GL_SHADER_DISK_CACHE_SKIP_CLEANUP=1 MESA_SHADER_CACHE_MAX_SIZE=12G',
      whenToUse: 'Altamente recomendado para usuários com vários jogos modernos instalados ou títulos pesados de mundo aberto.',
    },

    // Seção D: Gamescope (Micro-compositor Valve)
    gamescopeEnabled: {
      title: 'Ativar Gamescope',
      whatItDoes:
        'Executa o jogo dentro do micro-compositor Wayland da Valve. Permite fazer upscaling/downsampling de resolução, forçar tela cheia sem bordas e controlar taxa de atualização e VRR.',
      flag: 'gamescope [FLAGS_GAMESCOPE] -- %command%',
      whenToUse: 'Ative quando quiser isolar a janela do jogo, aplicar super-amostragem (ex: 1440p -> 1080p), forçar VRR/HDR ou prender o cursor.',
      warning: 'Requer o pacote gamescope instalado no sistema.',
    },
    gamescopeInternalResolution: {
      title: 'Resolução Interna do Jogo (-w e -h)',
      whatItDoes:
        'Define a resolução que o jogo enxerga e renderiza internamente. Colocar um valor maior que o seu monitor (ex: 2560x1440 em tela 1080p) cria super-amostragem (downsampling), aumentando muito a nitidez com FSR 4.',
      flag: '-w <largura> -h <altura>',
      whenToUse: 'Use 2560x1440 para downsampling em monitores 1080p ou uma resolução menor (ex: 1080p) para fazer upscale via Gamescope (-F fsr) para 4K.',
    },
    gamescopeOutputResolution: {
      title: 'Resolução de Saída / Monitor (-W e -H)',
      whatItDoes:
        'Define a resolução real da janela ou do seu monitor onde a imagem final será exibida.',
      flag: '-W <largura> -H <altura>',
      whenToUse: 'Preencha com a resolução nativa do seu monitor (ex: 1920x1080) sempre que definir uma resolução interna diferente ou usar tela cheia.',
    },
    gamescopeRefreshRate: {
      title: 'Taxa de Atualização / Limite de Hz (-r)',
      whatItDoes:
        'Informa ao Gamescope e ao jogo a taxa de atualização máxima em Hz do seu monitor.',
      flag: '-r <valor> (ex: 60, 120, 144, 165, 180, 240)',
      whenToUse: 'Defina exatamente para a taxa máxima suportada pelo seu monitor (ex: 180 Hz) para evitar que o jogo trave em 60 Hz.',
    },
    gamescopeUnfocusedRefreshRate: {
      title: 'Limite de FPS sem Foco (-o)',
      whatItDoes:
        'Limita a taxa de quadros do jogo quando a janela do Gamescope perde o foco (ao dar Alt+Tab), reduzindo uso de GPU, ruído de ventoinhas e energia.',
      flag: '-o <fps> (ex: 15, 30, 60)',
      whenToUse: 'Excelente em jogos pesados para economizar recursos enquanto você alterna para o navegador ou Discord.',
    },
    gamescopeDisplayMode: {
      title: 'Modo de Exibição (-f / -b)',
      whatItDoes:
        '-f força o Gamescope a ocupar a tela inteira de forma exclusiva; -b cria uma janela sem bordas.',
      flag: '-f (Tela Cheia) | -b (Janela sem bordas) | Nenhum',
      whenToUse: 'Prefira -f (Tela Cheia) para menor latência e VRR confiável, ou -b quando alternar janelas frequentemente com Alt+Tab.',
    },
    gamescopeForceWindowsFullscreen: {
      title: 'Forçar Janelas do Jogo em Tela Cheia (--force-windows-fullscreen)',
      whatItDoes:
        'Força janelas internas do jogo a preencherem toda a resolução definida no Gamescope em vez de abrirem em uma janela menor centralizada.',
      flag: '--force-windows-fullscreen',
      whenToUse: 'Útil em jogos antigos, RPGs ou launchers que ignoram tela cheia ou ficam presos em janelas pequenas dentro do Gamescope.',
    },
    gamescopeAdaptiveSync: {
      title: 'Adaptive Sync / FreeSync / VRR (--adaptive-sync)',
      whatItDoes:
        'Habilita taxa de atualização variável (FreeSync / G-Sync / VRR) dentro da sessão do Gamescope para eliminar screen tearing sem adicionar lag.',
      flag: '--adaptive-sync',
      whenToUse: 'Ative sempre que seu monitor e cabo DisplayPort/HDMI suportarem FreeSync/VRR.',
    },
    gamescopeImmediateFlips: {
      title: 'Immediate Flips / Baixa Latência (--immediate-flips)',
      whatItDoes:
        'Permite que o Gamescope envie quadros imediatamente para a tela (sem esperar o próximo ciclo de V-Sync quando necessário), reduzindo o input lag.',
      flag: '--immediate-flips',
      whenToUse: 'Recomendado em jogos de ação/competitivos ou em conjunto com VRR para minimizar o atraso de apresentação.',
    },
    gamescopeHdrEnabled: {
      title: 'HDR no Gamescope (--hdr-enabled)',
      whatItDoes:
        'Ativa o repasse de sinal HDR10 dentro do Gamescope (exige que o sistema operacional já esteja em modo HDR).',
      flag: '--hdr-enabled',
      whenToUse: 'Use em sessões Wayland com HDR ativo no KDE Plasma/GNOME para jogos que suportam HDR nativo ou DXVK HDR.',
    },
    gamescopeHdrItmEnable: {
      title: 'Inverse Tone Mapping / Auto-HDR (--hdr-itm-enable)',
      whatItDoes:
        'Ativa o mapeamento tonal inverso no Gamescope para expandir jogos SDR dinamicamente para um container HDR.',
      flag: '--hdr-itm-enable',
      whenToUse: 'Use junto com --hdr-enabled em jogos sem HDR nativo para realçar brilho e contraste em monitores HDR.',
    },
    gamescopeFilter: {
      title: 'Upscaling Integrado do Gamescope (-F)',
      whatItDoes:
        'Define o filtro espacial usado pelo Gamescope quando a resolução interna (-w/-h) é diferente da resolução do monitor (-W/-H).',
      flag: '-F <linear | nearest | fsr | nis>',
      whenToUse: 'Use fsr ou nis para upscaling mais nítido de resoluções menores, nearest para pixel art e linear para downsampling suave.',
    },
    gamescopeSharpness: {
      title: 'Nitidez do Filtro FSR / NIS (--sharpness)',
      whatItDoes:
        'Ajusta o nível de nitidez aplicado pelos filtros FSR ou NIS do Gamescope, variando de 0 (máxima nitidez) até 20 (mínima nitidez).',
      flag: '--sharpness <0..20>',
      whenToUse: 'Ajuste o nível de detalhe ao fazer upscaling com -F fsr ou -F nis. Valores menores (ex: 0 a 5) deixam a imagem mais nítida.',
    },
    gamescopeForceGrabCursor: {
      title: 'Forçar Captura de Mouse (--force-grab-cursor)',
      whatItDoes:
        'Impede que o cursor do mouse escape para outro monitor durante jogos em primeira ou terceira pessoa.',
      flag: '--force-grab-cursor',
      whenToUse: 'Essencial em setups com dois ou mais monitores caso o mouse saia da janela do jogo ao girar a câmera.',
    },
    gamescopeExposeWayland: {
      title: 'Expor Socket Wayland (--expose-wayland)',
      whatItDoes:
        'Expõe um socket Wayland (xdg-shell) dentro do Gamescope para clientes Wayland nativos e o driver Wayland do Proton se conectarem sem XWayland.',
      flag: '--expose-wayland',
      whenToUse: 'Use ao combinar Gamescope com Wayland nativo no Proton (PROTON_ENABLE_WAYLAND=1) ou jogos Linux nativos em Wayland.',
    },
    gamescopeMangoApp: {
      title: 'Overlay MangoApp Integrado (--mangoapp)',
      whatItDoes:
        'Renderiza o MangoHud diretamente como camada interna de composição do Gamescope em vez de injetar pelo wrapper externo mangohud.',
      flag: '--mangoapp',
      whenToUse: 'Forma recomendada e mais estável de usar MangoHud dentro do Gamescope.',
      warning: 'Não combine --mangoapp com o wrapper externo mangohud ou com PROTON_HUD ao mesmo tempo.',
    },
    gamescopeRt: {
      title: 'Prioridade Real-Time (--rt)',
      whatItDoes:
        'Solicita prioridade de agendamento em tempo real na CPU para a thread do compositor Gamescope, reduzindo engasgos sob carga pesada.',
      flag: '--rt',
      whenToUse: 'Útil se tarefas em segundo plano causarem micro-stuttering dentro do Gamescope.',
      warning: 'Requer RTKit ou limites rtprio configurados no sistema Linux; caso contrário o Gamescope emite aviso de permissão e ignora.',
    },

    // Extras
    extraArgs: {
      title: 'Argumentos Extras do Jogo (após %command%)',
      whatItDoes:
        'Preserva e anexa parâmetros passados diretamente para o executável do jogo após o token %command%, sem interferência dos wrappers ou variáveis de ambiente.',
      flag: '%command% <argumentos extras>',
      whenToUse: 'Use para flags próprias da engine do jogo (ex: -dx11, -dx12, +fps_max 0, -novid, -windowed).',
    },
    customPrefixArgs: {
      title: 'Argumentos de Prefixo Personalizados (antes do %command%)',
      whatItDoes:
        'Preserva variáveis de ambiente ou wrappers manuais que já existiam antes do %command% e não fazem parte dos controles visuais do plugin.',
      flag: '<variáveis/wrappers extras> ... %command%',
      whenToUse: 'Mantido automaticamente ao importar Launch Options existentes para não apagar ajustes manuais avançados.',
    },
  },
};

export const OPTION_HELP: Record<HelpKey, HelpEntry> = OPTION_HELP_BY_LANG.en;

export function getOptionHelp(lang: UiLanguage = 'en'): Record<HelpKey, HelpEntry> {
  return OPTION_HELP_BY_LANG[lang];
}
