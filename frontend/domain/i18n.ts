import type { UiLanguage } from './types';

export interface UiStrings {
  help: {
    buttonTitle: string;
    buttonAriaPrefix: string;
    dialogAriaPrefix: string;
    closeAria: string;
    whatItDoesLabel: string;
    flagLabel: string;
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
  };
  modal: {
    globalTitle: string;
    boundGamesCount: (count: number) => string;
    modeLabel: string;
    modeGroupAria: string;
    modes: {
      global: string;
      custom: string;
      disabled: string;
    };
    navAria: string;
    extrasTabTitle: string;
    extrasActiveTitle: string;
    backToGame: string;
    editGlobalProfile: string;
    reimportSteam: string;
    resetOptions: string;
    languageLabel: string;
    loadingText: string;
    closeNoticeAria: string;
    banners: {
      globalInheritPrefix: string;
      globalProfileStrong: string;
      globalInheritSuffix: string;
      customizeGameBtn: string;
      disabledMode: string;
      hudConflict: string;
      importedFromSteam: string;
      manualArgsPreserved: (args: string) => string;
      initError: (msg: string) => string;
      clonedFromGlobal: string;
      reimportedOk: string;
      reimportEmpty: string;
      manualApplied: string;
      appliedSteamWarn: (gameName: string, warning: string) => string;
      appliedSteamOk: (gameName: string) => string;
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
    groups: {
      upscalingDrivers: string;
      hudLatency: string;
      waylandAudio: string;
      featuresCompat: string;
      diagnostics: string;
      resolutionDisplay: string;
      syncHdrCursor: string;
    };
    gamescopeEmptyHint: string;
    options: {
      protonUpscalerUpgrade: string;
      protonUpscalerInfo: string;
      protonRadv: string;
      protonUseOptiscaler: { title: string; flagHint: string };
      protonHudLevel: { title: string; flagHint: string };
      protonHudHide: string;
      protonHudGraphs: string;
      protonDxvkLowLatency: string;
      waylandPrimaryMonitor: { title: string; flagHint: string; placeholder: string };
      disableWayland: string;
      disablePipewire: string;
      protonFsr4Upgrade: string;
      protonMlfgUpgrade: string;
      enableWayland: string;
      enableHdr: string;
      useNtsync: string;
      noEsync: string;
      noFsync: string;
      protonLog: string;
      gamemode: string;
      mangohud: string;
      dxvkFrameRate: { title: string; flagHint: string };
      unlimitedShaderCache: string;
      gamescopeEnabled: string;
      gamescopeInternalResolution: { title: string; flagHint: string };
      gamescopeOutputResolution: { title: string; flagHint: string };
      gamescopeRefreshRate: { title: string; flagHint: string };
      gamescopeDisplayMode: string;
      gamescopeFilter: string;
      gamescopeAdaptiveSync: string;
      gamescopeImmediateFlips: string;
      gamescopeHdrEnabled: string;
      gamescopeForceGrabCursor: string;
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
      applyToControls: string;
      done: string;
      manualPlaceholder: string;
      disabledMeta: string;
      activeOptionsCount: (count: number) => string;
      syncAll: (count: number) => string;
      applying: string;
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
  };
  actionBar: {
    buttonTitle: string;
    badgeActiveTitle: string;
  };
  plugin: {
    globalWindowTitle: string;
  };
}

const UI_STRINGS_BY_LANG: Record<UiLanguage, UiStrings> = {
  en: {
    help: {
      buttonTitle: 'Click to see what this option does and which flag it injects',
      buttonAriaPrefix: 'Help about',
      dialogAriaPrefix: 'Help:',
      closeAria: 'Close help',
      whatItDoesLabel: 'What it does:',
      flagLabel: 'Injected variable / flag:',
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
    },
    modal: {
      globalTitle: 'Global Profile (Default)',
      boundGamesCount: (count) => (count === 1 ? '1 linked game' : `${count} linked games`),
      modeLabel: 'Game mode',
      modeGroupAria: 'Operation mode',
      modes: {
        global: 'Global',
        custom: 'Custom',
        disabled: 'Disabled',
      },
      navAria: 'Option categories',
      extrasTabTitle: 'Extra Arguments',
      extrasActiveTitle: 'Active arguments',
      backToGame: 'Back to Game',
      editGlobalProfile: 'Edit Global Profile',
      reimportSteam: 'Re-import from Steam',
      resetOptions: 'Reset options',
      languageLabel: 'Language',
      loadingText: 'Loading profiles and current Steam options...',
      closeNoticeAria: 'Dismiss notice',
      banners: {
        globalInheritPrefix: 'Inheriting the',
        globalProfileStrong: 'Global Profile',
        globalInheritSuffix: '(read-only).',
        customizeGameBtn: 'Customize this game',
        disabledMode: 'Disabled mode — saves only game Extra Arguments.',
        hudConflict: 'PROTON_HUD and MangoHud are both active (duplicate overlays).',
        importedFromSteam: 'Existing Steam Launch Options were imported automatically, preserving extra arguments.',
        manualArgsPreserved: (args) =>
          `Manual arguments preserved (${args}). Will inherit the Global Profile when saved.`,
        initError: (msg) => `Failed to initialize game data: ${msg}`,
        clonedFromGlobal: 'Global Profile options cloned for per-game customization.',
        reimportedOk: 'Current Steam command re-imported successfully.',
        reimportEmpty: 'No Launch Options configured in Steam for this game.',
        manualApplied: 'Command parsed and applied to visual controls.',
        appliedSteamWarn: (gameName, warning) =>
          `Applied in Steam for ${gameName}! Disk warning: ${warning}`,
        appliedSteamOk: (gameName) => `Launch Options applied in Steam for ${gameName}.`,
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
      groups: {
        upscalingDrivers: 'Upscaling & Drivers',
        hudLatency: 'HUD & Latency',
        waylandAudio: 'Wayland & Audio',
        featuresCompat: 'Features & Compatibility',
        diagnostics: 'Diagnostics & Troubleshooting',
        resolutionDisplay: 'Resolution & Display',
        syncHdrCursor: 'Sync, HDR & Cursor',
      },
      gamescopeEmptyHint:
        'Enable Gamescope above to configure internal and output resolution, refresh rate in Hz, VRR/FreeSync, low latency, HDR, FSR/NIS filters, and cursor grab.',
      options: {
        protonUpscalerUpgrade: 'Automatic Upscaler Upgrade (FSR 4 / DLSS / XeSS)',
        protonUpscalerInfo: 'On-Screen Upscaler Diagnostics',
        protonRadv: 'Bundled RADV Vulkan Driver (Mesa Dev)',
        protonUseOptiscaler: {
          title: 'Automatic OptiScaler',
          flagHint: 'PROTON_USE_OPTISCALER=<value>',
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
        protonMlfgUpgrade: 'MLFG Frame Generation Upgrade (GE-Proton)',
        enableWayland: 'Enable Native Wayland (GE / Experimental)',
        enableHdr: 'Enable HDR on Wayland',
        useNtsync: 'NTSync Synchronization',
        noEsync: 'Disable Esync',
        noFsync: 'Disable Fsync',
        protonLog: 'Generate Diagnostic Log',
        gamemode: 'GameMode',
        mangohud: 'MangoHud',
        dxvkFrameRate: {
          title: 'Limit FPS via DXVK',
          flagHint: 'DXVK_FRAME_RATE=<number>',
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
        gamescopeDisplayMode: 'Display Mode',
        gamescopeFilter: 'Built-in Upscaling',
        gamescopeAdaptiveSync: 'Adaptive Sync / FreeSync / VRR',
        gamescopeImmediateFlips: 'Immediate Flips (Low Latency)',
        gamescopeHdrEnabled: 'HDR in Gamescope',
        gamescopeForceGrabCursor: 'Force Cursor Grab',
        extraArgs: {
          title: 'Game Extra Arguments (after %command%)',
          flagHint: '%command% <args>',
          placeholder: 'e.g. -dx11 +fps_max 0 -novid',
        },
        customPrefixArgs: {
          title: 'Custom Prefix Arguments (before %command%)',
          flagHint: '<custom prefix>',
          placeholder: 'e.g. MANGOHUD_CONFIG=fps_limit=60 OBS_VKCAPTURE=1',
        },
      },
      footer: {
        noOptionsTitle: 'No active options',
        emptyCommandHint: '(no active options — Steam Launch Options will be cleared)',
        copied: 'Copied ✓',
        copy: 'Copy',
        edit: 'Edit',
        manualTitle: 'Manual command editing',
        applyToControls: 'Apply to controls',
        done: 'Done',
        manualPlaceholder: '(No active options — Steam Launch Options will be cleared)',
        disabledMeta: 'Disabled mode',
        activeOptionsCount: (count) => (count === 1 ? '1 active option' : `${count} active options`),
        syncAll: (count) => `Sync all (${count})`,
        applying: 'Applying...',
        saveGlobal: 'Save Global Profile',
        saveSteam: 'Save & Apply to Steam',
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
    },
    actionBar: {
      buttonTitle: 'Proton & Gamescope Launch Manager',
      badgeActiveTitle: 'Active configuration in Proton & Gamescope Launch Manager',
    },
    plugin: {
      globalWindowTitle: 'Proton & Gamescope Launch Manager — Global Profile',
    },
  },
  'pt-BR': {
    help: {
      buttonTitle: 'Clique para ver o que esta opção faz e qual flag injeta',
      buttonAriaPrefix: 'Ajuda sobre',
      dialogAriaPrefix: 'Ajuda:',
      closeAria: 'Fechar ajuda',
      whatItDoesLabel: 'O que faz:',
      flagLabel: 'Variável / Flag injetada:',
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
    },
    modal: {
      globalTitle: 'Perfil Global (Padrão)',
      boundGamesCount: (count) => (count === 1 ? '1 jogo vinculado' : `${count} jogos vinculados`),
      modeLabel: 'Modo do jogo',
      modeGroupAria: 'Modo de operação',
      modes: {
        global: 'Global',
        custom: 'Personalizado',
        disabled: 'Desativado',
      },
      navAria: 'Categorias de opções',
      extrasTabTitle: 'Argumentos Extras',
      extrasActiveTitle: 'Argumentos ativos',
      backToGame: 'Voltar para o Jogo',
      editGlobalProfile: 'Editar Perfil Global',
      reimportSteam: 'Reimportar da Steam',
      resetOptions: 'Resetar opções',
      languageLabel: 'Idioma',
      loadingText: 'Carregando perfis e opções atuais da Steam...',
      closeNoticeAria: 'Fechar aviso',
      banners: {
        globalInheritPrefix: 'Herdando o',
        globalProfileStrong: 'Perfil Global',
        globalInheritSuffix: '(somente leitura).',
        customizeGameBtn: 'Personalizar este jogo',
        disabledMode: 'Modo desativado — salva apenas Argumentos Extras do jogo.',
        hudConflict: 'PROTON_HUD e MangoHud estão ambos ativos (overlays duplicados).',
        importedFromSteam: 'Opções existentes da Steam importadas automaticamente, preservando argumentos extras.',
        manualArgsPreserved: (args) =>
          `Argumentos manuais preservados (${args}). Herdará o Perfil Global ao salvar.`,
        initError: (msg) => `Erro ao inicializar dados do jogo: ${msg}`,
        clonedFromGlobal: 'Opções do Perfil Global clonadas para personalização exclusiva deste jogo.',
        reimportedOk: 'Comando atual da Steam reimportado com sucesso.',
        reimportEmpty: 'Nenhuma Launch Option configurada na Steam para este jogo.',
        manualApplied: 'Comando analisado e sincronizado nos controles visuais.',
        appliedSteamWarn: (gameName, warning) =>
          `Aplicado na Steam para ${gameName}! Aviso de disco: ${warning}`,
        appliedSteamOk: (gameName) => `Launch Options aplicadas na Steam para ${gameName}.`,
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
      groups: {
        upscalingDrivers: 'Upscaling & Drivers',
        hudLatency: 'HUD & Latência',
        waylandAudio: 'Wayland & Áudio',
        featuresCompat: 'Recursos & Compatibilidade',
        diagnostics: 'Diagnóstico & Troubleshooting',
        resolutionDisplay: 'Resolução & Tela',
        syncHdrCursor: 'Sync, HDR & Cursor',
      },
      gamescopeEmptyHint:
        'Ative o Gamescope acima para configurar resolução interna e de saída, taxa de atualização em Hz, VRR/FreeSync, baixa latência, HDR, filtros FSR/NIS e captura de cursor.',
      options: {
        protonUpscalerUpgrade: 'Upgrade Automático de Upscalers (FSR 4 / DLSS / XeSS)',
        protonUpscalerInfo: 'Diagnóstico do Upscaler na Tela',
        protonRadv: 'Driver Vulkan RADV Empacotado (Mesa Dev)',
        protonUseOptiscaler: {
          title: 'OptiScaler Automático',
          flagHint: 'PROTON_USE_OPTISCALER=<valor>',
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
        protonMlfgUpgrade: 'Upgrade Frame Generation MLFG (GE-Proton)',
        enableWayland: 'Ativar Wayland Nativo (GE / Experimental)',
        enableHdr: 'Habilitar HDR no Wayland',
        useNtsync: 'Sincronização NTSync',
        noEsync: 'Desativar Esync',
        noFsync: 'Desativar Fsync',
        protonLog: 'Gerar Log de Diagnóstico',
        gamemode: 'GameMode',
        mangohud: 'MangoHud',
        dxvkFrameRate: {
          title: 'Limitar FPS via DXVK',
          flagHint: 'DXVK_FRAME_RATE=<número>',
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
        gamescopeDisplayMode: 'Modo de Exibição',
        gamescopeFilter: 'Upscaling Integrado',
        gamescopeAdaptiveSync: 'Adaptive Sync / FreeSync / VRR',
        gamescopeImmediateFlips: 'Immediate Flips (Baixa Latência)',
        gamescopeHdrEnabled: 'HDR no Gamescope',
        gamescopeForceGrabCursor: 'Forçar Captura de Mouse',
        extraArgs: {
          title: 'Argumentos Extras do Jogo (após %command%)',
          flagHint: '%command% <args>',
          placeholder: 'Ex: -dx11 +fps_max 0 -novid',
        },
        customPrefixArgs: {
          title: 'Argumentos de Prefixo Personalizados (antes do %command%)',
          flagHint: '<prefixo manual>',
          placeholder: 'Ex: MANGOHUD_CONFIG=fps_limit=60 OBS_VKCAPTURE=1',
        },
      },
      footer: {
        noOptionsTitle: 'Nenhuma opção ativa',
        emptyCommandHint: '(nenhuma opção ativa — Launch Options ficará vazia)',
        copied: 'Copiado ✓',
        copy: 'Copiar',
        edit: 'Editar',
        manualTitle: 'Edição manual do comando',
        applyToControls: 'Aplicar nos controles',
        done: 'Concluir',
        manualPlaceholder: '(Nenhuma opção ativa — Launch Options da Steam ficará vazia)',
        disabledMeta: 'Modo desativado',
        activeOptionsCount: (count) => (count === 1 ? '1 opção ativa' : `${count} opções ativas`),
        syncAll: (count) => `Sincronizar todos (${count})`,
        applying: 'Aplicando...',
        saveGlobal: 'Salvar Perfil Global',
        saveSteam: 'Salvar e Aplicar na Steam',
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
    },
    actionBar: {
      buttonTitle: 'Gerenciador Proton & Gamescope',
      badgeActiveTitle: 'Configuração ativa no Proton & Gamescope Launch Manager',
    },
    plugin: {
      globalWindowTitle: 'Proton & Gamescope Launch Manager — Perfil Global',
    },
  },
};

export function getUiStrings(lang: UiLanguage = 'en'): UiStrings {
  return UI_STRINGS_BY_LANG[lang];
}
