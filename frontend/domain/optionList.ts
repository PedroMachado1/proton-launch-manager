import { getOptionHelp, getSectionsMeta, type HelpKey } from './catalog';
import { resolveEffectiveOptiscalerMode } from './commandBuilder';
import { getUiStrings } from './i18n';
import type { LaunchOptionsConfig, OptionSectionId, UiLanguage } from './types';

export type OptionDescriptorSection = OptionSectionId | 'extras';
export type CategoryFilterId = 'all' | 'active' | OptionDescriptorSection;

export interface ActiveCheckContext {
  options: LaunchOptionsConfig;
  extraArgs: string;
  customPrefixArgs: string;
}

export interface OptionDescriptor {
  key: HelpKey;
  section: OptionDescriptorSection;
  sub?: boolean;
  requiresGamescope?: boolean;
  requiresOptiscaler?: boolean;
  requiresParent?: (options: LaunchOptionsConfig) => boolean;
  isActive: (ctx: ActiveCheckContext) => boolean;
  getTitle: (lang: UiLanguage) => string;
  getFlagHint: (lang: UiLanguage) => string;
}

export interface FilteredOptionItem {
  descriptor: OptionDescriptor;
  active: boolean;
  lockedByGamescope: boolean;
  lockedByOptiscaler: boolean;
}

export interface FilterOptionsParams {
  options: LaunchOptionsConfig;
  extraArgs?: string;
  customPrefixArgs?: string;
  category: CategoryFilterId;
  query: string;
  lang: UiLanguage;
  isGlobalView: boolean;
}

type StringOptionKey = {
  [K in keyof ReturnType<typeof getUiStrings>['modal']['options']]: ReturnType<
    typeof getUiStrings
  >['modal']['options'][K] extends string
    ? K
    : never;
}[keyof ReturnType<typeof getUiStrings>['modal']['options']];

type ObjectOptionKey = {
  [K in keyof ReturnType<typeof getUiStrings>['modal']['options']]: ReturnType<
    typeof getUiStrings
  >['modal']['options'][K] extends { title: string; flagHint: string }
    ? K
    : never;
}[keyof ReturnType<typeof getUiStrings>['modal']['options']];

function hasPositiveInt(value: string): boolean {
  const trimmed = value.trim();
  if (!/^\d+$/.test(trimmed)) return false;
  const num = Number(trimmed);
  return Number.isSafeInteger(num) && num > 0;
}

function hasBoundedInt(value: string, min: number, max: number): boolean {
  const trimmed = value.trim();
  if (!/^\d+$/.test(trimmed)) return false;
  const num = Number(trimmed);
  return Number.isSafeInteger(num) && num >= min && num <= max;
}

function normalizeSearchText(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

function simpleDesc(
  key: StringOptionKey & HelpKey,
  section: OptionDescriptorSection,
  staticFlagHint: string,
  isActive: (ctx: ActiveCheckContext) => boolean,
  extra?: Partial<
    Pick<OptionDescriptor, 'sub' | 'requiresGamescope' | 'requiresOptiscaler' | 'requiresParent'>
  >,
): OptionDescriptor {
  return {
    key,
    section,
    ...extra,
    isActive,
    getTitle: (lang) => getUiStrings(lang).modal.options[key],
    getFlagHint: () => staticFlagHint,
  };
}

function richDesc(
  key: ObjectOptionKey & HelpKey,
  section: OptionDescriptorSection,
  isActive: (ctx: ActiveCheckContext) => boolean,
  extra?: Partial<
    Pick<OptionDescriptor, 'sub' | 'requiresGamescope' | 'requiresOptiscaler' | 'requiresParent'>
  >,
): OptionDescriptor {
  return {
    key,
    section,
    ...extra,
    isActive,
    getTitle: (lang) => getUiStrings(lang).modal.options[key].title,
    getFlagHint: (lang) => getUiStrings(lang).modal.options[key].flagHint,
  };
}

export const OPTION_DESCRIPTORS: readonly OptionDescriptor[] = [
  // Proton Wineland (Salkim)
  simpleDesc('protonRadv', 'salkim', 'PROTON_RADV=1', (c) => c.options.protonRadv),
  richDesc('protonHudLevel', 'salkim', (c) => c.options.protonHudLevel !== ''),
  simpleDesc(
    'protonHudHide',
    'salkim',
    ',hide',
    (c) => Boolean(c.options.protonHudLevel) && c.options.protonHudHide,
    { sub: true, requiresParent: (o) => o.protonHudLevel !== '' },
  ),
  simpleDesc(
    'protonHudGraphs',
    'salkim',
    ',fps.graph,latency.queue.graph,latency.display.graph',
    (c) => Boolean(c.options.protonHudLevel) && c.options.protonHudGraphs,
    { sub: true, requiresParent: (o) => o.protonHudLevel !== '' },
  ),
  simpleDesc('protonDxvkLowLatency', 'salkim', 'PROTON_DXVK_LOWLATENCY=1', (c) => c.options.protonDxvkLowLatency),
  richDesc('waylandPrimaryMonitor', 'salkim', (c) => c.options.waylandPrimaryMonitor.trim().length > 0),
  simpleDesc('disableWayland', 'salkim', 'PROTON_ENABLE_WAYLAND=0', (c) => c.options.disableWayland),
  simpleDesc('disablePipewire', 'salkim', 'PROTON_USE_PIPEWIRE=0', (c) => c.options.disablePipewire),

  // OptiScaler, FrameGen & Upscaling
  richDesc(
    'protonUseOptiscaler',
    'optiscaler',
    (c) => resolveEffectiveOptiscalerMode(c.options) !== '',
  ),
  richDesc('optiscalerUpscaler', 'optiscaler', (c) => c.options.optiscalerUpscaler !== '', {
    sub: true,
    requiresOptiscaler: true,
  }),
  richDesc('optiscalerFgInput', 'optiscaler', (c) => c.options.optiscalerFgInput !== '', {
    sub: true,
    requiresOptiscaler: true,
  }),
  richDesc('optiscalerFgOutput', 'optiscaler', (c) => c.options.optiscalerFgOutput !== '', {
    sub: true,
    requiresOptiscaler: true,
    requiresParent: (o) => o.optiscalerFgInput !== '' && o.optiscalerFgInput !== 'NvngxFG',
  }),
  simpleDesc(
    'optiscalerFgEnabled',
    'optiscaler',
    'FrameGen.Enabled=true',
    (c) => c.options.optiscalerFgEnabled,
    {
      sub: true,
      requiresOptiscaler: true,
      requiresParent: (o) => o.optiscalerFgInput !== '' && o.optiscalerFgInput !== 'NvngxFG',
    },
  ),
  simpleDesc(
    'optiscalerHudFix',
    'optiscaler',
    'OptiFG.HUDFix=true',
    (c) => c.options.optiscalerHudFix,
    {
      sub: true,
      requiresOptiscaler: true,
      requiresParent: (o) => o.optiscalerFgInput === 'Upscaler',
    },
  ),
  richDesc(
    'optiscalerDisableHudless',
    'optiscaler',
    (c) => c.options.optiscalerDisableHudless !== '',
    {
      sub: true,
      requiresOptiscaler: true,
      requiresParent: (o) => o.optiscalerFgInput !== '' || o.protonUseAnrFg,
    },
  ),
  simpleDesc(
    'optiscalerShowFps',
    'optiscaler',
    'Menu.ShowFps=true',
    (c) => c.options.optiscalerShowFps,
    { sub: true, requiresOptiscaler: true },
  ),
  simpleDesc(
    'optiscalerDisableOverlay',
    'optiscaler',
    'Menu.OverlayMenu=false',
    (c) => c.options.optiscalerDisableOverlay,
    { sub: true, requiresOptiscaler: true },
  ),
  richDesc(
    'optiscalerExtraConfig',
    'optiscaler',
    (c) => c.options.optiscalerExtraConfig.trim().length > 0,
    { sub: true, requiresOptiscaler: true },
  ),
  simpleDesc(
    'protonUseAnrFg',
    'optiscaler',
    'PROTON_OPTISCALER_CONFIG=... (Apex Neural Rendering FG)',
    (c) => c.options.protonUseAnrFg,
  ),
  simpleDesc(
    'protonUpscalerUpgrade',
    'optiscaler',
    'PROTON_UPSCALER_UPGRADE=1',
    (c) => c.options.protonUpscalerUpgrade,
  ),
  simpleDesc(
    'protonUpscalerInfo',
    'optiscaler',
    'PROTON_UPSCALER_INFO=1',
    (c) => c.options.protonUpscalerInfo,
  ),
  simpleDesc(
    'protonFsr4Upgrade',
    'optiscaler',
    'PROTON_FSR4_UPGRADE=1',
    (c) => c.options.protonFsr4Upgrade && !c.options.protonFsr4Rdna3Upgrade,
  ),
  simpleDesc(
    'protonFsr4Rdna3Upgrade',
    'optiscaler',
    'PROTON_FSR4_RDNA3_UPGRADE=1',
    (c) => c.options.protonFsr4Rdna3Upgrade,
  ),
  simpleDesc(
    'protonMlfgUpgrade',
    'optiscaler',
    'PROTON_MLFG_UPGRADE=1',
    (c) => c.options.protonMlfgUpgrade,
  ),
  simpleDesc(
    'protonXessUpgrade',
    'optiscaler',
    'PROTON_XESS_UPGRADE=1',
    (c) => c.options.protonXessUpgrade,
  ),
  simpleDesc(
    'protonEnableNvapi',
    'optiscaler',
    'PROTON_ENABLE_NVAPI=1',
    (c) => c.options.protonEnableNvapi,
  ),
  simpleDesc(
    'protonDlssUpgrade',
    'optiscaler',
    'PROTON_DLSS_UPGRADE=1',
    (c) => c.options.protonDlssUpgrade,
  ),
  simpleDesc(
    'protonEnableNgxUpdater',
    'optiscaler',
    'PROTON_ENABLE_NGX_UPDATER=1',
    (c) => c.options.protonEnableNgxUpdater,
  ),
  simpleDesc(
    'protonDlssIndicator',
    'optiscaler',
    'PROTON_DLSS_INDICATOR=1',
    (c) => c.options.protonDlssIndicator,
  ),

  // Official Proton / GE-Proton & Compatibility
  simpleDesc('protonHideNvidiaGpu', 'proton', 'PROTON_HIDE_NVIDIA_GPU=1', (c) => c.options.protonHideNvidiaGpu),
  simpleDesc(
    'enableWayland',
    'proton',
    'PROTON_ENABLE_WAYLAND=1',
    (c) => c.options.enableWayland && !c.options.disableWayland,
  ),
  simpleDesc('enableHdr', 'proton', 'PROTON_ENABLE_HDR=1', (c) => c.options.enableHdr),
  simpleDesc('dxvkHdr', 'proton', 'DXVK_HDR=1', (c) => c.options.dxvkHdr),
  simpleDesc('enableHdrWsi', 'proton', 'ENABLE_HDR_WSI=1', (c) => c.options.enableHdrWsi),
  simpleDesc('useNtsync', 'proton', 'PROTON_USE_NTSYNC=1', (c) => c.options.useNtsync),
  simpleDesc('protonUseWow64', 'proton', 'PROTON_USE_WOW64=1', (c) => c.options.protonUseWow64),
  simpleDesc('protonLocalShaderCache', 'proton', 'PROTON_LOCAL_SHADER_CACHE=1', (c) => c.options.protonLocalShaderCache),
  simpleDesc('protonUseWined3d', 'proton', 'PROTON_USE_WINED3D=1', (c) => c.options.protonUseWined3d),
  simpleDesc('protonNoD3d11', 'proton', 'PROTON_NO_D3D11=1', (c) => c.options.protonNoD3d11),
  simpleDesc('noEsync', 'proton', 'PROTON_NO_ESYNC=1', (c) => c.options.noEsync),
  simpleDesc('noFsync', 'proton', 'PROTON_NO_FSYNC=1', (c) => c.options.noFsync),
  simpleDesc('protonLog', 'proton', 'PROTON_LOG=1', (c) => c.options.protonLog),

  // Performance & Monitoring Utilities
  simpleDesc('gamemode', 'performance', 'gamemoderun', (c) => c.options.gamemode),
  simpleDesc('mangohud', 'performance', 'mangohud', (c) => c.options.mangohud),
  simpleDesc('obsVkCapture', 'performance', 'OBS_VKCAPTURE=1', (c) => c.options.obsVkCapture),
  simpleDesc(
    'unlimitedShaderCache',
    'performance',
    '__GL_SHADER_DISK_CACHE_SKIP_CLEANUP=1 MESA_SHADER_CACHE_MAX_SIZE=12G',
    (c) => c.options.unlimitedShaderCache,
  ),
  richDesc('dxvkFrameRate', 'performance', (c) => hasPositiveInt(c.options.dxvkFrameRate)),
  richDesc('vkd3dFrameRate', 'performance', (c) => hasPositiveInt(c.options.vkd3dFrameRate)),

  // Gamescope
  simpleDesc('gamescopeEnabled', 'gamescope', 'gamescope ... -- %command%', (c) => c.options.gamescopeEnabled),
  richDesc(
    'gamescopeInternalResolution',
    'gamescope',
    (c) => hasPositiveInt(c.options.gamescopeInternalWidth) || hasPositiveInt(c.options.gamescopeInternalHeight),
    { requiresGamescope: true },
  ),
  richDesc(
    'gamescopeOutputResolution',
    'gamescope',
    (c) => hasPositiveInt(c.options.gamescopeOutputWidth) || hasPositiveInt(c.options.gamescopeOutputHeight),
    { requiresGamescope: true },
  ),
  richDesc('gamescopeRefreshRate', 'gamescope', (c) => hasPositiveInt(c.options.gamescopeRefreshRate), {
    requiresGamescope: true,
  }),
  richDesc(
    'gamescopeUnfocusedRefreshRate',
    'gamescope',
    (c) => hasPositiveInt(c.options.gamescopeUnfocusedRefreshRate),
    { requiresGamescope: true },
  ),
  simpleDesc('gamescopeDisplayMode', 'gamescope', '-f | -b', (c) => c.options.gamescopeDisplayMode !== '', {
    requiresGamescope: true,
  }),
  simpleDesc(
    'gamescopeForceWindowsFullscreen',
    'gamescope',
    '--force-windows-fullscreen',
    (c) => c.options.gamescopeForceWindowsFullscreen,
    { requiresGamescope: true },
  ),
  simpleDesc('gamescopeFilter', 'gamescope', '-F <linear|nearest|fsr|nis>', (c) => c.options.gamescopeFilter !== '', {
    requiresGamescope: true,
  }),
  richDesc('gamescopeSharpness', 'gamescope', (c) => hasBoundedInt(c.options.gamescopeSharpness, 0, 20), {
    sub: true,
    requiresGamescope: true,
    requiresParent: (o) =>
      o.gamescopeFilter === 'fsr' || o.gamescopeFilter === 'nis' || o.gamescopeSharpness !== '',
  }),
  simpleDesc('gamescopeAdaptiveSync', 'gamescope', '--adaptive-sync', (c) => c.options.gamescopeAdaptiveSync, {
    requiresGamescope: true,
  }),
  simpleDesc('gamescopeImmediateFlips', 'gamescope', '--immediate-flips', (c) => c.options.gamescopeImmediateFlips, {
    requiresGamescope: true,
  }),
  simpleDesc('gamescopeHdrEnabled', 'gamescope', '--hdr-enabled', (c) => c.options.gamescopeHdrEnabled, {
    requiresGamescope: true,
  }),
  simpleDesc('gamescopeHdrItmEnable', 'gamescope', '--hdr-itm-enable', (c) => c.options.gamescopeHdrItmEnable, {
    sub: true,
    requiresGamescope: true,
    requiresParent: (o) => o.gamescopeHdrEnabled || o.gamescopeHdrItmEnable,
  }),
  simpleDesc('gamescopeForceGrabCursor', 'gamescope', '--force-grab-cursor', (c) => c.options.gamescopeForceGrabCursor, {
    requiresGamescope: true,
  }),
  simpleDesc('gamescopeExposeWayland', 'gamescope', '--expose-wayland', (c) => c.options.gamescopeExposeWayland, {
    requiresGamescope: true,
  }),
  simpleDesc('gamescopeMangoApp', 'gamescope', '--mangoapp', (c) => c.options.gamescopeMangoApp, {
    requiresGamescope: true,
  }),
  simpleDesc('gamescopeRt', 'gamescope', '--rt', (c) => c.options.gamescopeRt, { requiresGamescope: true }),

  // Mods & DLL Overrides
  richDesc('wineDllOverrides', 'mods', (c) => c.options.wineDllOverrides.trim().length > 0),

  // Extra Arguments (per-game only)
  richDesc('extraArgs', 'extras', (c) => c.extraArgs.trim().length > 0),
  richDesc('customPrefixArgs', 'extras', (c) => c.customPrefixArgs.trim().length > 0),
];

function getSectionSearchLabel(section: OptionDescriptorSection, lang: UiLanguage): string {
  if (section === 'extras') {
    const m = getUiStrings(lang).modal;
    return `${m.extrasTabTitle} ${m.extrasPane.title}`;
  }
  const meta = getSectionsMeta(lang).find((s) => s.id === section);
  return meta ? `${meta.shortTitle} ${meta.title}` : section;
}

function matchesSearchTokens(
  descriptor: OptionDescriptor,
  tokens: readonly string[],
  lang: UiLanguage,
): boolean {
  if (tokens.length === 0) return true;
  const help = getOptionHelp(lang)[descriptor.key];
  const haystack = normalizeSearchText(
    [
      descriptor.getTitle(lang),
      descriptor.getFlagHint(lang),
      help.title,
      help.flag,
      help.whatItDoes,
      help.whenToUse,
      help.warning ?? '',
      getSectionSearchLabel(descriptor.section, lang),
    ].join(' '),
  );
  return tokens.every((token) => haystack.includes(token));
}

function isEffectiveActive(descriptor: OptionDescriptor, ctx: ActiveCheckContext): boolean {
  if (descriptor.requiresGamescope && !ctx.options.gamescopeEnabled) {
    return false;
  }
  if (descriptor.requiresOptiscaler && resolveEffectiveOptiscalerMode(ctx.options) === '') {
    return false;
  }
  if (descriptor.requiresParent && !descriptor.requiresParent(ctx.options)) {
    return false;
  }
  return descriptor.isActive(ctx);
}

export function filterOptionDescriptors(params: FilterOptionsParams): FilteredOptionItem[] {
  const {
    options,
    extraArgs = '',
    customPrefixArgs = '',
    category,
    query,
    lang,
    isGlobalView,
  } = params;

  const ctx: ActiveCheckContext = { options, extraArgs, customPrefixArgs };
  const tokens = normalizeSearchText(query).split(/\s+/).filter(Boolean);
  const hasQuery = tokens.length > 0;
  const optiscalerActive = resolveEffectiveOptiscalerMode(options) !== '';

  const result: FilteredOptionItem[] = [];
  let hasLockedGamescopeMatch = false;
  let hasGamescopeRoot = false;
  let hasLockedOptiscalerMatch = false;
  let hasOptiscalerRoot = false;

  for (const descriptor of OPTION_DESCRIPTORS) {
    if (isGlobalView && descriptor.section === 'extras') continue;
    if (descriptor.requiresParent && !descriptor.requiresParent(options)) continue;

    if (category !== 'all' && category !== 'active' && descriptor.section !== category) {
      continue;
    }

    const lockedByGamescope = Boolean(descriptor.requiresGamescope && !options.gamescopeEnabled);
    if (lockedByGamescope && !hasQuery) {
      continue;
    }

    const lockedByOptiscaler = Boolean(descriptor.requiresOptiscaler && !optiscalerActive);
    if (lockedByOptiscaler && !hasQuery) {
      continue;
    }

    const active = isEffectiveActive(descriptor, ctx);
    if (category === 'active' && !active) {
      continue;
    }

    if (!matchesSearchTokens(descriptor, tokens, lang)) {
      continue;
    }

    if (descriptor.key === 'gamescopeEnabled') {
      hasGamescopeRoot = true;
    }
    if (lockedByGamescope) {
      hasLockedGamescopeMatch = true;
    }
    if (descriptor.key === 'protonUseOptiscaler') {
      hasOptiscalerRoot = true;
    }
    if (lockedByOptiscaler) {
      hasLockedOptiscalerMatch = true;
    }

    result.push({
      descriptor,
      active,
      lockedByGamescope,
      lockedByOptiscaler,
    });
  }

  // Surface Enable Gamescope right before matching locked Gamescope sub-options during search.
  if (hasQuery && hasLockedGamescopeMatch && !hasGamescopeRoot && category !== 'active') {
    const gamescopeRoot = OPTION_DESCRIPTORS.find((d) => d.key === 'gamescopeEnabled');
    if (gamescopeRoot) {
      const insertAt = result.findIndex((item) => item.descriptor.section === 'gamescope');
      const rootItem: FilteredOptionItem = {
        descriptor: gamescopeRoot,
        active: options.gamescopeEnabled,
        lockedByGamescope: false,
        lockedByOptiscaler: false,
      };
      if (insertAt >= 0) {
        result.splice(insertAt, 0, rootItem);
      } else {
        result.push(rootItem);
      }
    }
  }

  // Surface Automatic OptiScaler right before matching locked OptiScaler sub-options during search.
  if (hasQuery && hasLockedOptiscalerMatch && !hasOptiscalerRoot && category !== 'active') {
    const optiscalerRoot = OPTION_DESCRIPTORS.find((d) => d.key === 'protonUseOptiscaler');
    if (optiscalerRoot) {
      const insertAt = result.findIndex((item) => item.descriptor.section === 'optiscaler');
      const rootItem: FilteredOptionItem = {
        descriptor: optiscalerRoot,
        active: optiscalerActive,
        lockedByGamescope: false,
        lockedByOptiscaler: false,
      };
      if (insertAt >= 0) {
        result.splice(insertAt, 0, rootItem);
      } else {
        result.push(rootItem);
      }
    }
  }

  return result;
}

export function countActiveBySection(
  options: LaunchOptionsConfig,
  extraArgs: string,
  customPrefixArgs: string,
  isGlobalView: boolean,
): Record<OptionDescriptorSection, number> {
  const ctx: ActiveCheckContext = { options, extraArgs, customPrefixArgs };
  const counts: Record<OptionDescriptorSection, number> = {
    salkim: 0,
    optiscaler: 0,
    proton: 0,
    performance: 0,
    gamescope: 0,
    mods: 0,
    extras: 0,
  };
  for (const descriptor of OPTION_DESCRIPTORS) {
    if (isGlobalView && descriptor.section === 'extras') continue;
    if (isEffectiveActive(descriptor, ctx)) {
      counts[descriptor.section]++;
    }
  }
  return counts;
}

export function countActiveDescriptors(
  options: LaunchOptionsConfig,
  extraArgs: string,
  customPrefixArgs: string,
  isGlobalView: boolean,
): number {
  const counts = countActiveBySection(options, extraArgs, customPrefixArgs, isGlobalView);
  return (
    counts.salkim +
    counts.optiscaler +
    counts.proton +
    counts.performance +
    counts.gamescope +
    counts.mods +
    counts.extras
  );
}
