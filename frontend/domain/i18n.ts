import type { UiLanguage } from './types';

export interface UiStrings {
  help: {
    buttonTitle: string;
    whenToUseLabel: string;
    warningLabel: string;
  };
  controls: {
    noLimit: string;
    fpsSuffix: string;
    fpsPlaceholder: string;
    widthPlaceholder: string;
    heightPlaceholder: string;
    auto: string;
    hzPlaceholder: string;
    sharpnessPlaceholder: string;
  };
  modal: {
    globalTitle: string;
    subtitleGlobal: (activeCount: number, boundCount: number) => string;
    subtitleApp: (activeCount: number, modeLabel: string, appId: number) => string;
    subtitleAppDisabled: (appId: number) => string;
    searchPlaceholder: string;
    searchClearAria: string;
    allCategories: string;
    activeOnly: string;
    modeDropdownAria: string;
    modeOptions: {
      global: string;
      custom: string;
      disabled: string;
    };
    modes: {
      global: string;
      custom: string;
      disabled: string;
    };
    navAria: string;
    extrasTabTitle: string;
    backToGame: string;
    editGlobalProfile: string;
    reimportSteam: string;
    reimportFaugus: string;
    faugusBadge: string;
    resetOptions: string;
    languageLabel: string;
    loadingText: string;
    closeNoticeAria: string;
    rowActive: string;
    rowRequiresGamescope: string;
    rowRequiresOptiscaler: string;
    rowInfoAria: string;
    rowMoreDetails: string;
    rowLessDetails: string;
    rowWarningBadge: string;
    optiscalerPresets: {
      title: string;
      subtitle: string;
      customHint: string;
    };
    emptySearchTitle: (query: string) => string;
    emptyActiveTitle: string;
    clearFiltersBtn: string;
    banners: {
      globalInheritPrefix: string;
      globalProfileStrong: string;
      globalInheritSuffix: string;
      customizeGameBtn: string;
      disabledMode: string;
      hudConflict: string;
      mangoGamescopeConflict: string;
      anrFgOutputMismatch: string;
      importedFromSteam: string;
      importedFromFaugus: string;
      manualArgsPreserved: (args: string) => string;
      initError: (msg: string) => string;
      clonedFromGlobal: string;
      reimportedOk: string;
      reimportEmpty: string;
      reimportedFaugusOk: string;
      reimportFaugusEmpty: string;
      manualApplied: string;
      appliedSteamWarn: (gameName: string, warning: string) => string;
      appliedSteamOk: (gameName: string) => string;
      appliedFaugusWarn: (gameName: string, warning: string) => string;
      appliedFaugusOk: (gameName: string) => string;
      globalSavedLocal: (warning: string) => string;
      globalSavedOk: string;
      saveFailed: (msg: string) => string;
      syncPartialFail: (applied: number, failedIds: string[]) => string;
      syncEmpty: string;
      syncOk: (applied: number) => string;
      syncError: (msg: string) => string;
      clipboardError: string;
      resetGlobal: string;
      resetGame: string;
    };
    extrasPane: {
      title: string;
      subtitle: string;
      preservedGamescope: string;
    };
    gamescopeEmptyHint: string;
    anr: {
      statusInstalled: (tag: string) => string;
      statusCached: (tag: string) => string;
      statusNotInstalled: string;
      statusInstalling: string;
      statusSharedCount: (count: number) => string;
      checkUpdateBtn: string;
      removeBtn: string;
      cleanCacheBtn: string;
      installFailed: (msg: string) => string;
      removeFailed: (msg: string) => string;
      updatedOk: (tag: string) => string;
      removedOk: string;
      cacheCleanedOk: string;
      syncWarning: (count: number) => string;
    };
    options: {
      protonUpscalerUpgrade: string;
      protonUpscalerInfo: string;
      protonRadv: string;
      protonUseOptiscaler: { title: string; flagHint: string };
      protonUseAnrFg: string;
      optiscalerUpscaler: { title: string; flagHint: string };
      optiscalerFgInput: { title: string; flagHint: string };
      optiscalerFgOutput: { title: string; flagHint: string };
      optiscalerFgEnabled: string;
      optiscalerHudFix: string;
      optiscalerDisableHudless: { title: string; flagHint: string };
      optiscalerShowFps: string;
      optiscalerDisableOverlay: string;
      optiscalerExtraConfig: { title: string; flagHint: string; placeholder: string };
      protonHudLevel: { title: string; flagHint: string };
      protonHudHide: string;
      protonHudGraphs: string;
      protonDxvkLowLatency: string;
      waylandPrimaryMonitor: { title: string; flagHint: string; placeholder: string };
      disableWayland: string;
      disablePipewire: string;
      protonFsr4Upgrade: string;
      protonFsr4Rdna3Upgrade: string;
      protonMlfgUpgrade: string;
      protonXessUpgrade: string;
      protonEnableNvapi: string;
      protonDlssUpgrade: string;
      protonEnableNgxUpdater: string;
      protonDlssIndicator: string;
      protonHideNvidiaGpu: string;
      enableWayland: string;
      enableHdr: string;
      dxvkHdr: string;
      enableHdrWsi: string;
      useNtsync: string;
      protonUseWow64: string;
      protonLocalShaderCache: string;
      wineDllOverrides: { title: string; flagHint: string; placeholder: string };
      protonUseWined3d: string;
      protonNoD3d11: string;
      noEsync: string;
      noFsync: string;
      protonLog: string;
      gamemode: string;
      mangohud: string;
      obsVkCapture: string;
      dxvkFrameRate: { title: string; flagHint: string };
      vkd3dFrameRate: { title: string; flagHint: string };
      unlimitedShaderCache: string;
      gamescopeEnabled: string;
      gamescopeInternalResolution: { title: string; flagHint: string };
      gamescopeOutputResolution: { title: string; flagHint: string };
      gamescopeRefreshRate: { title: string; flagHint: string };
      gamescopeUnfocusedRefreshRate: { title: string; flagHint: string };
      gamescopeDisplayMode: string;
      gamescopeForceWindowsFullscreen: string;
      gamescopeFilter: string;
      gamescopeSharpness: { title: string; flagHint: string };
      gamescopeAdaptiveSync: string;
      gamescopeImmediateFlips: string;
      gamescopeHdrEnabled: string;
      gamescopeHdrItmEnable: string;
      gamescopeForceGrabCursor: string;
      gamescopeExposeWayland: string;
      gamescopeMangoApp: string;
      gamescopeRt: string;
      extraArgs: { title: string; flagHint: string; placeholder: string };
      customPrefixArgs: { title: string; flagHint: string; placeholder: string };
    };
    footer: {
      noOptionsTitle: string;
      emptyCommandHint: string;
      copied: string;
      copy: string;
      edit: string;
      manualTitle: string;
      parseManual: string;
      cancelManual: string;
      manualPlaceholder: string;
      syncAll: (count: number) => string;
      applying: string;
      discard: string;
      saveGlobal: string;
      saveSteam: string;
      close: string;
    };
  };
  settingsPanel: {
    globalProfileTitle: string;
    activeOptionsCount: (count: number) => string;
    noGlobalOptions: string;
    openGlobalEditor: string;
    managedGamesTitle: string;
    statGlobal: string;
    statCustom: string;
    statDisabled: string;
    syncing: string;
    syncGlobalGames: string;
    syncNone: string;
    syncDone: (count: number) => string;
    syncError: (msg: string) => string;
    profilesFileTitle: string;
    localCacheBadge: string;
    luaOkBadge: string;
    languageLabel: string;
    protonManagerTitle: string;
    protonManagerBtn: string;
    protonManagerSummary: (salkimCount: number, geCount: number) => string;
    protonManagerUpdateBadge: string;
    protonManagerRestartBadge: string;
    protonManagerBusyBadge: string;
    protonManagerRemovingBadge: string;
    protonManagerUnavailable: string;
  };
  protonManager: {
    tabTitle: string;
    title: string;
    subtitle: string;
    familySalkim: string;
    familyGe: string;
    refreshList: string;
    refreshingList: string;
    alwaysUpdatedTitle: (latestName: string) => string;
    alwaysUpdatedDesc: string;
    statusNotInstalled: string;
    statusUpToDate: (tag: string) => string;
    statusUpdateAvailable: (newest: string, current: string) => string;
    statusInstalledUnknown: string;
    statusContains: (tag: string) => string;
    previousSlotTitle: (prevName: string) => string;
    previousSlotEmpty: string;
    previousSlotContains: (tag: string, variant: string) => string;
    unknownTag: string;
    autoUpdateLabel: string;
    autoUpdateDesc: string;
    variantLabel: string;
    archLabel: string;
    installLocationLabel: string;
    salkimVariants: {
      x86_64_v3: string;
      x86_64: string;
      x86_64_wow64: string;
    };
    geArchAuto: (detected: string) => string;
    geArchX86: string;
    geArchArm: string;
    installedSectionTitle: (count: number) => string;
    installedEmpty: string;
    availableSectionTitle: (count: number) => string;
    availableDesc: string;
    searchPlaceholder: string;
    loadingReleases: string;
    noReleasesMatch: (query: string) => string;
    noReleasesAvailable: string;
    showAllBtn: (remaining: number) => string;
    prereleaseBadge: string;
    noChecksumBadge: string;
    noBuildBtn: string;
    installBtn: string;
    updateBtn: string;
    upToDateBtn: string;
    installedBtn: string;
    installingBtn: string;
    removingBtn: string;
    queuedBtn: string;
    removeBtn: string;
    confirmRemoveBtn: string;
    cancelBtn: string;
    restartTitle: string;
    restartDesc: string;
    restartBtn: string;
    restartingBtn: string;
    restartUnavailableError: string;
    restartBlockedError: string;
    restartNoResponseError: string;
    restartFailedError: (msg: string) => string;
    backendErrorTitle: string;
    loadingState: string;
    stages: {
      pending: string;
      download: (downloaded: string, total: string) => string;
      downloadUnknown: (downloaded: string) => string;
      verify: string;
      extract: string;
      install: string;
      remove: string;
    };
    jobLabelInstall: (target: string) => string;
    jobLabelRemove: (target: string) => string;
    queuedInstallDesc: string;
    queuedRemoveDesc: string;
    toastTitleOk: string;
    toastTitleFail: string;
  };
  actionBar: {
    buttonTitle: string;
    badgeActiveTitle: string;
  };
  plugin: {
    globalWindowTitle: string;
    protonManagerWindowTitle: string;
  };
  cleanup: {
    tabTitle: string;
    title: string;
    subtitle: string;
    whatWillBeRemovedTitle: string;
    items: string[];
    startBtn: string;
    confirmTitle: string;
    confirmBtn: string;
    cancelBtn: string;
    runningBtn: string;
    doneSummary: (steamCount: number, faugusCount: number, anrCount: number) => string;
    partialError: (msg: string) => string;
    uninstallNextStep: string;
  };
}

const UI_STRINGS_BY_LANG: Record<UiLanguage, UiStrings> = {
  en: {
    help: {
      buttonTitle: 'Click to see what this option does and which flag it injects',
      whenToUseLabel: 'When to use:',
      warningLabel: 'Warning:',
    },
    controls: {
      noLimit: 'No limit',
      fpsSuffix: 'FPS',
      fpsPlaceholder: 'FPS',
      widthPlaceholder: 'Width',
      heightPlaceholder: 'Height',
      auto: 'Auto',
      hzPlaceholder: 'Hz',
      sharpnessPlaceholder: '0–20',
    },
    modal: {
      globalTitle: 'Global Profile (Default)',
      subtitleGlobal: (activeCount, boundCount) =>
        `${activeCount} ${activeCount === 1 ? 'option' : 'options'} active · ${boundCount === 1 ? '1 linked game' : `${boundCount} linked games`}`,
      subtitleApp: (activeCount, modeLabel, appId) =>
        `${activeCount} ${activeCount === 1 ? 'option' : 'options'} active · ${modeLabel} · AppID ${appId}`,
      subtitleAppDisabled: (appId) => `Disabled · AppID ${appId}`,
      searchPlaceholder: 'Search options, flags, or variables...',
      searchClearAria: 'Clear search',
      allCategories: 'All',
      activeOnly: 'Active only',
      modeDropdownAria: 'Profile mode',
      modeOptions: {
        global: 'Global profile',
        custom: 'Custom profile',
        disabled: 'Disabled',
      },
      modes: {
        global: 'Global',
        custom: 'Custom',
        disabled: 'Disabled',
      },
      navAria: 'Option categories',
      extrasTabTitle: 'Extra Arguments',
      backToGame: 'Back to Game',
      editGlobalProfile: 'Edit Global Profile',
      reimportSteam: 'Re-import from Steam',
      reimportFaugus: 'Re-import from Faugus',
      faugusBadge: 'Faugus',
      resetOptions: 'Reset options',
      languageLabel: 'Language',
      loadingText: 'Loading profiles and current Steam options...',
      closeNoticeAria: 'Dismiss notice',
      rowActive: 'Active',
      rowRequiresGamescope: 'Requires Gamescope',
      rowRequiresOptiscaler: 'Requires OptiScaler',
      rowInfoAria: 'Show option details',
      rowMoreDetails: 'Details',
      rowLessDetails: 'Hide details',
      rowWarningBadge: 'Warning',
      optiscalerPresets: {
        title: 'Quick presets',
        subtitle: 'One-click setup for common OptiScaler and Frame Generation scenarios.',
        customHint: 'Custom configuration — adjust the controls below as needed.',
      },
      emptySearchTitle: (query) => `No options match "${query}".`,
      emptyActiveTitle: 'No options are currently active.',
      clearFiltersBtn: 'Show all options',
      banners: {
        globalInheritPrefix: 'Inheriting the',
        globalProfileStrong: 'Global Profile',
        globalInheritSuffix: '(read-only).',
        customizeGameBtn: 'Customize this game',
        disabledMode: 'Disabled mode — saves only game Extra Arguments.',
        hudConflict: 'PROTON_HUD is active alongside MangoHud / --mangoapp (duplicate overlays).',
        mangoGamescopeConflict:
          'Both MangoHud wrapper and Gamescope --mangoapp are active — disable the MangoHud wrapper when using --mangoapp.',
        anrFgOutputMismatch:
          'ANR FG is active, but only takes effect with FG Input = DLSSG via Nvngx or FG Output = DLSSG.',
        importedFromSteam: 'Existing Steam Launch Options were imported automatically, preserving extra arguments.',
        importedFromFaugus: 'Existing Faugus launch options were imported automatically.',
        manualArgsPreserved: (args) =>
          `Manual arguments preserved (${args}). Will inherit the Global Profile when saved.`,
        initError: (msg) => `Failed to initialize game data: ${msg}`,
        clonedFromGlobal: 'Global Profile options cloned for per-game customization.',
        reimportedOk: 'Current Steam command re-imported successfully.',
        reimportEmpty: 'No Launch Options configured in Steam for this game.',
        reimportedFaugusOk: 'Current Faugus configuration re-imported successfully.',
        reimportFaugusEmpty: 'No launch options configured in Faugus for this game.',
        manualApplied: 'Command parsed and applied to visual controls.',
        appliedSteamWarn: (gameName, warning) =>
          `Applied in Steam for ${gameName}! Disk warning: ${warning}`,
        appliedSteamOk: (gameName) => `Launch Options applied in Steam for ${gameName}.`,
        appliedFaugusWarn: (gameName, warning) =>
          `Applied in Faugus Launcher for ${gameName}! Warning: ${warning}`,
        appliedFaugusOk: (gameName) => `Applied in Faugus Launcher for ${gameName}.`,
        globalSavedLocal: (warning) => `Global Profile updated in local cache (${warning}).`,
        globalSavedOk: 'Global Profile saved successfully.',
        saveFailed: (msg) => `Failed to apply/save: ${msg}`,
        syncPartialFail: (applied, failedIds) =>
          `Global Profile saved and applied to ${applied} game(s), but failed for AppIDs: ${failedIds.join(', ')}.`,
        syncEmpty: 'Global Profile saved! No games are registered in Global mode yet.',
        syncOk: (applied) => `Global Profile saved and synced in Steam for ${applied} game(s).`,
        syncError: (msg) => `Failed to sync Global Profile: ${msg}`,
        clipboardError: 'Could not copy automatically to the clipboard.',
        resetGlobal: 'Global Profile options reset (click Save to confirm).',
        resetGame: 'Game options reset (click Save & Apply to confirm).',
      },
      extrasPane: {
        title: 'Extra Arguments & Prefixes',
        subtitle: 'Additional parameters preserved before or after %command% for this game.',
        preservedGamescope: 'Extra Gamescope flags automatically preserved:',
      },
      gamescopeEmptyHint:
        'Enable Gamescope above to configure internal and output resolution, Hz & unfocused FPS limits, VRR/FreeSync, low latency, HDR & Auto-HDR, FSR/NIS filters & sharpness, cursor grab, Wayland socket, and MangoApp.',
      anr: {
        statusInstalled: (tag) => `Installed in prefix${tag ? ` (${tag})` : ''}`,
        statusCached: (tag) => `Cached${tag ? ` (${tag})` : ''} — will install on Apply`,
        statusNotInstalled: 'Not downloaded yet — downloads on Apply',
        statusInstalling: 'Installing ANR FG...',
        statusSharedCount: (count) => (count === 1 ? '1 game' : `${count} games`),
        checkUpdateBtn: 'Update ANR',
        removeBtn: 'Remove files',
        cleanCacheBtn: 'Clean cache',
        installFailed: (msg) => `ANR FG install warning: ${msg}`,
        removeFailed: (msg) => `ANR FG remove warning: ${msg}`,
        updatedOk: (tag) => `ANR FG updated${tag ? ` to ${tag}` : ''}.`,
        removedOk: 'ANR FG removed from this game prefix.',
        cacheCleanedOk: 'ANR shared cache removed.',
        syncWarning: (count) => `ANR FG sync failed for ${count} game(s).`,
      },
      options: {
        protonUpscalerUpgrade: 'Automatic Upscaler Upgrade (FSR 4 / DLSS / XeSS)',
        protonUpscalerInfo: 'On-Screen Upscaler Diagnostics',
        protonRadv: 'Bundled RADV Vulkan Driver (Mesa Dev)',
        protonUseOptiscaler: {
          title: 'Automatic OptiScaler',
          flagHint: 'PROTON_USE_OPTISCALER=<value>',
        },
        protonUseAnrFg: 'ANR FG (Apex Neural Rendering Beta)',
        optiscalerUpscaler: {
          title: 'Default Upscaler',
          flagHint: 'Upscalers.*Upscaler=<value>',
        },
        optiscalerFgInput: {
          title: 'Frame Gen Input',
          flagHint: 'FrameGen.FGInput=<value>',
        },
        optiscalerFgOutput: {
          title: 'Frame Gen Output',
          flagHint: 'FrameGen.FGOutput=<value>',
        },
        optiscalerFgEnabled: 'Start Frame Gen Enabled',
        optiscalerHudFix: 'OptiFG HUDfix (Protect UI)',
        optiscalerDisableHudless: {
          title: 'HUDless Mode',
          flagHint: 'FrameGen.DisableHudless=<value>',
        },
        optiscalerShowFps: 'OptiScaler FPS Overlay',
        optiscalerDisableOverlay: 'Hide OptiScaler Menu (Insert)',
        optiscalerExtraConfig: {
          title: 'Extra Overrides (.ini)',
          flagHint: 'PROTON_OPTISCALER_CONFIG="..."',
          placeholder: 'e.g. Spoofing.Dxgi=true;Framerate.FramerateLimit=120',
        },
        protonHudLevel: {
          title: 'Proton Salkim Native HUD',
          flagHint: 'PROTON_HUD=<value>',
        },
        protonHudHide: 'Start HUD hidden (Ctrl+Shift+O)',
        protonHudGraphs: 'Frametime and latency graphs',
        protonDxvkLowLatency: 'DXVK Extended Low Latency',
        waylandPrimaryMonitor: {
          title: 'Force Primary Monitor on Wayland',
          flagHint: 'WAYLANDDRV_PRIMARY_MONITOR=<output>',
          placeholder: 'e.g. DP-1',
        },
        disableWayland: 'Disable Native Wayland (XWayland)',
        disablePipewire: 'Disable Native PipeWire Audio',
        protonFsr4Upgrade: 'FSR 4 Upgrade (GE-Proton)',
        protonFsr4Rdna3Upgrade: 'FSR 4 Upgrade for RDNA 3 (GE-Proton)',
        protonMlfgUpgrade: 'MLFG Frame Generation Upgrade (GE-Proton)',
        protonXessUpgrade: 'Intel XeSS Upgrade (GE-Proton)',
        protonEnableNvapi: 'Enable NVIDIA NVAPI (DLSS / Reflex)',
        protonDlssUpgrade: 'Automatic DLSS Upgrade (GE-Proton)',
        protonEnableNgxUpdater: 'Enable NVIDIA NGX Updater',
        protonDlssIndicator: 'On-Screen DLSS Diagnostic Indicator',
        protonHideNvidiaGpu: 'Hide NVIDIA GPU (Troubleshooting)',
        enableWayland: 'Enable Native Wayland (GE / Experimental)',
        enableHdr: 'Enable HDR on Wayland',
        dxvkHdr: 'Force DXVK HDR Swapchain',
        enableHdrWsi: 'Enable Vulkan HDR WSI Layer',
        useNtsync: 'NTSync Synchronization',
        protonUseWow64: 'Wine WOW64 Mode (32-bit)',
        protonLocalShaderCache: 'Per-Game Local Shader Cache',
        wineDllOverrides: {
          title: 'Wine DLL Overrides (Mods / ReShade)',
          flagHint: 'WINEDLLOVERRIDES="<dll>=n,b;..."',
          placeholder: 'e.g. dinput8=n,b;version=n,b',
        },
        protonUseWined3d: 'Fallback to WineD3D (OpenGL)',
        protonNoD3d11: 'Disable Direct3D 11 (Fallback DX9)',
        noEsync: 'Disable Esync',
        noFsync: 'Disable Fsync',
        protonLog: 'Generate Diagnostic Log',
        gamemode: 'GameMode',
        mangohud: 'MangoHud',
        obsVkCapture: 'OBS Vulkan Game Capture',
        dxvkFrameRate: {
          title: 'Limit FPS via DXVK (DX8–DX11)',
          flagHint: 'DXVK_FRAME_RATE=<number>',
        },
        vkd3dFrameRate: {
          title: 'Limit FPS via VKD3D-Proton (DX12)',
          flagHint: 'VKD3D_FRAME_RATE=<number>',
        },
        unlimitedShaderCache: 'Expanded Shader Cache (12 GB)',
        gamescopeEnabled: 'Enable Gamescope',
        gamescopeInternalResolution: {
          title: 'Game Internal Resolution',
          flagHint: '-w <width> -h <height>',
        },
        gamescopeOutputResolution: {
          title: 'Output / Monitor Resolution',
          flagHint: '-W <width> -H <height>',
        },
        gamescopeRefreshRate: {
          title: 'Refresh Rate / Hz Limit',
          flagHint: '-r <value>',
        },
        gamescopeUnfocusedRefreshRate: {
          title: 'Unfocused FPS Limit (Alt+Tab)',
          flagHint: '-o <fps>',
        },
        gamescopeDisplayMode: 'Display Mode',
        gamescopeForceWindowsFullscreen: 'Force Game Windows Fullscreen',
        gamescopeFilter: 'Built-in Upscaling',
        gamescopeSharpness: {
          title: 'FSR / NIS Sharpness',
          flagHint: '--sharpness <0..20>',
        },
        gamescopeAdaptiveSync: 'Adaptive Sync / FreeSync / VRR',
        gamescopeImmediateFlips: 'Immediate Flips (Low Latency)',
        gamescopeHdrEnabled: 'HDR in Gamescope',
        gamescopeHdrItmEnable: 'Inverse Tone Mapping (Auto-HDR)',
        gamescopeForceGrabCursor: 'Force Cursor Grab',
        gamescopeExposeWayland: 'Expose Wayland Socket',
        gamescopeMangoApp: 'Integrated MangoApp Overlay',
        gamescopeRt: 'Real-Time CPU Priority',
        extraArgs: {
          title: 'Game Extra Arguments (after %command%)',
          flagHint: '%command% <args>',
          placeholder: 'e.g. -dx11 +fps_max 0 -novid',
        },
        customPrefixArgs: {
          title: 'Custom Prefix Arguments (before %command%)',
          flagHint: '<custom prefix>',
          placeholder: 'e.g. MANGOHUD_CONFIG=fps_limit=60 RADV_PERFTEST=gpl',
        },
      },
      footer: {
        noOptionsTitle: 'No active options',
        emptyCommandHint: '(no active options — Steam Launch Options will be cleared)',
        copied: 'Copied',
        copy: 'Copy',
        edit: 'Edit',
        manualTitle: 'Manual command editing',
        parseManual: 'Parse',
        cancelManual: 'Cancel',
        manualPlaceholder: 'Enter custom Steam launch options...',
        syncAll: (count) => `Sync all (${count})`,
        applying: 'Applying...',
        discard: 'Discard',
        saveGlobal: 'Save',
        saveSteam: 'Apply',
        close: 'Close',
      },
    },
    settingsPanel: {
      globalProfileTitle: 'Global Profile',
      activeOptionsCount: (count) => (count === 1 ? '1 active' : `${count} active`),
      noGlobalOptions: '(no global options active)',
      openGlobalEditor: 'Open Global Profile Editor',
      managedGamesTitle: 'Managed Games',
      statGlobal: 'Global',
      statCustom: 'Custom',
      statDisabled: 'Disabled',
      syncing: 'Syncing...',
      syncGlobalGames: 'Sync Global Games',
      syncNone: 'No games are set to Global mode yet.',
      syncDone: (count) => `Global Profile re-applied to ${count} game(s) in Steam.`,
      syncError: (msg) => `Sync error: ${msg}`,
      profilesFileTitle: 'Profiles File',
      localCacheBadge: 'Local Cache',
      luaOkBadge: 'Lua OK',
      languageLabel: 'Language',
      protonManagerTitle: 'Proton Manager',
      protonManagerBtn: 'Manage Protons',
      protonManagerSummary: (salkimCount, geCount) => `Salkim: ${salkimCount} · GE-Proton: ${geCount}`,
      protonManagerUpdateBadge: 'Update',
      protonManagerRestartBadge: 'Restart',
      protonManagerBusyBadge: 'Downloading',
      protonManagerRemovingBadge: 'Removing',
      protonManagerUnavailable: 'Loading Proton builds…',
    },
    protonManager: {
      tabTitle: 'Protons',
      title: 'Proton Manager',
      subtitle: 'Download, auto-update, and remove GE-Proton and Proton Salkim (Wineland) builds.',
      familySalkim: 'Proton Salkim (Wineland)',
      familyGe: 'GE-Proton',
      refreshList: 'Refresh list',
      refreshingList: 'Refreshing…',
      alwaysUpdatedTitle: (latestName) => `Always up to date · ${latestName}`,
      alwaysUpdatedDesc: 'Keeps only 2 versions: the newest and the previous one for rollback.',
      statusNotInstalled: 'Not installed',
      statusUpToDate: (tag) => `Up to date: ${tag}`,
      statusUpdateAvailable: (newest, current) => `Update available: ${newest} (current: ${current})`,
      statusInstalledUnknown: 'Installed (unknown version)',
      statusContains: (tag) => `Contains ${tag}`,
      previousSlotTitle: (prevName) => `Previous · ${prevName}`,
      previousSlotEmpty: 'Automatically saved on the next update (max 2 versions kept).',
      previousSlotContains: (tag, variant) => `${tag}${variant ? ` · ${variant}` : ''}`,
      unknownTag: 'unknown version',
      autoUpdateLabel: 'Update automatically',
      autoUpdateDesc: 'Checks when Steam starts and every 6 hours; never interrupts a running game.',
      variantLabel: 'Build variant',
      archLabel: 'Architecture',
      installLocationLabel: 'Install folder',
      salkimVariants: {
        x86_64_v3: 'x86_64_v3 (AVX2 · Default)',
        x86_64: 'x86_64 (Compatible)',
        x86_64_wow64: 'x86_64_wow64 (WoW64)',
      },
      geArchAuto: (detected) => `Automatic (${detected})`,
      geArchX86: 'x86_64',
      geArchArm: 'aarch64 (ARM)',
      installedSectionTitle: (count) => `Installed (${count})`,
      installedEmpty: 'No numbered builds installed for this family.',
      availableSectionTitle: (count) => `Available on GitHub (${count})`,
      availableDesc: 'Verified with SHA-512 checksum when published by the release.',
      searchPlaceholder: 'Filter releases by tag…',
      loadingReleases: 'Loading releases from GitHub…',
      noReleasesMatch: (query) => `No releases match "${query}".`,
      noReleasesAvailable: 'No releases loaded yet. Click Refresh list.',
      showAllBtn: (remaining) => `Show all (+${remaining})`,
      prereleaseBadge: 'Pre-release',
      noChecksumBadge: 'No checksum',
      noBuildBtn: 'No build',
      installBtn: 'Install',
      updateBtn: 'Update',
      upToDateBtn: 'Up to date',
      installedBtn: 'Installed',
      installingBtn: 'Installing…',
      removingBtn: 'Removing…',
      queuedBtn: 'Queued',
      removeBtn: 'Remove',
      confirmRemoveBtn: 'Confirm',
      cancelBtn: 'Cancel',
      restartTitle: 'Restart Steam to apply changes',
      restartDesc: 'Steam only detects added or removed Proton folders when it starts.',
      restartBtn: 'Restart Steam',
      restartingBtn: 'Restarting…',
      restartUnavailableError: 'Steam restart API is unavailable in this window. Close and reopen Steam manually.',
      restartBlockedError: 'Steam could not restart right now (a game or sync may still be running). Close it and try again, or restart Steam manually.',
      restartNoResponseError: 'Steam did not respond to the automatic restart request. Please close and reopen Steam manually.',
      restartFailedError: (msg) => `Could not restart Steam automatically: ${msg}. Please close and reopen Steam manually.`,
      backendErrorTitle: 'Proton Manager backend unavailable',
      loadingState: 'Loading installed Proton builds…',
      stages: {
        pending: 'Starting…',
        download: (downloaded, total) => `Downloading ${downloaded} of ${total}`,
        downloadUnknown: (downloaded) => `Downloading ${downloaded}…`,
        verify: 'Verifying SHA-512 checksum…',
        extract: 'Extracting archive…',
        install: 'Installing build…',
        remove: 'Removing build…',
      },
      jobLabelInstall: (target) => `Installing ${target}`,
      jobLabelRemove: (target) => `Removing ${target}`,
      queuedInstallDesc: 'Queued for installation',
      queuedRemoveDesc: 'Queued for removal',
      toastTitleOk: 'Proton Manager',
      toastTitleFail: 'Proton Manager: failed',
    },
    actionBar: {
      buttonTitle: 'Proton & Gamescope Launch Manager',
      badgeActiveTitle: 'Active configuration in Proton & Gamescope Launch Manager',
    },
    plugin: {
      globalWindowTitle: 'Proton & Gamescope Launch Manager — Global Profile',
      protonManagerWindowTitle: 'Proton & Gamescope Launch Manager — Protons',
    },
    cleanup: {
      tabTitle: 'Full Removal',
      title: 'Full Removal (Clean Uninstall)',
      subtitle: 'Removes everything the plugin configured or downloaded before disabling or uninstalling it.',
      whatWillBeRemovedTitle: 'What will be removed:',
      items: [
        'Plugin-managed Launch Options in Steam (preserving per-game extra arguments).',
        'Managed launch_arguments in Faugus Launcher (keeping game_arguments and Steam shortcuts intact).',
        'ANR FG add-on files from game prefixes and the shared ANR cache (~/.cache/proton-launch-manager/anr).',
        'Saved profiles.json, proton-manager.json, temporary download files, and local browser cache. Installed Proton builds in compatibilitytools.d are NOT removed.',
      ],
      startBtn: 'Remove all plugin data',
      confirmTitle: 'Are you sure? This action cannot be undone.',
      confirmBtn: 'Yes, remove everything',
      cancelBtn: 'Cancel',
      runningBtn: 'Removing...',
      doneSummary: (steamCount, faugusCount, anrCount) =>
        `Cleanup finished: ${steamCount} Steam game(s), ${faugusCount} Faugus game(s), and ${anrCount} ANR prefix(es) cleaned.`,
      partialError: (msg) => `Finished with warnings: ${msg}`,
      uninstallNextStep: 'You can now safely disable or remove the plugin in Millennium -> Plugins.',
    },
  },
  'pt-BR': {
    help: {
      buttonTitle: 'Clique para ver o que esta opção faz e qual flag injeta',
      whenToUseLabel: 'Quando usar:',
      warningLabel: 'Alerta:',
    },
    controls: {
      noLimit: 'Sem limite',
      fpsSuffix: 'FPS',
      fpsPlaceholder: 'FPS',
      widthPlaceholder: 'Largura',
      heightPlaceholder: 'Altura',
      auto: 'Auto',
      hzPlaceholder: 'Hz',
      sharpnessPlaceholder: '0–20',
    },
    modal: {
      globalTitle: 'Perfil Global (Padrão)',
      subtitleGlobal: (activeCount, boundCount) =>
        `${activeCount} ${activeCount === 1 ? 'opção ativa' : 'opções ativas'} · ${boundCount === 1 ? '1 jogo vinculado' : `${boundCount} jogos vinculados`}`,
      subtitleApp: (activeCount, modeLabel, appId) =>
        `${activeCount} ${activeCount === 1 ? 'opção ativa' : 'opções ativas'} · ${modeLabel} · AppID ${appId}`,
      subtitleAppDisabled: (appId) => `Desativado · AppID ${appId}`,
      searchPlaceholder: 'Buscar opções, flags ou variáveis...',
      searchClearAria: 'Limpar busca',
      allCategories: 'Todas',
      activeOnly: 'Somente ativas',
      modeDropdownAria: 'Modo do perfil',
      modeOptions: {
        global: 'Perfil Global',
        custom: 'Personalizado',
        disabled: 'Desativado',
      },
      modes: {
        global: 'Global',
        custom: 'Personalizado',
        disabled: 'Desativado',
      },
      navAria: 'Categorias de opções',
      extrasTabTitle: 'Argumentos Extras',
      backToGame: 'Voltar para o Jogo',
      editGlobalProfile: 'Editar Perfil Global',
      reimportSteam: 'Reimportar da Steam',
      reimportFaugus: 'Reimportar do Faugus',
      faugusBadge: 'Faugus',
      resetOptions: 'Resetar opções',
      languageLabel: 'Idioma',
      loadingText: 'Carregando perfis e opções atuais da Steam...',
      closeNoticeAria: 'Fechar aviso',
      rowActive: 'Ativa',
      rowRequiresGamescope: 'Requer Gamescope',
      rowRequiresOptiscaler: 'Requer OptiScaler',
      rowInfoAria: 'Ver detalhes da opção',
      rowMoreDetails: 'Detalhes',
      rowLessDetails: 'Ocultar detalhes',
      rowWarningBadge: 'Aviso',
      optiscalerPresets: {
        title: 'Pré-configurações rápidas',
        subtitle: 'Configure OptiScaler e Frame Generation em um clique para os cenários mais comuns.',
        customHint: 'Configuração personalizada — ajuste os controles abaixo como preferir.',
      },
      emptySearchTitle: (query) => `Nenhuma opção encontrada para "${query}".`,
      emptyActiveTitle: 'Nenhuma opção está ativa no momento.',
      clearFiltersBtn: 'Mostrar todas as opções',
      banners: {
        globalInheritPrefix: 'Herdando o',
        globalProfileStrong: 'Perfil Global',
        globalInheritSuffix: '(somente leitura).',
        customizeGameBtn: 'Personalizar este jogo',
        disabledMode: 'Modo desativado — salva apenas Argumentos Extras do jogo.',
        hudConflict: 'PROTON_HUD está ativo junto com MangoHud / --mangoapp (overlays duplicados).',
        mangoGamescopeConflict:
          'MangoHud e Gamescope --mangoapp estão ambos ativos — desative o wrapper MangoHud ao usar --mangoapp.',
        anrFgOutputMismatch:
          'ANR FG está ativo, mas só entra em ação com FG Input = DLSSG via Nvngx ou FG Output = DLSSG.',
        importedFromSteam: 'Opções existentes da Steam importadas automaticamente, preservando argumentos extras.',
        importedFromFaugus: 'Opções existentes do Faugus importadas automaticamente.',
        manualArgsPreserved: (args) =>
          `Argumentos manuais preservados (${args}). Herdará o Perfil Global ao salvar.`,
        initError: (msg) => `Erro ao inicializar dados do jogo: ${msg}`,
        clonedFromGlobal: 'Opções do Perfil Global clonadas para personalização exclusiva deste jogo.',
        reimportedOk: 'Comando atual da Steam reimportado com sucesso.',
        reimportEmpty: 'Nenhuma Launch Option configurada na Steam para este jogo.',
        reimportedFaugusOk: 'Configuração atual do Faugus reimportada com sucesso.',
        reimportFaugusEmpty: 'Nenhuma opção configurada no Faugus para este jogo.',
        manualApplied: 'Comando analisado e sincronizado nos controles visuais.',
        appliedSteamWarn: (gameName, warning) =>
          `Aplicado na Steam para ${gameName}! Aviso de disco: ${warning}`,
        appliedSteamOk: (gameName) => `Launch Options aplicadas na Steam para ${gameName}.`,
        appliedFaugusWarn: (gameName, warning) =>
          `Aplicado no Faugus Launcher para ${gameName}! Aviso: ${warning}`,
        appliedFaugusOk: (gameName) => `Opções aplicadas no Faugus Launcher para ${gameName}.`,
        globalSavedLocal: (warning) => `Perfil Global atualizado em cache local (${warning}).`,
        globalSavedOk: 'Perfil Global salvo com sucesso.',
        saveFailed: (msg) => `Falha ao aplicar/salvar: ${msg}`,
        syncPartialFail: (applied, failedIds) =>
          `Perfil Global salvo, aplicado em ${applied} jogo(s), mas falhou nos AppIDs: ${failedIds.join(', ')}.`,
        syncEmpty: 'Perfil Global salvo! Nenhum jogo está registrado ainda no modo Global.',
        syncOk: (applied) => `Perfil Global salvo e sincronizado na Steam para ${applied} jogo(s).`,
        syncError: (msg) => `Erro ao sincronizar Perfil Global: ${msg}`,
        clipboardError: 'Não foi possível copiar automaticamente para a área de transferência.',
        resetGlobal: 'Opções do Perfil Global resetadas (clique em Salvar para confirmar).',
        resetGame: 'Opções deste jogo resetadas (clique em Salvar e Aplicar para confirmar).',
      },
      extrasPane: {
        title: 'Argumentos Extras e Prefixos',
        subtitle: 'Parâmetros adicionais preservados antes ou depois de %command% para este jogo.',
        preservedGamescope: 'Flags extras do Gamescope preservadas automaticamente:',
      },
      gamescopeEmptyHint:
        'Ative o Gamescope acima para configurar resolução interna e de saída, limites de Hz e sem foco, VRR/FreeSync, baixa latência, HDR e Auto-HDR, filtros FSR/NIS e nitidez, captura de cursor, socket Wayland e MangoApp.',
      anr: {
        statusInstalled: (tag) => `Instalado no prefixo${tag ? ` (${tag})` : ''}`,
        statusCached: (tag) => `Em cache${tag ? ` (${tag})` : ''} — instala ao Aplicar`,
        statusNotInstalled: 'Ainda não baixado — baixa ao Aplicar',
        statusInstalling: 'Instalando ANR FG...',
        statusSharedCount: (count) => (count === 1 ? '1 jogo' : `${count} jogos`),
        checkUpdateBtn: 'Atualizar ANR',
        removeBtn: 'Remover arquivos',
        cleanCacheBtn: 'Limpar cache',
        installFailed: (msg) => `Aviso ao instalar ANR FG: ${msg}`,
        removeFailed: (msg) => `Aviso ao remover ANR FG: ${msg}`,
        updatedOk: (tag) => `ANR FG atualizado${tag ? ` para ${tag}` : ''}.`,
        removedOk: 'ANR FG removido do prefixo deste jogo.',
        cacheCleanedOk: 'Cache compartilhado do ANR removido.',
        syncWarning: (count) => `Falha ao sincronizar ANR FG em ${count} jogo(s).`,
      },
      options: {
        protonUpscalerUpgrade: 'Upgrade Automático de Upscalers (FSR 4 / DLSS / XeSS)',
        protonUpscalerInfo: 'Diagnóstico do Upscaler na Tela',
        protonRadv: 'Driver Vulkan RADV Empacotado (Mesa Dev)',
        protonUseOptiscaler: {
          title: 'OptiScaler Automático',
          flagHint: 'PROTON_USE_OPTISCALER=<valor>',
        },
        protonUseAnrFg: 'ANR FG (Apex Neural Rendering Beta)',
        optiscalerUpscaler: {
          title: 'Upscaler Padrão',
          flagHint: 'Upscalers.*Upscaler=<valor>',
        },
        optiscalerFgInput: {
          title: 'Frame Gen Input',
          flagHint: 'FrameGen.FGInput=<valor>',
        },
        optiscalerFgOutput: {
          title: 'Frame Gen Output',
          flagHint: 'FrameGen.FGOutput=<valor>',
        },
        optiscalerFgEnabled: 'Iniciar Frame Gen Ativado',
        optiscalerHudFix: 'OptiFG HUDfix (Proteger UI)',
        optiscalerDisableHudless: {
          title: 'Modo HUDless',
          flagHint: 'FrameGen.DisableHudless=<valor>',
        },
        optiscalerShowFps: 'Overlay de FPS do OptiScaler',
        optiscalerDisableOverlay: 'Ocultar Menu OptiScaler (Insert)',
        optiscalerExtraConfig: {
          title: 'Overrides Extras (.ini)',
          flagHint: 'PROTON_OPTISCALER_CONFIG="..."',
          placeholder: 'Ex: Spoofing.Dxgi=true;Framerate.FramerateLimit=120',
        },
        protonHudLevel: {
          title: 'HUD Nativo do Proton Salkim',
          flagHint: 'PROTON_HUD=<valor>',
        },
        protonHudHide: 'Iniciar HUD oculto (Ctrl+Shift+O)',
        protonHudGraphs: 'Gráficos de frametime e latência',
        protonDxvkLowLatency: 'Baixa Latência Estendida DXVK',
        waylandPrimaryMonitor: {
          title: 'Forçar Monitor Principal no Wayland',
          flagHint: 'WAYLANDDRV_PRIMARY_MONITOR=<saída>',
          placeholder: 'Ex: DP-1',
        },
        disableWayland: 'Desativar Wayland Nativo (XWayland)',
        disablePipewire: 'Desativar Áudio PipeWire Nativo',
        protonFsr4Upgrade: 'Upgrade FSR 4 (GE-Proton)',
        protonFsr4Rdna3Upgrade: 'Upgrade FSR 4 para RDNA 3 (GE-Proton)',
        protonMlfgUpgrade: 'Upgrade Frame Generation MLFG (GE-Proton)',
        protonXessUpgrade: 'Upgrade Intel XeSS (GE-Proton)',
        protonEnableNvapi: 'Ativar NVIDIA NVAPI (DLSS / Reflex)',
        protonDlssUpgrade: 'Upgrade Automático de DLSS (GE-Proton)',
        protonEnableNgxUpdater: 'Ativar Atualizador NGX da NVIDIA',
        protonDlssIndicator: 'Indicador de Diagnóstico DLSS na Tela',
        protonHideNvidiaGpu: 'Ocultar GPU NVIDIA (Troubleshooting)',
        enableWayland: 'Ativar Wayland Nativo (GE / Experimental)',
        enableHdr: 'Habilitar HDR no Wayland',
        dxvkHdr: 'Forçar Swapchain HDR no DXVK',
        enableHdrWsi: 'Camada Vulkan HDR WSI',
        useNtsync: 'Sincronização NTSync',
        protonUseWow64: 'Modo Wine WOW64 (32-bit)',
        protonLocalShaderCache: 'Cache de Shaders Local por Jogo',
        wineDllOverrides: {
          title: 'Overrides de DLL do Wine (Mods / ReShade)',
          flagHint: 'WINEDLLOVERRIDES="<dll>=n,b;..."',
          placeholder: 'Ex: dinput8=n,b;version=n,b',
        },
        protonUseWined3d: 'Fallback para WineD3D (OpenGL)',
        protonNoD3d11: 'Desativar Direct3D 11 (Fallback DX9)',
        noEsync: 'Desativar Esync',
        noFsync: 'Desativar Fsync',
        protonLog: 'Gerar Log de Diagnóstico',
        gamemode: 'GameMode',
        mangohud: 'MangoHud',
        obsVkCapture: 'Captura OBS Vulkan (obs-vkcapture)',
        dxvkFrameRate: {
          title: 'Limitar FPS via DXVK (DX8–DX11)',
          flagHint: 'DXVK_FRAME_RATE=<número>',
        },
        vkd3dFrameRate: {
          title: 'Limitar FPS via VKD3D-Proton (DX12)',
          flagHint: 'VKD3D_FRAME_RATE=<número>',
        },
        unlimitedShaderCache: 'Cache de Shaders Expandido (12 GB)',
        gamescopeEnabled: 'Ativar Gamescope',
        gamescopeInternalResolution: {
          title: 'Resolução Interna do Jogo',
          flagHint: '-w <largura> -h <altura>',
        },
        gamescopeOutputResolution: {
          title: 'Resolução de Saída / Monitor',
          flagHint: '-W <largura> -H <altura>',
        },
        gamescopeRefreshRate: {
          title: 'Taxa de Atualização / Limite de Hz',
          flagHint: '-r <valor>',
        },
        gamescopeUnfocusedRefreshRate: {
          title: 'Limite de FPS sem Foco (Alt+Tab)',
          flagHint: '-o <fps>',
        },
        gamescopeDisplayMode: 'Modo de Exibição',
        gamescopeForceWindowsFullscreen: 'Forçar Janelas do Jogo em Tela Cheia',
        gamescopeFilter: 'Upscaling Integrado',
        gamescopeSharpness: {
          title: 'Nitidez do Filtro FSR / NIS',
          flagHint: '--sharpness <0..20>',
        },
        gamescopeAdaptiveSync: 'Adaptive Sync / FreeSync / VRR',
        gamescopeImmediateFlips: 'Immediate Flips (Baixa Latência)',
        gamescopeHdrEnabled: 'HDR no Gamescope',
        gamescopeHdrItmEnable: 'Inverse Tone Mapping (Auto-HDR)',
        gamescopeForceGrabCursor: 'Forçar Captura de Mouse',
        gamescopeExposeWayland: 'Expor Socket Wayland',
        gamescopeMangoApp: 'Overlay MangoApp Integrado',
        gamescopeRt: 'Prioridade Real-Time na CPU',
        extraArgs: {
          title: 'Argumentos Extras do Jogo (após %command%)',
          flagHint: '%command% <args>',
          placeholder: 'Ex: -dx11 +fps_max 0 -novid',
        },
        customPrefixArgs: {
          title: 'Argumentos de Prefixo Personalizados (antes do %command%)',
          flagHint: '<prefixo manual>',
          placeholder: 'Ex: MANGOHUD_CONFIG=fps_limit=60 RADV_PERFTEST=gpl',
        },
      },
      footer: {
        noOptionsTitle: 'Nenhuma opção ativa',
        emptyCommandHint: '(nenhuma opção ativa — Launch Options ficará vazia)',
        copied: 'Copiado',
        copy: 'Copiar',
        edit: 'Editar',
        manualTitle: 'Edição manual do comando',
        parseManual: 'Analisar',
        cancelManual: 'Cancelar',
        manualPlaceholder: 'Digite os parâmetros personalizados da Steam...',
        syncAll: (count) => `Sincronizar todos (${count})`,
        applying: 'Aplicando...',
        discard: 'Descartar',
        saveGlobal: 'Salvar',
        saveSteam: 'Aplicar',
        close: 'Fechar',
      },
    },
    settingsPanel: {
      globalProfileTitle: 'Perfil Global',
      activeOptionsCount: (count) => (count === 1 ? '1 ativa' : `${count} ativas`),
      noGlobalOptions: '(nenhuma opção global ativa)',
      openGlobalEditor: 'Abrir Editor de Perfil Global',
      managedGamesTitle: 'Jogos Gerenciados',
      statGlobal: 'Global',
      statCustom: 'Custom',
      statDisabled: 'Desativ.',
      syncing: 'Sincronizando...',
      syncGlobalGames: 'Sincronizar Jogos Globais',
      syncNone: 'Nenhum jogo está marcado no modo Padrão Global ainda.',
      syncDone: (count) => `Perfil Global reaplicado em ${count} jogo(s) na Steam.`,
      syncError: (msg) => `Erro ao sincronizar: ${msg}`,
      profilesFileTitle: 'Arquivo de Perfis',
      localCacheBadge: 'Cache Local',
      luaOkBadge: 'Lua OK',
      languageLabel: 'Idioma',
      protonManagerTitle: 'Gerenciador de Proton',
      protonManagerBtn: 'Gerenciar Protons',
      protonManagerSummary: (salkimCount, geCount) => `Salkim: ${salkimCount} · GE-Proton: ${geCount}`,
      protonManagerUpdateBadge: 'Atualização',
      protonManagerRestartBadge: 'Reiniciar',
      protonManagerBusyBadge: 'Baixando',
      protonManagerRemovingBadge: 'Removendo',
      protonManagerUnavailable: 'Carregando builds de Proton…',
    },
    protonManager: {
      tabTitle: 'Protons',
      title: 'Gerenciador de Proton',
      subtitle: 'Baixe, mantenha atualizado e remova builds do GE-Proton e Proton Salkim (Wineland).',
      familySalkim: 'Proton Salkim (Wineland)',
      familyGe: 'GE-Proton',
      refreshList: 'Atualizar lista',
      refreshingList: 'Atualizando…',
      alwaysUpdatedTitle: (latestName) => `Sempre atualizado · ${latestName}`,
      alwaysUpdatedDesc: 'Mantém sempre no máximo 2 versões: a mais nova e a anterior para rollback.',
      statusNotInstalled: 'Não instalado',
      statusUpToDate: (tag) => `Atualizado: ${tag}`,
      statusUpdateAvailable: (newest, current) => `Atualização disponível: ${newest} (atual: ${current})`,
      statusInstalledUnknown: 'Instalado (versão desconhecida)',
      statusContains: (tag) => `Contém ${tag}`,
      previousSlotTitle: (prevName) => `Anterior · ${prevName}`,
      previousSlotEmpty: 'Salva automaticamente na próxima atualização (máx. 2 versões).',
      previousSlotContains: (tag, variant) => `${tag}${variant ? ` · ${variant}` : ''}`,
      unknownTag: 'versão desconhecida',
      autoUpdateLabel: 'Atualizar automaticamente',
      autoUpdateDesc: 'Verifica ao iniciar a Steam e a cada 6 horas; nunca interrompe um jogo em execução.',
      variantLabel: 'Variante do build',
      archLabel: 'Arquitetura',
      installLocationLabel: 'Pasta de instalação',
      salkimVariants: {
        x86_64_v3: 'x86_64_v3 (AVX2 · Padrão)',
        x86_64: 'x86_64 (Compatível)',
        x86_64_wow64: 'x86_64_wow64 (WoW64)',
      },
      geArchAuto: (detected) => `Automática (${detected})`,
      geArchX86: 'x86_64',
      geArchArm: 'aarch64 (ARM)',
      installedSectionTitle: (count) => `Instalados (${count})`,
      installedEmpty: 'Nenhuma versão numerada instalada para esta família.',
      availableSectionTitle: (count) => `Versões disponíveis no GitHub (${count})`,
      availableDesc: 'Verificadas com checksum SHA-512 quando publicado pela release.',
      searchPlaceholder: 'Filtrar versões por tag…',
      loadingReleases: 'Carregando versões do GitHub…',
      noReleasesMatch: (query) => `Nenhuma versão corresponde a "${query}".`,
      noReleasesAvailable: 'Nenhuma versão carregada ainda. Clique em Atualizar lista.',
      showAllBtn: (remaining) => `Mostrar todas (+${remaining})`,
      prereleaseBadge: 'Pré-lançamento',
      noChecksumBadge: 'Sem checksum',
      noBuildBtn: 'Sem build',
      installBtn: 'Instalar',
      updateBtn: 'Atualizar',
      upToDateBtn: 'Atualizado',
      installedBtn: 'Instalado',
      installingBtn: 'Instalando…',
      removingBtn: 'Removendo…',
      queuedBtn: 'Na fila',
      removeBtn: 'Remover',
      confirmRemoveBtn: 'Confirmar',
      cancelBtn: 'Cancelar',
      restartTitle: 'Reinicie a Steam para aplicar as alterações',
      restartDesc: 'A Steam só detecta pastas de Proton adicionadas ou removidas ao iniciar.',
      restartBtn: 'Reiniciar Steam',
      restartingBtn: 'Reiniciando…',
      restartUnavailableError: 'A API de reinício da Steam não está disponível nesta janela. Feche e abra a Steam manualmente.',
      restartBlockedError: 'A Steam não pôde reiniciar agora (verifique se há um jogo ou sincronização ativa). Feche-o e tente novamente ou reinicie manualmente.',
      restartNoResponseError: 'A Steam não respondeu ao pedido de reinício automático. Feche e abra a Steam manualmente.',
      restartFailedError: (msg) => `Não foi possível reiniciar a Steam automaticamente: ${msg}. Feche e abra a Steam manualmente.`,
      backendErrorTitle: 'Backend do Gerenciador de Proton indisponível',
      loadingState: 'Carregando builds de Proton instalados…',
      stages: {
        pending: 'Iniciando…',
        download: (downloaded, total) => `Baixando ${downloaded} de ${total}`,
        downloadUnknown: (downloaded) => `Baixando ${downloaded}…`,
        verify: 'Verificando checksum SHA-512…',
        extract: 'Extraindo arquivo…',
        install: 'Instalando build…',
        remove: 'Removendo build…',
      },
      jobLabelInstall: (target) => `Instalando ${target}`,
      jobLabelRemove: (target) => `Removendo ${target}`,
      queuedInstallDesc: 'Na fila para instalação',
      queuedRemoveDesc: 'Na fila para remoção',
      toastTitleOk: 'Gerenciador de Proton',
      toastTitleFail: 'Gerenciador de Proton: falha',
    },
    actionBar: {
      buttonTitle: 'Gerenciador Proton & Gamescope',
      badgeActiveTitle: 'Configuração ativa no Proton & Gamescope Launch Manager',
    },
    plugin: {
      globalWindowTitle: 'Proton & Gamescope Launch Manager — Perfil Global',
      protonManagerWindowTitle: 'Proton & Gamescope Launch Manager — Protons',
    },
    cleanup: {
      tabTitle: 'Exclusão Total',
      title: 'Exclusão Total (Limpeza Completa)',
      subtitle: 'Remove tudo o que o plugin configurou ou baixou antes de desativar ou desinstalar.',
      whatWillBeRemovedTitle: 'O que será removido:',
      items: [
        'Launch Options gerenciadas pelo plugin nos jogos da Steam (preservando argumentos extras de cada jogo).',
        'launch_arguments gerenciados no Faugus Launcher (mantendo game_arguments e atalhos na Steam intactos).',
        'Arquivos do addon ANR FG nos prefixos dos jogos e o cache compartilhado (~/.cache/proton-launch-manager/anr).',
        'Arquivos profiles.json e proton-manager.json salvos, temporários de download e cache local do navegador. Os Protons instalados em compatibilitytools.d NÃO são removidos.',
      ],
      startBtn: 'Excluir tudo do plugin',
      confirmTitle: 'Tem certeza? Essa ação não pode ser desfeita.',
      confirmBtn: 'Sim, excluir tudo',
      cancelBtn: 'Cancelar',
      runningBtn: 'Excluindo...',
      doneSummary: (steamCount, faugusCount, anrCount) =>
        `Limpeza concluída: ${steamCount} jogo(s) Steam, ${faugusCount} jogo(s) Faugus e ${anrCount} prefixo(s) ANR limpos.`,
      partialError: (msg) => `Concluído com avisos: ${msg}`,
      uninstallNextStep: 'Agora você já pode desativar ou remover o plugin em Millennium -> Plugins.',
    },
  },
};

export function getUiStrings(lang: UiLanguage = 'en'): UiStrings {
  return UI_STRINGS_BY_LANG[lang];
}
