import { RESOLUTION_PRESETS } from './catalog';
import {
  createDefaultLaunchOptions,
  type GamescopeUpscaleFilter,
  type LaunchOptionsConfig,
  type OptiScalerFgInput,
  type OptiScalerFgOutput,
  type OptiScalerMode,
  type OptiScalerUpscaler,
  type ParsedLaunchCommand,
  type ProtonHudLevel,
} from './types';

export interface ShellToken {
  raw: string;
  value: string;
}

export function tokenizeShellCommand(input: string): ShellToken[] {
  const tokens: ShellToken[] = [];
  let i = 0;
  const n = input.length;

  while (i < n) {
    while (i < n && /\s/.test(input[i])) i++;
    if (i >= n) break;

    const start = i;
    let value = '';
    let quote: '"' | "'" | null = null;

    while (i < n) {
      const ch = input[i];
      if (quote) {
        if (ch === quote) {
          quote = null;
          i++;
        } else if (ch === '\\' && quote === '"' && i + 1 < n) {
          value += input[i + 1];
          i += 2;
        } else {
          value += ch;
          i++;
        }
      } else {
        if (/\s/.test(ch)) {
          break;
        }
        if (ch === '"' || ch === "'") {
          quote = ch;
          i++;
        } else if (ch === '\\' && i + 1 < n) {
          value += input[i + 1];
          i += 2;
        } else {
          value += ch;
          i++;
        }
      }
    }

    tokens.push({
      raw: input.slice(start, i),
      value,
    });
  }

  return tokens;
}

function unquoteSimple(value: string): string {
  if (
    (value.startsWith('"') && value.endsWith('"') && value.length >= 2) ||
    (value.startsWith("'") && value.endsWith("'") && value.length >= 2)
  ) {
    return value.slice(1, -1);
  }
  return value;
}

function parseProtonHudToken(value: string, options: LaunchOptionsConfig): boolean {
  const parts = value.split(',').map((p) => p.trim()).filter(Boolean);
  if (parts.length === 0) return false;

  let recognizedLevel: ProtonHudLevel | null = null;
  let hide = false;
  let graphs = false;

  for (const part of parts) {
    if (part === '1' || part === '2' || part === '3' || part === '4' || part === '5') {
      recognizedLevel = part;
    } else if (part === 'hide') {
      hide = true;
    } else if (
      part === 'fps.graph' ||
      part === 'latency.queue.graph' ||
      part === 'latency.display.graph'
    ) {
      graphs = true;
    } else {
      return false;
    }
  }

  if (!recognizedLevel) {
    return false;
  }

  options.protonHudLevel = recognizedLevel;
  if (hide) options.protonHudHide = true;
  if (graphs) options.protonHudGraphs = true;
  return true;
}

const FG_INPUT_MAP: Record<string, OptiScalerFgInput> = {
  upscaler: 'Upscaler',
  nvngxfg: 'NvngxFG',
  dlssg: 'DLSSG',
  fsrfg: 'FSRFG',
  xefg: 'XeFG',
};

const FG_OUTPUT_MAP: Record<string, OptiScalerFgOutput> = {
  fsrfg: 'FSRFG',
  xefg: 'XeFG',
  dlssg: 'DLSSG',
};

const UPSCALER_VALUE_MAP: Record<string, OptiScalerUpscaler> = {
  fsr31: 'fsr31',
  ffx: 'fsr31',
  xess: 'xess',
  dlss: 'dlss',
  fsr22: 'fsr22',
};

interface ParsedOptiscalerToken {
  raw: string;
  matchedManaged: boolean;
  extraEntries: string[];
}

function parseOptiscalerConfig(
  rawValue: string,
  options: LaunchOptionsConfig,
): ParsedOptiscalerToken {
  const entries = rawValue
    .split(';')
    .map((part) => part.trim())
    .filter(Boolean);

  let matchedManaged = false;
  const extraEntries: string[] = [];
  const upscalerSeen = new Map<string, { raw: string; norm: OptiScalerUpscaler | '' }>();
  const upscalerOrder: string[] = [];

  for (const entry of entries) {
    const eqIdx = entry.indexOf('=');
    if (eqIdx <= 0) {
      extraEntries.push(entry);
      continue;
    }
    const key = entry.slice(0, eqIdx).trim();
    const val = entry.slice(eqIdx + 1).trim();
    const keyLower = key.toLowerCase();
    const valLower = val.toLowerCase();

    if (
      keyLower === 'upscalers.dx12upscaler' ||
      keyLower === 'upscalers.vulkanupscaler' ||
      keyLower === 'upscalers.dx11upscaler'
    ) {
      if (!upscalerSeen.has(keyLower)) {
        upscalerOrder.push(keyLower);
      }
      upscalerSeen.set(keyLower, { raw: entry, norm: UPSCALER_VALUE_MAP[valLower] ?? '' });
      continue;
    }

    if (keyLower === 'framegen.fginput') {
      const mapped = FG_INPUT_MAP[valLower];
      if (mapped) {
        options.optiscalerFgInput = mapped;
        matchedManaged = true;
      } else {
        extraEntries.push(entry);
      }
    } else if (keyLower === 'framegen.fgoutput') {
      const mapped = FG_OUTPUT_MAP[valLower];
      if (mapped) {
        options.optiscalerFgOutput = mapped;
        matchedManaged = true;
      } else {
        extraEntries.push(entry);
      }
    } else if (keyLower === 'framegen.fgnvngxreplacement') {
      if (valLower === 'apex neural rendering fg') {
        options.protonUseAnrFg = true;
        matchedManaged = true;
      } else {
        extraEntries.push(entry);
      }
    } else if (keyLower === 'framegen.enabled') {
      if (valLower === 'true') {
        options.optiscalerFgEnabled = true;
        matchedManaged = true;
      } else {
        extraEntries.push(entry);
      }
    } else if (keyLower === 'optifg.hudfix') {
      if (valLower === 'true') {
        options.optiscalerHudFix = true;
        matchedManaged = true;
      } else {
        extraEntries.push(entry);
      }
    } else if (keyLower === 'framegen.disablehudless') {
      if (valLower === 'false' || valLower === 'true') {
        options.optiscalerDisableHudless = valLower;
        matchedManaged = true;
      } else {
        extraEntries.push(entry);
      }
    } else if (keyLower === 'menu.showfps') {
      if (valLower === 'true') {
        options.optiscalerShowFps = true;
        matchedManaged = true;
      } else {
        extraEntries.push(entry);
      }
    } else if (keyLower === 'menu.overlaymenu') {
      if (valLower === 'false') {
        options.optiscalerDisableOverlay = true;
        matchedManaged = true;
      } else {
        extraEntries.push(entry);
      }
    } else {
      extraEntries.push(entry);
    }
  }

  if (upscalerOrder.length > 0) {
    const dx12 = upscalerSeen.get('upscalers.dx12upscaler');
    const vk = upscalerSeen.get('upscalers.vulkanupscaler');
    const dx11 = upscalerSeen.get('upscalers.dx11upscaler');
    if (
      dx12 &&
      vk &&
      dx11 &&
      dx12.norm !== '' &&
      dx12.norm === vk.norm &&
      dx12.norm === dx11.norm
    ) {
      options.optiscalerUpscaler = dx12.norm;
      matchedManaged = true;
    } else {
      for (const k of upscalerOrder) {
        const item = upscalerSeen.get(k);
        if (item) extraEntries.push(item.raw);
      }
    }
  }

  return { raw: '', matchedManaged, extraEntries };
}

const VALID_FILTERS = new Set<GamescopeUpscaleFilter>(['linear', 'nearest', 'fsr', 'nis']);

function parseGamescopeBlock(
  tokens: ShellToken[],
  startIndex: number,
  options: LaunchOptionsConfig,
  customGamescopeTokens: string[],
): number {
  options.gamescopeEnabled = true;
  let i = startIndex + 1;

  while (i < tokens.length) {
    const tok = tokens[i];
    const val = tok.value;

    if (val === '--') {
      return i + 1;
    }

    const eqIdx = val.indexOf('=');
    const flag = eqIdx > 0 ? val.slice(0, eqIdx) : val;
    const inlineArg = eqIdx > 0 ? val.slice(eqIdx + 1) : null;

    const readValue = (): string | null => {
      if (inlineArg !== null) return inlineArg;
      if (i + 1 < tokens.length && tokens[i + 1].value !== '--') {
        i += 1;
        return tokens[i].value;
      }
      return null;
    };

    const isPositiveInt = (raw: string | null): raw is string =>
      raw !== null && /^\d+$/.test(raw) && Number.isSafeInteger(Number(raw)) && Number(raw) > 0;

    if (flag === '-w' || flag === '--nested-width') {
      const arg = readValue();
      if (isPositiveInt(arg)) options.gamescopeInternalWidth = arg;
      else {
        customGamescopeTokens.push(tok.raw);
        if (inlineArg === null && arg !== null) customGamescopeTokens.push(tokens[i].raw);
      }
    } else if (flag === '-h' || flag === '--nested-height') {
      const arg = readValue();
      if (isPositiveInt(arg)) options.gamescopeInternalHeight = arg;
      else {
        customGamescopeTokens.push(tok.raw);
        if (inlineArg === null && arg !== null) customGamescopeTokens.push(tokens[i].raw);
      }
    } else if (flag === '-W' || flag === '--output-width') {
      const arg = readValue();
      if (isPositiveInt(arg)) options.gamescopeOutputWidth = arg;
      else {
        customGamescopeTokens.push(tok.raw);
        if (inlineArg === null && arg !== null) customGamescopeTokens.push(tokens[i].raw);
      }
    } else if (flag === '-H' || flag === '--output-height') {
      const arg = readValue();
      if (isPositiveInt(arg)) options.gamescopeOutputHeight = arg;
      else {
        customGamescopeTokens.push(tok.raw);
        if (inlineArg === null && arg !== null) customGamescopeTokens.push(tokens[i].raw);
      }
    } else if (flag === '-r' || flag === '--nested-refresh') {
      const arg = readValue();
      if (isPositiveInt(arg)) options.gamescopeRefreshRate = arg;
      else {
        customGamescopeTokens.push(tok.raw);
        if (inlineArg === null && arg !== null) customGamescopeTokens.push(tokens[i].raw);
      }
    } else if (flag === '-o' || flag === '--nested-unfocused-refresh') {
      const arg = readValue();
      if (isPositiveInt(arg)) {
        options.gamescopeUnfocusedRefreshRate = arg;
      } else {
        customGamescopeTokens.push(tok.raw);
        if (inlineArg === null && arg !== null) customGamescopeTokens.push(tokens[i].raw);
      }
    } else if (flag === '-f' || flag === '--fullscreen') {
      options.gamescopeDisplayMode = 'fullscreen';
    } else if (flag === '-b' || flag === '--borderless') {
      options.gamescopeDisplayMode = 'borderless';
    } else if (flag === '--force-windows-fullscreen') {
      options.gamescopeForceWindowsFullscreen = true;
    } else if (flag === '--adaptive-sync') {
      options.gamescopeAdaptiveSync = true;
    } else if (flag === '--immediate-flips') {
      options.gamescopeImmediateFlips = true;
    } else if (flag === '--hdr-enabled') {
      options.gamescopeHdrEnabled = true;
    } else if (flag === '--hdr-itm-enable') {
      options.gamescopeHdrItmEnable = true;
    } else if (flag === '-F' || flag === '--filter') {
      const arg = readValue();
      if (arg !== null && VALID_FILTERS.has(arg as GamescopeUpscaleFilter)) {
        options.gamescopeFilter = arg as GamescopeUpscaleFilter;
      } else {
        customGamescopeTokens.push(tok.raw);
        if (inlineArg === null && arg !== null) customGamescopeTokens.push(tokens[i].raw);
      }
    } else if (flag === '--sharpness' || flag === '--fsr-sharpness') {
      const arg = readValue();
      const num = arg !== null && /^\d+$/.test(arg) ? Number(arg) : NaN;
      if (Number.isSafeInteger(num) && num >= 0 && num <= 20) {
        options.gamescopeSharpness = String(num);
      } else {
        customGamescopeTokens.push(tok.raw);
        if (inlineArg === null && arg !== null) customGamescopeTokens.push(tokens[i].raw);
      }
    } else if (flag === '--force-grab-cursor') {
      options.gamescopeForceGrabCursor = true;
    } else if (flag === '--expose-wayland') {
      options.gamescopeExposeWayland = true;
    } else if (flag === '--mangoapp') {
      options.gamescopeMangoApp = true;
    } else if (flag === '--rt') {
      options.gamescopeRt = true;
    } else {
      customGamescopeTokens.push(tok.raw);
    }

    i++;
  }

  return i;
}

export function parseLaunchCommand(rawCommand: string): ParsedLaunchCommand {
  const trimmed = rawCommand.trim();
  const options = createDefaultLaunchOptions();

  if (!trimmed) {
    return {
      options,
      extraArgs: '',
      customPrefixArgs: '',
      customGamescopeArgs: '',
      hasManagedFlags: false,
      hadCommandPlaceholder: false,
    };
  }

  const tokens = tokenizeShellCommand(trimmed);
  const cmdIndex = tokens.findIndex((t) => t.value.toLowerCase() === '%command%');

  if (cmdIndex === -1) {
    return {
      options,
      extraArgs: trimmed,
      customPrefixArgs: '',
      customGamescopeArgs: '',
      hasManagedFlags: false,
      hadCommandPlaceholder: false,
    };
  }

  const prefixTokens = tokens.slice(0, cmdIndex);
  const suffixTokens = tokens.slice(cmdIndex + 1);
  const customPrefixTokens: string[] = [];
  const customGamescopeTokens: string[] = [];
  const pendingOptiscalerTokens: ParsedOptiscalerToken[] = [];

  let hasManagedFlags = false;
  let seenGlShaderCleanup = false;
  let glShaderCleanupRaw = '';
  let seenMesaShaderMaxSize = false;
  let mesaShaderMaxSizeRaw = '';

  let i = 0;
  while (i < prefixTokens.length) {
    const tok = prefixTokens[i];
    const val = tok.value;

    if (val === 'gamescope') {
      hasManagedFlags = true;
      i = parseGamescopeBlock(prefixTokens, i, options, customGamescopeTokens);
      continue;
    }

    if (val === 'gamemoderun') {
      options.gamemode = true;
      hasManagedFlags = true;
      i++;
      continue;
    }

    if (val === 'mangohud') {
      options.mangohud = true;
      hasManagedFlags = true;
      i++;
      continue;
    }

    const eqIdx = val.indexOf('=');
    if (eqIdx > 0) {
      const envKey = val.slice(0, eqIdx);
      const envVal = unquoteSimple(val.slice(eqIdx + 1));

      switch (envKey) {
        case 'PROTON_UPSCALER_UPGRADE':
          if (envVal === '1') {
            options.protonUpscalerUpgrade = true;
            hasManagedFlags = true;
          } else {
            customPrefixTokens.push(tok.raw);
          }
          break;
        case 'PROTON_UPSCALER_INFO':
          if (envVal === '1') {
            options.protonUpscalerInfo = true;
            hasManagedFlags = true;
          } else {
            customPrefixTokens.push(tok.raw);
          }
          break;
        case 'PROTON_RADV':
          if (envVal === '1') {
            options.protonRadv = true;
            hasManagedFlags = true;
          } else {
            customPrefixTokens.push(tok.raw);
          }
          break;
        case 'PROTON_HUD':
          if (parseProtonHudToken(envVal, options)) {
            hasManagedFlags = true;
          } else {
            customPrefixTokens.push(tok.raw);
          }
          break;
        case 'PROTON_USE_OPTISCALER':
          if (envVal === '1' || envVal === 'nightly') {
            options.protonUseOptiscaler = envVal as OptiScalerMode;
            hasManagedFlags = true;
          } else {
            customPrefixTokens.push(tok.raw);
          }
          break;
        case 'PROTON_OPTISCALER_CONFIG': {
          const parsedOpti = parseOptiscalerConfig(envVal, options);
          parsedOpti.raw = tok.raw;
          pendingOptiscalerTokens.push(parsedOpti);
          break;
        }
        case 'PROTON_DXVK_LOWLATENCY':
          if (envVal === '1') {
            options.protonDxvkLowLatency = true;
            hasManagedFlags = true;
          } else {
            customPrefixTokens.push(tok.raw);
          }
          break;
        case 'WAYLANDDRV_PRIMARY_MONITOR':
          if (envVal) {
            options.waylandPrimaryMonitor = envVal;
            hasManagedFlags = true;
          } else {
            customPrefixTokens.push(tok.raw);
          }
          break;
        case 'PROTON_ENABLE_WAYLAND':
          if (envVal === '0') {
            options.disableWayland = true;
            options.enableWayland = false;
            hasManagedFlags = true;
          } else if (envVal === '1') {
            options.enableWayland = true;
            options.disableWayland = false;
            hasManagedFlags = true;
          } else {
            customPrefixTokens.push(tok.raw);
          }
          break;
        case 'PROTON_USE_PIPEWIRE':
          if (envVal === '0') {
            options.disablePipewire = true;
            hasManagedFlags = true;
          } else {
            customPrefixTokens.push(tok.raw);
          }
          break;
        case 'PROTON_FSR4_UPGRADE':
          if (envVal === '1') {
            options.protonFsr4Upgrade = true;
            options.protonFsr4Rdna3Upgrade = false;
            hasManagedFlags = true;
          } else {
            customPrefixTokens.push(tok.raw);
          }
          break;
        case 'PROTON_FSR4_RDNA3_UPGRADE':
          if (envVal === '1') {
            options.protonFsr4Rdna3Upgrade = true;
            options.protonFsr4Upgrade = false;
            hasManagedFlags = true;
          } else {
            customPrefixTokens.push(tok.raw);
          }
          break;
        case 'PROTON_MLFG_UPGRADE':
          if (envVal === '1') {
            options.protonMlfgUpgrade = true;
            hasManagedFlags = true;
          } else {
            customPrefixTokens.push(tok.raw);
          }
          break;
        case 'PROTON_XESS_UPGRADE':
          if (envVal === '1') {
            options.protonXessUpgrade = true;
            hasManagedFlags = true;
          } else {
            customPrefixTokens.push(tok.raw);
          }
          break;
        case 'PROTON_ENABLE_NVAPI':
          if (envVal === '1') {
            options.protonEnableNvapi = true;
            hasManagedFlags = true;
          } else {
            customPrefixTokens.push(tok.raw);
          }
          break;
        case 'PROTON_DLSS_UPGRADE':
          if (envVal === '1') {
            options.protonDlssUpgrade = true;
            hasManagedFlags = true;
          } else {
            customPrefixTokens.push(tok.raw);
          }
          break;
        case 'PROTON_ENABLE_NGX_UPDATER':
          if (envVal === '1') {
            options.protonEnableNgxUpdater = true;
            hasManagedFlags = true;
          } else {
            customPrefixTokens.push(tok.raw);
          }
          break;
        case 'PROTON_DLSS_INDICATOR':
          if (envVal === '1') {
            options.protonDlssIndicator = true;
            hasManagedFlags = true;
          } else {
            customPrefixTokens.push(tok.raw);
          }
          break;
        case 'PROTON_HIDE_NVIDIA_GPU':
          if (envVal === '1') {
            options.protonHideNvidiaGpu = true;
            hasManagedFlags = true;
          } else {
            customPrefixTokens.push(tok.raw);
          }
          break;
        case 'PROTON_ENABLE_HDR':
          if (envVal === '1') {
            options.enableHdr = true;
            hasManagedFlags = true;
          } else {
            customPrefixTokens.push(tok.raw);
          }
          break;
        case 'DXVK_HDR':
          if (envVal === '1') {
            options.dxvkHdr = true;
            hasManagedFlags = true;
          } else {
            customPrefixTokens.push(tok.raw);
          }
          break;
        case 'ENABLE_HDR_WSI':
          if (envVal === '1') {
            options.enableHdrWsi = true;
            hasManagedFlags = true;
          } else {
            customPrefixTokens.push(tok.raw);
          }
          break;
        case 'PROTON_USE_NTSYNC':
          if (envVal === '1') {
            options.useNtsync = true;
            hasManagedFlags = true;
          } else {
            customPrefixTokens.push(tok.raw);
          }
          break;
        case 'PROTON_USE_WOW64':
          if (envVal === '1') {
            options.protonUseWow64 = true;
            hasManagedFlags = true;
          } else {
            customPrefixTokens.push(tok.raw);
          }
          break;
        case 'PROTON_LOCAL_SHADER_CACHE':
          if (envVal === '1') {
            options.protonLocalShaderCache = true;
            hasManagedFlags = true;
          } else {
            customPrefixTokens.push(tok.raw);
          }
          break;
        case 'WINEDLLOVERRIDES':
          if (envVal) {
            options.wineDllOverrides = envVal;
            hasManagedFlags = true;
          } else {
            customPrefixTokens.push(tok.raw);
          }
          break;
        case 'PROTON_USE_WINED3D':
          if (envVal === '1') {
            options.protonUseWined3d = true;
            hasManagedFlags = true;
          } else {
            customPrefixTokens.push(tok.raw);
          }
          break;
        case 'PROTON_NO_D3D11':
          if (envVal === '1') {
            options.protonNoD3d11 = true;
            hasManagedFlags = true;
          } else {
            customPrefixTokens.push(tok.raw);
          }
          break;
        case 'PROTON_NO_ESYNC':
          if (envVal === '1') {
            options.noEsync = true;
            hasManagedFlags = true;
          } else {
            customPrefixTokens.push(tok.raw);
          }
          break;
        case 'PROTON_NO_FSYNC':
          if (envVal === '1') {
            options.noFsync = true;
            hasManagedFlags = true;
          } else {
            customPrefixTokens.push(tok.raw);
          }
          break;
        case 'PROTON_LOG':
          if (envVal === '1') {
            options.protonLog = true;
            hasManagedFlags = true;
          } else {
            customPrefixTokens.push(tok.raw);
          }
          break;
        case 'DXVK_FRAME_RATE':
          if (/^\d+$/.test(envVal) && Number(envVal) > 0) {
            options.dxvkFrameRate = envVal;
            hasManagedFlags = true;
          } else {
            customPrefixTokens.push(tok.raw);
          }
          break;
        case 'VKD3D_FRAME_RATE':
          if (/^\d+$/.test(envVal) && Number(envVal) > 0) {
            options.vkd3dFrameRate = envVal;
            hasManagedFlags = true;
          } else {
            customPrefixTokens.push(tok.raw);
          }
          break;
        case 'OBS_VKCAPTURE':
          if (envVal === '1') {
            options.obsVkCapture = true;
            hasManagedFlags = true;
          } else {
            customPrefixTokens.push(tok.raw);
          }
          break;
        case '__GL_SHADER_DISK_CACHE_SKIP_CLEANUP':
          if (envVal === '1') {
            seenGlShaderCleanup = true;
            glShaderCleanupRaw = tok.raw;
          } else {
            customPrefixTokens.push(tok.raw);
          }
          break;
        case 'MESA_SHADER_CACHE_MAX_SIZE':
          if (envVal.toUpperCase() === '12G') {
            seenMesaShaderMaxSize = true;
            mesaShaderMaxSizeRaw = tok.raw;
          } else {
            customPrefixTokens.push(tok.raw);
          }
          break;
        default:
          customPrefixTokens.push(tok.raw);
          break;
      }

      i++;
      continue;
    }

    customPrefixTokens.push(tok.raw);
    i++;
  }

  if (options.protonUseAnrFg) {
    options.protonUseOptiscaler = 'nightly';
    hasManagedFlags = true;
  } else if (options.protonUseOptiscaler === '') {
    // Do not activate OptiScaler from an orphan PROTON_OPTISCALER_CONFIG without PROTON_USE_OPTISCALER or ANR.
    options.optiscalerUpscaler = '';
    options.optiscalerFgInput = '';
    options.optiscalerFgOutput = '';
    options.optiscalerFgEnabled = false;
    options.optiscalerHudFix = false;
    options.optiscalerDisableHudless = '';
    options.optiscalerShowFps = false;
    options.optiscalerDisableOverlay = false;
    options.optiscalerExtraConfig = '';
    for (const pending of pendingOptiscalerTokens) {
      customPrefixTokens.push(pending.raw);
    }
    pendingOptiscalerTokens.length = 0;
  } else if (
    options.optiscalerFgInput === 'NvngxFG' ||
    options.optiscalerFgInput === 'XeFG' ||
    (options.optiscalerFgInput !== '' && options.optiscalerFgOutput === 'DLSSG')
  ) {
    options.protonUseOptiscaler = 'nightly';
  }

  if (options.protonUseOptiscaler !== '' && pendingOptiscalerTokens.length > 0) {
    const allExtras: string[] = [];
    for (const pending of pendingOptiscalerTokens) {
      if (pending.matchedManaged) {
        hasManagedFlags = true;
      }
      if (pending.extraEntries.length > 0) {
        allExtras.push(...pending.extraEntries);
      }
    }
    if (allExtras.length > 0) {
      options.optiscalerExtraConfig = allExtras.join(';');
      hasManagedFlags = true;
    }
  }

  if (options.optiscalerFgInput === 'NvngxFG') {
    options.optiscalerFgOutput = '';
    options.optiscalerFgEnabled = false;
    options.optiscalerHudFix = false;
  } else if (options.optiscalerFgInput !== 'Upscaler') {
    options.optiscalerHudFix = false;
  }

  if (seenGlShaderCleanup && seenMesaShaderMaxSize) {
    options.unlimitedShaderCache = true;
    hasManagedFlags = true;
  } else {
    if (seenGlShaderCleanup) customPrefixTokens.push(glShaderCleanupRaw);
    if (seenMesaShaderMaxSize) customPrefixTokens.push(mesaShaderMaxSizeRaw);
  }

  return {
    options,
    extraArgs: suffixTokens.map((t) => t.raw).join(' '),
    customPrefixArgs: customPrefixTokens.join(' '),
    customGamescopeArgs: customGamescopeTokens.join(' '),
    hasManagedFlags,
    hadCommandPlaceholder: true,
  };
}

export function detectResolutionPreset(
  width: string,
  height: string,
): '' | '1920x1080' | '2560x1440' | '3840x2160' | 'custom' {
  const w = width.trim();
  const h = height.trim();
  if (!w && !h) return '';

  for (const preset of RESOLUTION_PRESETS) {
    if (preset.id !== '' && preset.id !== 'custom' && preset.width === w && preset.height === h) {
      return preset.id;
    }
  }
  return 'custom';
}
