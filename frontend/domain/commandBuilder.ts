import { tokenizeShellCommand } from './commandParser';
import {
  createDefaultLaunchOptions,
  type CommandExtras,
  type LaunchOptionsConfig,
  type OptionSectionId,
} from './types';

function sanitizeSingleLine(value: string): string {
  return value.replace(/[\r\n]+/g, ' ').trim();
}

export function formatEnvValue(raw: string): string {
  const cleaned = sanitizeSingleLine(raw);
  if (!cleaned) return '';
  if (/^[A-Za-z0-9_.:/@+-]+$/.test(cleaned)) {
    return cleaned;
  }
  const escaped = cleaned.replace(/([\\"`$])/g, '\\$1');
  return `"${escaped}"`;
}

const ANR_CONFIG_KEYS = new Set([
  'framegen.fginput',
  'framegen.fgnvngxreplacement',
  'framegen.disablehudless',
]);

function mergeCustomOptiscalerConfig(customPrefix: string): {
  remainingCustomPrefix: string;
  extraEntries: string[];
} {
  if (!customPrefix) {
    return { remainingCustomPrefix: '', extraEntries: [] };
  }
  const tokens = tokenizeShellCommand(customPrefix);
  const remaining: string[] = [];
  const extraEntries: string[] = [];

  for (const tok of tokens) {
    const val = tok.value;
    if (val.startsWith('PROTON_OPTISCALER_CONFIG=')) {
      const cfg = val.slice('PROTON_OPTISCALER_CONFIG='.length);
      for (const entry of cfg.split(';').map((part) => part.trim()).filter(Boolean)) {
        const eqIdx = entry.indexOf('=');
        const keyLower = eqIdx > 0 ? entry.slice(0, eqIdx).trim().toLowerCase() : '';
        if (!ANR_CONFIG_KEYS.has(keyLower)) {
          extraEntries.push(entry);
        }
      }
    } else {
      remaining.push(tok.raw);
    }
  }

  return {
    remainingCustomPrefix: remaining.join(' '),
    extraEntries,
  };
}

function parsePositiveIntString(value: string): string | null {
  const trimmed = sanitizeSingleLine(value);
  if (!/^\d+$/.test(trimmed)) return null;
  const num = Number(trimmed);
  if (!Number.isSafeInteger(num) || num <= 0) return null;
  return String(num);
}

function parseBoundedIntString(value: string, min: number, max: number): string | null {
  const trimmed = sanitizeSingleLine(value);
  if (!/^\d+$/.test(trimmed)) return null;
  const num = Number(trimmed);
  if (!Number.isSafeInteger(num) || num < min || num > max) return null;
  return String(num);
}

export function hasDllOverridePreset(current: string, preset: string): boolean {
  const target = sanitizeSingleLine(preset).toLowerCase();
  if (!target) return false;
  return sanitizeSingleLine(current)
    .split(';')
    .map((part) => part.trim().toLowerCase())
    .filter(Boolean)
    .includes(target);
}

export function toggleDllOverridePreset(current: string, preset: string): string {
  const cleanPreset = sanitizeSingleLine(preset);
  if (!cleanPreset) return sanitizeSingleLine(current);
  const target = cleanPreset.toLowerCase();
  const parts = sanitizeSingleLine(current)
    .split(';')
    .map((part) => part.trim())
    .filter(Boolean);

  const exists = parts.some((part) => part.toLowerCase() === target);
  const nextParts = exists
    ? parts.filter((part) => part.toLowerCase() !== target)
    : [...parts, cleanPreset];

  return nextParts.join(';');
}

export function buildProtonHudValue(options: LaunchOptionsConfig): string | null {
  if (!options.protonHudLevel) return null;
  const parts: string[] = [options.protonHudLevel];
  if (options.protonHudHide) {
    parts.push('hide');
  }
  if (options.protonHudGraphs) {
    parts.push('fps.graph', 'latency.queue.graph', 'latency.display.graph');
  }
  return parts.join(',');
}

export const ANR_OPTISCALER_CONFIG =
  'FrameGen.FGInput=nvngxfg;FrameGen.FGNvngxReplacement=Apex Neural Rendering FG;FrameGen.DisableHudless=false';

export function buildEnvTokens(options: LaunchOptionsConfig): string[] {
  const tokens: string[] = [];

  // Seção A: Proton Wineland (Salkim)
  if (options.protonUpscalerUpgrade) tokens.push('PROTON_UPSCALER_UPGRADE=1');
  if (options.protonUpscalerInfo) tokens.push('PROTON_UPSCALER_INFO=1');
  if (options.protonRadv) tokens.push('PROTON_RADV=1');

  const hudValue = buildProtonHudValue(options);
  if (hudValue) {
    tokens.push(`PROTON_HUD=${hudValue}`);
  }

  if (options.protonUseAnrFg) {
    tokens.push('PROTON_USE_OPTISCALER=nightly');
    tokens.push(`PROTON_OPTISCALER_CONFIG=${formatEnvValue(ANR_OPTISCALER_CONFIG)}`);
  } else if (options.protonUseOptiscaler) {
    tokens.push(`PROTON_USE_OPTISCALER=${options.protonUseOptiscaler}`);
  }
  if (options.protonDxvkLowLatency) {
    tokens.push('PROTON_DXVK_LOWLATENCY=1');
  }

  const monitor = formatEnvValue(options.waylandPrimaryMonitor);
  if (monitor) {
    tokens.push(`WAYLANDDRV_PRIMARY_MONITOR=${monitor}`);
  }

  if (options.disableWayland) {
    tokens.push('PROTON_ENABLE_WAYLAND=0');
  } else if (options.enableWayland) {
    tokens.push('PROTON_ENABLE_WAYLAND=1');
  }

  if (options.disablePipewire) {
    tokens.push('PROTON_USE_PIPEWIRE=0');
  }

  // Seção B: Proton Oficial / GE-Proton & Compatibilidade Geral
  if (options.protonFsr4Rdna3Upgrade) {
    tokens.push('PROTON_FSR4_RDNA3_UPGRADE=1');
  } else if (options.protonFsr4Upgrade) {
    tokens.push('PROTON_FSR4_UPGRADE=1');
  }
  if (options.protonMlfgUpgrade) tokens.push('PROTON_MLFG_UPGRADE=1');
  if (options.protonXessUpgrade) tokens.push('PROTON_XESS_UPGRADE=1');
  if (options.protonEnableNvapi) tokens.push('PROTON_ENABLE_NVAPI=1');
  if (options.protonDlssUpgrade) tokens.push('PROTON_DLSS_UPGRADE=1');
  if (options.protonEnableNgxUpdater) tokens.push('PROTON_ENABLE_NGX_UPDATER=1');
  if (options.protonDlssIndicator) tokens.push('PROTON_DLSS_INDICATOR=1');
  if (options.protonHideNvidiaGpu) tokens.push('PROTON_HIDE_NVIDIA_GPU=1');
  if (options.enableHdr) tokens.push('PROTON_ENABLE_HDR=1');
  if (options.dxvkHdr) tokens.push('DXVK_HDR=1');
  if (options.enableHdrWsi) tokens.push('ENABLE_HDR_WSI=1');
  if (options.useNtsync) tokens.push('PROTON_USE_NTSYNC=1');
  if (options.protonUseWow64) tokens.push('PROTON_USE_WOW64=1');
  if (options.protonLocalShaderCache) tokens.push('PROTON_LOCAL_SHADER_CACHE=1');

  const dllOverrides = formatEnvValue(options.wineDllOverrides);
  if (dllOverrides) {
    tokens.push(`WINEDLLOVERRIDES=${dllOverrides}`);
  }

  if (options.protonUseWined3d) tokens.push('PROTON_USE_WINED3D=1');
  if (options.protonNoD3d11) tokens.push('PROTON_NO_D3D11=1');
  if (options.noEsync) tokens.push('PROTON_NO_ESYNC=1');
  if (options.noFsync) tokens.push('PROTON_NO_FSYNC=1');
  if (options.protonLog) tokens.push('PROTON_LOG=1');

  // Seção C: Variáveis de performance
  const fpsLimit = parsePositiveIntString(options.dxvkFrameRate);
  if (fpsLimit) {
    tokens.push(`DXVK_FRAME_RATE=${fpsLimit}`);
  }

  const vkd3dFps = parsePositiveIntString(options.vkd3dFrameRate);
  if (vkd3dFps) {
    tokens.push(`VKD3D_FRAME_RATE=${vkd3dFps}`);
  }

  if (options.obsVkCapture) {
    tokens.push('OBS_VKCAPTURE=1');
  }

  if (options.unlimitedShaderCache) {
    tokens.push('__GL_SHADER_DISK_CACHE_SKIP_CLEANUP=1');
    tokens.push('MESA_SHADER_CACHE_MAX_SIZE=12G');
  }

  return tokens;
}

export function buildGamescopeTokens(
  options: LaunchOptionsConfig,
  customGamescopeArgs?: string,
): string[] {
  if (!options.gamescopeEnabled) return [];

  const tokens: string[] = ['gamescope'];

  const iw = parsePositiveIntString(options.gamescopeInternalWidth);
  const ih = parsePositiveIntString(options.gamescopeInternalHeight);
  if (iw) tokens.push('-w', iw);
  if (ih) tokens.push('-h', ih);

  const ow = parsePositiveIntString(options.gamescopeOutputWidth);
  const oh = parsePositiveIntString(options.gamescopeOutputHeight);
  if (ow) tokens.push('-W', ow);
  if (oh) tokens.push('-H', oh);

  const hz = parsePositiveIntString(options.gamescopeRefreshRate);
  if (hz) tokens.push('-r', hz);

  const unfocusedHz = parsePositiveIntString(options.gamescopeUnfocusedRefreshRate);
  if (unfocusedHz) tokens.push('-o', unfocusedHz);

  if (options.gamescopeDisplayMode === 'fullscreen') {
    tokens.push('-f');
  } else if (options.gamescopeDisplayMode === 'borderless') {
    tokens.push('-b');
  }

  if (options.gamescopeForceWindowsFullscreen) tokens.push('--force-windows-fullscreen');
  if (options.gamescopeAdaptiveSync) tokens.push('--adaptive-sync');
  if (options.gamescopeImmediateFlips) tokens.push('--immediate-flips');
  if (options.gamescopeHdrEnabled) tokens.push('--hdr-enabled');
  if (options.gamescopeHdrItmEnable) tokens.push('--hdr-itm-enable');

  if (options.gamescopeFilter) {
    tokens.push('-F', options.gamescopeFilter);
  }

  const sharpness = parseBoundedIntString(options.gamescopeSharpness, 0, 20);
  if (sharpness !== null) {
    tokens.push('--sharpness', sharpness);
  }

  if (options.gamescopeForceGrabCursor) {
    tokens.push('--force-grab-cursor');
  }

  if (options.gamescopeExposeWayland) tokens.push('--expose-wayland');
  if (options.gamescopeMangoApp) tokens.push('--mangoapp');
  if (options.gamescopeRt) tokens.push('--rt');

  const extraGs = sanitizeSingleLine(customGamescopeArgs ?? '');
  if (extraGs) {
    tokens.push(extraGs);
  }

  tokens.push('--');
  return tokens;
}

export function buildLaunchPrefix(
  options: LaunchOptionsConfig,
  extras: CommandExtras = {},
): string {
  const prefixTokens: string[] = [];

  let customPrefix = sanitizeSingleLine(extras.customPrefixArgs ?? '');
  const envTokens = buildEnvTokens(options);

  if (options.protonUseAnrFg && customPrefix) {
    const merged = mergeCustomOptiscalerConfig(customPrefix);
    if (merged.extraEntries.length > 0 || merged.remainingCustomPrefix !== customPrefix) {
      customPrefix = merged.remainingCustomPrefix;
      const mergedCfg = [...merged.extraEntries, ANR_OPTISCALER_CONFIG].join(';');
      const idx = envTokens.findIndex((tok) => tok.startsWith('PROTON_OPTISCALER_CONFIG='));
      if (idx >= 0) {
        envTokens[idx] = `PROTON_OPTISCALER_CONFIG=${formatEnvValue(mergedCfg)}`;
      }
    }
  }

  prefixTokens.push(...envTokens);

  if (customPrefix) {
    prefixTokens.push(customPrefix);
  }

  if (options.gamemode) prefixTokens.push('gamemoderun');
  if (options.mangohud) prefixTokens.push('mangohud');

  prefixTokens.push(...buildGamescopeTokens(options, extras.customGamescopeArgs));

  return prefixTokens.join(' ');
}

export function buildLaunchCommand(
  options: LaunchOptionsConfig,
  extras: CommandExtras = {},
): string {
  const prefix = buildLaunchPrefix(options, extras);
  const extraArgs = sanitizeSingleLine(extras.extraArgs ?? '');

  if (!prefix) {
    return extraArgs;
  }

  if (extraArgs) {
    return `${prefix} %command% ${extraArgs}`;
  }

  return `${prefix} %command%`;
}

export function countActiveOptionsBySection(
  options: LaunchOptionsConfig,
): Record<OptionSectionId, number> {
  let salkim = 0;
  if (options.protonUpscalerUpgrade) salkim++;
  if (options.protonUpscalerInfo) salkim++;
  if (options.protonRadv) salkim++;
  if (options.protonHudLevel) salkim++;
  if (options.protonUseAnrFg || options.protonUseOptiscaler) salkim++;
  if (options.protonUseAnrFg) salkim++;
  if (options.protonDxvkLowLatency) salkim++;
  if (sanitizeSingleLine(options.waylandPrimaryMonitor)) salkim++;
  if (options.disableWayland) salkim++;
  if (options.disablePipewire) salkim++;

  let proton = 0;
  if (options.protonFsr4Rdna3Upgrade) proton++;
  else if (options.protonFsr4Upgrade) proton++;
  if (options.protonMlfgUpgrade) proton++;
  if (options.protonXessUpgrade) proton++;
  if (options.protonEnableNvapi) proton++;
  if (options.protonDlssUpgrade) proton++;
  if (options.protonEnableNgxUpdater) proton++;
  if (options.protonDlssIndicator) proton++;
  if (options.protonHideNvidiaGpu) proton++;
  if (options.enableWayland && !options.disableWayland) proton++;
  if (options.enableHdr) proton++;
  if (options.dxvkHdr) proton++;
  if (options.enableHdrWsi) proton++;
  if (options.useNtsync) proton++;
  if (options.protonUseWow64) proton++;
  if (options.protonLocalShaderCache) proton++;
  if (options.protonUseWined3d) proton++;
  if (options.protonNoD3d11) proton++;
  if (options.noEsync) proton++;
  if (options.noFsync) proton++;
  if (options.protonLog) proton++;

  let performance = 0;
  if (options.gamemode) performance++;
  if (options.mangohud) performance++;
  if (options.obsVkCapture) performance++;
  if (parsePositiveIntString(options.dxvkFrameRate)) performance++;
  if (parsePositiveIntString(options.vkd3dFrameRate)) performance++;
  if (options.unlimitedShaderCache) performance++;

  let gamescope = 0;
  if (options.gamescopeEnabled) gamescope++;

  let mods = 0;
  if (sanitizeSingleLine(options.wineDllOverrides)) mods++;

  return { salkim, proton, performance, gamescope, mods };
}

export function sumSectionCounts(counts: Record<OptionSectionId, number>): number {
  return counts.salkim + counts.proton + counts.performance + counts.gamescope + counts.mods;
}

export function hasAnyActiveOption(options: LaunchOptionsConfig): boolean {
  return sumSectionCounts(countActiveOptionsBySection(options)) > 0;
}

export function resetOptionsPreservingDefaults(): LaunchOptionsConfig {
  return createDefaultLaunchOptions();
}
