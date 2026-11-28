import type {
  GamescopeDisplayMode,
  GamescopeUpscaleFilter,
  OptiScalerMode,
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
      subtitle: 'Variables exclusive to Proton-Salkim/Wineland (Upscalers, RADV, native HUD, OptiScaler, and Wayland).',
    },
    {
      id: 'proton',
      title: 'Official Proton / GE-Proton & Compatibility',
      shortTitle: 'GE-Proton / General',
      subtitle: 'Compatibility options for GE-Proton, Proton Experimental/Official, and diagnostics.',
    },
    {
      id: 'performance',
      title: 'Performance & Monitoring Utilities',
      shortTitle: 'Performance',
      subtitle: 'System wrappers (GameMode, MangoHud), DXVK frame limiter, and expanded shader cache.',
    },
    {
      id: 'gamescope',
      title: 'Gamescope (Valve Micro-compositor)',
      shortTitle: 'Gamescope',
      subtitle: 'Internal/output resolution, refresh rate, VRR, low latency, HDR, and cursor grab controls.',
    },
  ],
  'pt-BR': [
    {
      id: 'salkim',
      title: 'Proton Wineland (Salkim)',
      shortTitle: 'Proton Salkim',
      subtitle: 'Variáveis exclusivas do Proton-Salkim/Wineland (Upscalers, RADV, HUD nativo, OptiScaler e Wayland).',
    },
    {
      id: 'proton',
      title: 'Proton Oficial / GE-Proton & Compatibilidade Geral',
      shortTitle: 'GE-Proton / Geral',
      subtitle: 'Opções de compatibilidade para GE-Proton, Proton Experimental/Oficial e diagnóstico.',
    },
    {
      id: 'performance',
      title: 'Utilitários de Performance e Monitoramento',
      shortTitle: 'Performance',
      subtitle: 'Wrappers de sistema (GameMode, MangoHud), limitador DXVK e cache expandido de shaders.',
    },
    {
      id: 'gamescope',
      title: 'Gamescope (Micro-compositor Valve)',
      shortTitle: 'Gamescope',
      subtitle: 'Controle de resolução interna/saída, taxa de Hz, VRR, baixa latência, HDR e captura de cursor.',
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

export const DXVK_FPS_PRESETS: readonly string[] = ['60', '120', '144', '175'];

export type HelpKey =
  | 'protonUpscalerUpgrade'
  | 'protonUpscalerInfo'
  | 'protonRadv'
  | 'protonHudLevel'
  | 'protonHudHide'
  | 'protonHudGraphs'
  | 'protonUseOptiscaler'
  | 'protonDxvkLowLatency'
  | 'waylandPrimaryMonitor'
  | 'disableWayland'
  | 'disablePipewire'
  | 'protonFsr4Upgrade'
  | 'protonMlfgUpgrade'
  | 'enableWayland'
  | 'enableHdr'
  | 'useNtsync'
  | 'noEsync'
  | 'noFsync'
  | 'protonLog'
  | 'gamemode'
  | 'mangohud'
  | 'dxvkFrameRate'
  | 'unlimitedShaderCache'
  | 'gamescopeEnabled'
  | 'gamescopeInternalResolution'
  | 'gamescopeOutputResolution'
  | 'gamescopeRefreshRate'
  | 'gamescopeDisplayMode'
  | 'gamescopeAdaptiveSync'
  | 'gamescopeImmediateFlips'
  | 'gamescopeHdrEnabled'
  | 'gamescopeFilter'
  | 'gamescopeForceGrabCursor'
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
        'Downloads, installs, and updates OptiScaler automatically in the game prefix. Ideal for games that only support native DLSS or XeSS, converting the signal to FSR 4 on AMD GPUs. Avoid in online Anti-Cheat games.',
      flag: 'PROTON_USE_OPTISCALER=1 | nightly',
      whenToUse: 'Use in single-player games that only ship DLSS/XeSS and lack native FSR 3.1/4.',
      warning: 'ANTI-CHEAT WARNING: Do not enable in competitive online games or titles using active Anti-Cheat (EAC, BattlEye, Vanguard, etc.).',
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
        'GE-Proton specific variable (not needed on Salkim) that upgrades FSR 3.1 DLLs to FSR 4 on supported AMD GPUs.',
      flag: 'PROTON_FSR4_UPGRADE=1',
      whenToUse: 'Enable when playing FSR 3.1 games with GE-Proton on AMD RDNA 4 GPUs.',
      warning: 'Requires an FSR 4 capable AMD GPU (RDNA 4) and a recent GE-Proton release.',
    },
    protonMlfgUpgrade: {
      title: 'MLFG Frame Generation Upgrade (GE-Proton)',
      whatItDoes:
        'GE-Proton specific variable that enables upgrading Machine Learning Frame Generation modules.',
      flag: 'PROTON_MLFG_UPGRADE=1',
      whenToUse: 'Combine with a recent GE-Proton release on supported GPUs to upgrade the ML Frame Generation module.',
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
    useNtsync: {
      title: 'NTSync Synchronization',
      whatItDoes:
        'Uses the modern Linux kernel NTSync synchronization primitive, reducing CPU overhead and improving frame times in demanding games.',
      flag: 'PROTON_USE_NTSYNC=1',
      whenToUse: 'Recommended on recent Linux kernels (6.14+) with the ntsync module loaded for CPU-bound games.',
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
        'Enables the external MangoHud overlay to monitor FPS, frametime, CPU/GPU load, and temperatures. Avoid using together with PROTON_HUD.',
      flag: 'mangohud',
      whenToUse: 'Use when you prefer MangoHud custom layouts or when running outside Proton-Salkim.',
      warning: 'If PROTON_HUD is also enabled, two separate HUD overlays will appear at once.',
    },
    dxvkFrameRate: {
      title: 'Limit FPS via DXVK (DXVK_FRAME_RATE)',
      whatItDoes:
        'Caps frame rate directly in DXVK/VKD3D-Proton with very consistent frame pacing. Great for keeping FPS inside your FreeSync/VRR range.',
      flag: 'DXVK_FRAME_RATE=<number> (e.g. 60, 120, 144, 175)',
      whenToUse: 'Ideal for capping FPS slightly below your monitor max refresh (e.g. 175 on a 180Hz display) for stable VRR and lower power draw.',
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
    gamescopeDisplayMode: {
      title: 'Display Mode (-f / -b)',
      whatItDoes:
        '-f runs Gamescope in dedicated fullscreen mode; -b creates a borderless window.',
      flag: '-f (Fullscreen) | -b (Borderless) | None',
      whenToUse: 'Prefer -f (Fullscreen) for lowest latency and reliable VRR, or -b when Alt+Tabbing frequently.',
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
    gamescopeFilter: {
      title: 'Gamescope Built-in Upscaling (-F)',
      whatItDoes:
        'Selects the spatial scaling filter used when internal resolution (-w/-h) differs from output resolution (-W/-H).',
      flag: '-F <linear | nearest | fsr | nis>',
      whenToUse: 'Use fsr or nis for sharper upscaling from lower resolutions, nearest for pixel art, and linear for smooth downsampling.',
    },
    gamescopeForceGrabCursor: {
      title: 'Force Cursor Grab (--force-grab-cursor)',
      whatItDoes:
        'Prevents the mouse cursor from escaping onto another monitor during first- or third-person games.',
      flag: '--force-grab-cursor',
      whenToUse: 'Essential in multi-monitor setups if the mouse leaves the game window while turning the camera.',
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
        'Baixa, instala e mantém o OptiScaler atualizado automaticamente no prefixo do jogo. Ideal para jogos que possuem apenas DLSS ou XeSS nativos, permitindo converter o sinal para FSR 4 na sua placa AMD. Evite em jogos online com Anti-Cheat.',
      flag: 'PROTON_USE_OPTISCALER=1 | nightly',
      whenToUse: 'Use em jogos single-player que só oferecem DLSS/XeSS e não possuem FSR 3.1/4 nativo.',
      warning: 'ALERTA DE ANTI-CHEAT: Evite ativar em jogos online competitivos ou com Anti-Cheat ativo (EAC, BattlEye, Vanguard, etc.).',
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
        'Variável específica para o GE-Proton (não necessária no Salkim) que ativa a atualização das DLLs do FSR 3.1 para o FSR 4 em placas AMD compatíveis.',
      flag: 'PROTON_FSR4_UPGRADE=1',
      whenToUse: 'Ative ao rodar jogos com FSR 3.1 usando GE-Proton em GPUs AMD RDNA 4.',
      warning: 'Exige GPU AMD compatível com FSR 4 (RDNA 4) e versão recente do GE-Proton.',
    },
    protonMlfgUpgrade: {
      title: 'Upgrade Frame Generation MLFG (GE-Proton)',
      whatItDoes:
        'Variável específica para o GE-Proton que ativa o upgrade do gerador de quadros baseado em Machine Learning.',
      flag: 'PROTON_MLFG_UPGRADE=1',
      whenToUse: 'Combine com GE-Proton recente em GPUs suportadas para atualizar o módulo de Frame Generation via ML.',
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
    useNtsync: {
      title: 'Sincronização NTSync',
      whatItDoes:
        'Utiliza a primitiva de sincronização NTSync do kernel Linux moderno, reduzindo overhead de CPU e melhorando o frametime em jogos pesados.',
      flag: 'PROTON_USE_NTSYNC=1',
      whenToUse: 'Recomendado em distros com kernel recente (6.14+) e módulo ntsync ativo para jogos limitados por CPU.',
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
        'Ativa a sobreposição externa MangoHud para monitorar FPS, frametime, uso de CPU/GPU e temperaturas. Evite usar junto com o PROTON_HUD para não duplicar informações.',
      flag: 'mangohud',
      whenToUse: 'Use quando preferir a estética/configuração personalizada do MangoHud ou fora do Proton-Salkim.',
      warning: 'Se PROTON_HUD também estiver ligado, dois HUDs aparecerão ao mesmo tempo na tela.',
    },
    dxvkFrameRate: {
      title: 'Limitar FPS via DXVK (DXVK_FRAME_RATE)',
      whatItDoes:
        'Limita a taxa de quadros diretamente na camada DXVK/VKD3D-Proton com excelente estabilidade de frametime. Útil para manter o FPS dentro da faixa do FreeSync/VRR.',
      flag: 'DXVK_FRAME_RATE=<número> (ex: 60, 120, 144, 175)',
      whenToUse: 'Ideal para travar o FPS ligeiramente abaixo do limite do monitor (ex: 175 em tela 180Hz) garantindo VRR estável e menor consumo.',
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
    gamescopeDisplayMode: {
      title: 'Modo de Exibição (-f / -b)',
      whatItDoes:
        '-f força o Gamescope a ocupar a tela inteira de forma exclusiva; -b cria uma janela sem bordas.',
      flag: '-f (Tela Cheia) | -b (Janela sem bordas) | Nenhum',
      whenToUse: 'Prefira -f (Tela Cheia) para menor latência e VRR confiável, ou -b quando alternar janelas frequentemente com Alt+Tab.',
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
    gamescopeFilter: {
      title: 'Upscaling Integrado do Gamescope (-F)',
      whatItDoes:
        'Define o filtro espacial usado pelo Gamescope quando a resolução interna (-w/-h) é diferente da resolução do monitor (-W/-H).',
      flag: '-F <linear | nearest | fsr | nis>',
      whenToUse: 'Use fsr ou nis para upscaling mais nítido de resoluções menores, nearest para pixel art e linear para downsampling suave.',
    },
    gamescopeForceGrabCursor: {
      title: 'Forçar Captura de Mouse (--force-grab-cursor)',
      whatItDoes:
        'Impede que o cursor do mouse escape para outro monitor durante jogos em primeira ou terceira pessoa.',
      flag: '--force-grab-cursor',
      whenToUse: 'Essencial em setups com dois ou mais monitores caso o mouse saia da janela do jogo ao girar a câmera.',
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
