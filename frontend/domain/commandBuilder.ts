import {
  createDefaultLaunchOptions,
  type CommandExtras,
  type LaunchOptionsConfig,
  type OptionSectionId,
} from './types';

function sanitizeSingleLine(value: string): string {
  return value.replace(/[\r\n]+/g, ' ').trim();
}

function formatEnvValue(raw: string): string {
  const cleaned = sanitizeSingleLine(raw);
  if (!cleaned) return '';
  if (/^[A-Za-z0-9_.:/@+-]+$/.test(cleaned)) {
    return cleaned;
  }
  const escaped = cleaned.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
  return `"${escaped}"`;
}

function parsePositiveIntString(value: string): string | null {
  const trimmed = sanitizeSingleLine(value);
  if (!/^\d+$/.test(trimmed)) return null;
  const num = Number(trimmed);
  if (!Number.isSafeInteger(num) || num <= 0) return null;
  return String(num);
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

  if (options.protonUseOptiscaler) {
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
  if (options.protonFsr4Upgrade) tokens.push('PROTON_FSR4_UPGRADE=1');
  if (options.protonMlfgUpgrade) tokens.push('PROTON_MLFG_UPGRADE=1');
  if (options.enableHdr) tokens.push('PROTON_ENABLE_HDR=1');
  if (options.useNtsync) tokens.push('PROTON_USE_NTSYNC=1');
  if (options.noEsync) tokens.push('PROTON_NO_ESYNC=1');
  if (options.noFsync) tokens.push('PROTON_NO_FSYNC=1');
  if (options.protonLog) tokens.push('PROTON_LOG=1');

  // Seção C: Variáveis de performance
  const fpsLimit = parsePositiveIntString(options.dxvkFrameRate);
  if (fpsLimit) {
    tokens.push(`DXVK_FRAME_RATE=${fpsLimit}`);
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

  if (options.gamescopeDisplayMode === 'fullscreen') {
    tokens.push('-f');
  } else if (options.gamescopeDisplayMode === 'borderless') {
    tokens.push('-b');
  }

  if (options.gamescopeAdaptiveSync) tokens.push('--adaptive-sync');
  if (options.gamescopeImmediateFlips) tokens.push('--immediate-flips');
  if (options.gamescopeHdrEnabled) tokens.push('--hdr-enabled');

  if (options.gamescopeFilter) {
    tokens.push('-F', options.gamescopeFilter);
  }

  if (options.gamescopeForceGrabCursor) {
    tokens.push('--force-grab-cursor');
  }

  const extraGs = sanitizeSingleLine(customGamescopeArgs ?? '');
  if (extraGs) {
    tokens.push(extraGs);
  }

  tokens.push('--');
  return tokens;
}

export function buildLaunchCommand(
  options: LaunchOptionsConfig,
  extras: CommandExtras = {},
): string {
  const prefixTokens: string[] = [];

  prefixTokens.push(...buildEnvTokens(options));

  const customPrefix = sanitizeSingleLine(extras.customPrefixArgs ?? '');
  if (customPrefix) {
    prefixTokens.push(customPrefix);
  }

  if (options.gamemode) prefixTokens.push('gamemoderun');
  if (options.mangohud) prefixTokens.push('mangohud');

  prefixTokens.push(...buildGamescopeTokens(options, extras.customGamescopeArgs));

  const extraArgs = sanitizeSingleLine(extras.extraArgs ?? '');

  if (prefixTokens.length === 0) {
    return extraArgs;
  }

  if (extraArgs) {
    return `${prefixTokens.join(' ')} %command% ${extraArgs}`;
  }

  return `${prefixTokens.join(' ')} %command%`;
}

export function countActiveOptionsBySection(
  options: LaunchOptionsConfig,
): Record<OptionSectionId, number> {
  let salkim = 0;
  if (options.protonUpscalerUpgrade) salkim++;
  if (options.protonUpscalerInfo) salkim++;
  if (options.protonRadv) salkim++;
  if (options.protonHudLevel) salkim++;
  if (options.protonUseOptiscaler) salkim++;
  if (options.protonDxvkLowLatency) salkim++;
  if (sanitizeSingleLine(options.waylandPrimaryMonitor)) salkim++;
  if (options.disableWayland) salkim++;
  if (options.disablePipewire) salkim++;

  let proton = 0;
  if (options.protonFsr4Upgrade) proton++;
  if (options.protonMlfgUpgrade) proton++;
  if (options.enableWayland) proton++;
  if (options.enableHdr) proton++;
  if (options.useNtsync) proton++;
  if (options.noEsync) proton++;
  if (options.noFsync) proton++;
  if (options.protonLog) proton++;

  let performance = 0;
  if (options.gamemode) performance++;
  if (options.mangohud) performance++;
  if (parsePositiveIntString(options.dxvkFrameRate)) performance++;
  if (options.unlimitedShaderCache) performance++;

  let gamescope = 0;
  if (options.gamescopeEnabled) gamescope++;

  return { salkim, proton, performance, gamescope };
}

export function hasAnyActiveOption(options: LaunchOptionsConfig): boolean {
  const counts = countActiveOptionsBySection(options);
  return (
    counts.salkim > 0 ||
    counts.proton > 0 ||
    counts.performance > 0 ||
    counts.gamescope > 0
  );
}

export function resetOptionsPreservingDefaults(): LaunchOptionsConfig {
  return createDefaultLaunchOptions();
}
