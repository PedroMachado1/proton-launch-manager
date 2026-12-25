import { DialogButton, DialogButtonPrimary, Dropdown, ModalRoot, Spinner } from '@steambrew/client';
import {
  Fragment,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import {
  detectOptiscalerQuickPreset,
  DLL_OVERRIDE_PRESETS,
  DXVK_FPS_PRESETS,
  GAMESCOPE_SHARPNESS_PRESETS,
  GAMESCOPE_UNFOCUSED_FPS_PRESETS,
  getGamescopeDisplayOptions,
  getGamescopeFilterOptions,
  getOptiscalerDisableHudlessOptions,
  getOptiscalerFgInputOptions,
  getOptiscalerFgOutputOptions,
  getOptiscalerOptions,
  getOptiscalerQuickPresets,
  getOptiscalerUpscalerOptions,
  getProtonHudOptions,
  getSectionsMeta,
  REFRESH_RATE_PRESETS,
  type HelpKey,
} from '../domain/catalog';
import {
  buildLaunchCommand,
  countActiveOptionsBySection,
  hasDllOverridePreset,
  resetOptionsPreservingDefaults,
  resolveEffectiveOptiscalerMode,
  sumSectionCounts,
  toggleDllOverridePreset,
} from '../domain/commandBuilder';
import {
  buildFaugusLaunchFields,
  isFaugusNonProtonRunner,
  parseFaugusGameToCommand,
} from '../domain/faugus';
import { parseLaunchCommand } from '../domain/commandParser';
import { getUiStrings } from '../domain/i18n';
import {
  countActiveBySection,
  countActiveDescriptors,
  filterOptionDescriptors,
  type CategoryFilterId,
  type FilteredOptionItem,
  type OptionDescriptorSection,
} from '../domain/optionList';
import {
  getGlobalBoundAppIds,
  normalizeLanguage,
} from '../domain/profiles';
import {
  createDefaultLaunchOptions,
  createDefaultProfilesStore,
  type AppProfileMode,
  type LaunchOptionsConfig,
  type ProfilesStore,
  type UiLanguage,
} from '../domain/types';
import {
  cleanAnrCache,
  getAnrStatus,
  installAnrForApp,
  removeAnrForApp,
  type AnrStatus,
} from '../services/anrManager';
import {
  getFaugusGame,
  resolveFaugusContextForApp,
  updateFaugusGame,
  type ResolvedFaugusContext,
} from '../services/faugusManager';
import { syncGlobalBoundApps } from '../services/globalSync';
import { purgeAllPluginData, type PluginPurgeResult } from '../services/pluginCleanup';
import {
  getCachedStore,
  getCurrentLanguage,
  loadProfilesStore,
  saveProfilesStore,
  setUiLanguage,
} from '../services/profileStorage';
import {
  copyToClipboard,
  getAppDisplayName,
  getSteamLaunchOptions,
  setSteamLaunchOptions,
} from '../services/steamApps';
import { hasAnyProtonUpdate } from '../domain/protonManager';
import {
  getCachedProtonManagerState,
  subscribeProtonManagerState,
} from '../services/protonManager';
import {
  ArrowLeftIcon,
  CheckIcon,
  CopyIcon,
  DownloadIcon,
  EditIcon,
  ErrorIcon,
  GlobeIcon,
  InfoIcon,
  RefreshIcon,
  ResetIcon,
  SearchIcon,
  SectionIcon,
  SuccessIcon,
  TrashIcon,
  WarningIcon,
} from './Icons';
import {
  OptionDropdownRow,
  OptionPresetNumberRow,
  OptionResolutionRow,
  OptionTextRow,
  OptionToggleRow,
} from './OptionControls';
import { ProtonManagerPane } from './ProtonManagerPane';
import { MODAL_STYLES } from './styles';

export interface LaunchManagerModalProps {
  appId?: number;
  initialView?: 'app' | 'global';
  initialCategory?: CategoryFilterId | 'protons' | 'cleanup';
  parentWindow?: Window;
  closeModal?: () => void;
}

interface StatusBanner {
  type: 'info' | 'warn' | 'success' | 'error';
  text: string;
}

interface EditorSnapshot {
  draftGlobal: LaunchOptionsConfig;
  appMode: AppProfileMode;
  appOptions: LaunchOptionsConfig;
  extraArgs: string;
  customPrefixArgs: string;
  customGamescopeArgs: string;
}

const HAS_NATIVE_MODAL_ROOT =
  typeof ModalRoot === 'function' || (ModalRoot !== null && typeof ModalRoot === 'object');

type BooleanOptionKey = {
  [K in keyof LaunchOptionsConfig]: LaunchOptionsConfig[K] extends boolean ? K : never;
}[keyof LaunchOptionsConfig];

const BOOLEAN_KEY_MAP: Partial<Record<HelpKey, BooleanOptionKey>> = {
  protonUpscalerUpgrade: 'protonUpscalerUpgrade',
  protonUpscalerInfo: 'protonUpscalerInfo',
  protonRadv: 'protonRadv',
  protonHudHide: 'protonHudHide',
  protonHudGraphs: 'protonHudGraphs',
  optiscalerFgEnabled: 'optiscalerFgEnabled',
  optiscalerHudFix: 'optiscalerHudFix',
  optiscalerShowFps: 'optiscalerShowFps',
  optiscalerDisableOverlay: 'optiscalerDisableOverlay',
  protonDxvkLowLatency: 'protonDxvkLowLatency',
  disableWayland: 'disableWayland',
  disablePipewire: 'disablePipewire',
  protonFsr4Upgrade: 'protonFsr4Upgrade',
  protonFsr4Rdna3Upgrade: 'protonFsr4Rdna3Upgrade',
  protonMlfgUpgrade: 'protonMlfgUpgrade',
  protonXessUpgrade: 'protonXessUpgrade',
  protonEnableNvapi: 'protonEnableNvapi',
  protonDlssUpgrade: 'protonDlssUpgrade',
  protonEnableNgxUpdater: 'protonEnableNgxUpdater',
  protonDlssIndicator: 'protonDlssIndicator',
  protonHideNvidiaGpu: 'protonHideNvidiaGpu',
  enableWayland: 'enableWayland',
  enableHdr: 'enableHdr',
  dxvkHdr: 'dxvkHdr',
  enableHdrWsi: 'enableHdrWsi',
  useNtsync: 'useNtsync',
  protonUseWow64: 'protonUseWow64',
  protonLocalShaderCache: 'protonLocalShaderCache',
  protonUseWined3d: 'protonUseWined3d',
  protonNoD3d11: 'protonNoD3d11',
  noEsync: 'noEsync',
  noFsync: 'noFsync',
  protonLog: 'protonLog',
  gamemode: 'gamemode',
  mangohud: 'mangohud',
  obsVkCapture: 'obsVkCapture',
  unlimitedShaderCache: 'unlimitedShaderCache',
  gamescopeEnabled: 'gamescopeEnabled',
  gamescopeForceWindowsFullscreen: 'gamescopeForceWindowsFullscreen',
  gamescopeAdaptiveSync: 'gamescopeAdaptiveSync',
  gamescopeImmediateFlips: 'gamescopeImmediateFlips',
  gamescopeHdrItmEnable: 'gamescopeHdrItmEnable',
  gamescopeForceGrabCursor: 'gamescopeForceGrabCursor',
  gamescopeExposeWayland: 'gamescopeExposeWayland',
  gamescopeMangoApp: 'gamescopeMangoApp',
  gamescopeRt: 'gamescopeRt',
};

function optionsEqual(a: LaunchOptionsConfig, b: LaunchOptionsConfig): boolean {
  const keys = Object.keys(a) as Array<keyof LaunchOptionsConfig>;
  for (const k of keys) {
    if (a[k] !== b[k]) return false;
  }
  return true;
}

function snapshotsEqual(a: EditorSnapshot, b: EditorSnapshot): boolean {
  return (
    a.appMode === b.appMode &&
    a.extraArgs === b.extraArgs &&
    a.customPrefixArgs === b.customPrefixArgs &&
    a.customGamescopeArgs === b.customGamescopeArgs &&
    optionsEqual(a.draftGlobal, b.draftGlobal) &&
    optionsEqual(a.appOptions, b.appOptions)
  );
}

function ModalFrame({
  closeModal,
  children,
}: {
  closeModal?: () => void;
  children: ReactNode;
}) {
  if (HAS_NATIVE_MODAL_ROOT) {
    return (
      <ModalRoot
        onCancel={closeModal}
        closeModal={closeModal}
        bAllowFullSize
        className="plm-modal-dialog"
        modalClassName="plm-modal-shell"
      >
        {children}
      </ModalRoot>
    );
  }
  return <div className="plm-modal-fallback">{children}</div>;
}

export function LaunchManagerModal({
  appId,
  initialView = appId ? 'app' : 'global',
  initialCategory,
  parentWindow,
  closeModal,
}: LaunchManagerModalProps) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [isPopout, setIsPopout] = useState<boolean>(HAS_NATIVE_MODAL_ROOT);
  const [viewContext, setViewContext] = useState<'app' | 'global'>(
    appId ? initialView : 'global',
  );
  const [category, setCategory] = useState<CategoryFilterId | 'protons' | 'cleanup'>(
    initialCategory ?? 'salkim',
  );
  const [protonHasBadge, setProtonHasBadge] = useState<boolean>(() => {
    const pm = getCachedProtonManagerState();
    return Boolean(pm?.job || hasAnyProtonUpdate(pm) || pm?.restartRequired);
  });
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);
  const [cleanupConfirm, setCleanupConfirm] = useState<boolean>(false);
  const [cleanupBusy, setCleanupBusy] = useState<boolean>(false);
  const [cleanupResult, setCleanupResult] = useState<PluginPurgeResult | null>(null);

  const [store, setStore] = useState<ProfilesStore>(() => getCachedStore());
  const [language, setLanguage] = useState<UiLanguage>(() => getCurrentLanguage());
  const [draftGlobal, setDraftGlobal] = useState<LaunchOptionsConfig>(() =>
    createDefaultLaunchOptions(),
  );
  const [appMode, setAppMode] = useState<AppProfileMode>('global');
  const [appOptions, setAppOptions] = useState<LaunchOptionsConfig>(() =>
    createDefaultLaunchOptions(),
  );
  const [extraArgs, setExtraArgs] = useState<string>('');
  const [customPrefixArgs, setCustomPrefixArgs] = useState<string>('');
  const [customGamescopeArgs, setCustomGamescopeArgs] = useState<string>('');
  const [baseline, setBaseline] = useState<EditorSnapshot | null>(null);

  const [manualPreviewEdit, setManualPreviewEdit] = useState<boolean>(false);
  const [manualPreviewText, setManualPreviewText] = useState<string>('');
  const [copied, setCopied] = useState<boolean>(false);
  const [banner, setBanner] = useState<StatusBanner | null>(null);
  const [anrStatus, setAnrStatus] = useState<AnrStatus | null>(null);
  const [anrBusy, setAnrBusy] = useState<boolean>(false);
  const [faugusCtx, setFaugusCtx] = useState<ResolvedFaugusContext | null>(null);

  const ui = useMemo(() => getUiStrings(language), [language]);
  const m = ui.modal;
  const sectionsMeta = useMemo(() => getSectionsMeta(language), [language]);
  const protonHudOptions = useMemo(() => getProtonHudOptions(language), [language]);
  const optiscalerOptions = useMemo(() => getOptiscalerOptions(language), [language]);
  const optiscalerUpscalerOptions = useMemo(
    () => getOptiscalerUpscalerOptions(language),
    [language],
  );
  const optiscalerFgInputOptions = useMemo(
    () => getOptiscalerFgInputOptions(language),
    [language],
  );
  const optiscalerFgOutputOptions = useMemo(
    () => getOptiscalerFgOutputOptions(language),
    [language],
  );
  const optiscalerDisableHudlessOptions = useMemo(
    () => getOptiscalerDisableHudlessOptions(language),
    [language],
  );
  const optiscalerQuickPresets = useMemo(
    () => getOptiscalerQuickPresets(language),
    [language],
  );
  const gamescopeDisplayOptions = useMemo(() => getGamescopeDisplayOptions(language), [language]);
  const gamescopeFilterOptions = useMemo(() => getGamescopeFilterOptions(language), [language]);

  const gameName = useMemo(
    () => (appId ? getAppDisplayName(appId) : m.globalTitle),
    [appId, m.globalTitle],
  );

  useEffect(() => {
    if (!HAS_NATIVE_MODAL_ROOT) {
      setIsPopout(false);
      return;
    }
    const hostWin = rootRef.current?.ownerDocument?.defaultView;
    if (!hostWin) return;
    const opener = parentWindow ?? window;
    setIsPopout(hostWin !== opener && !hostWin.name?.startsWith('SP Desktop_'));
  }, [parentWindow]);

  useEffect(() => {
    return subscribeProtonManagerState((pm) => {
      setProtonHasBadge(Boolean(pm?.job || hasAnyProtonUpdate(pm) || pm?.restartRequired));
    });
  }, []);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function hydrate() {
      setLoading(true);
      const loadedStore = await loadProfilesStore(true);
      if (cancelled) return;

      const resolvedLang = normalizeLanguage(loadedStore.language);
      const loadStrings = getUiStrings(resolvedLang).modal;

      let nextAppMode: AppProfileMode = 'global';
      let nextAppOptions: LaunchOptionsConfig = { ...loadedStore.global };
      let nextExtraArgs = '';
      let nextCustomPrefixArgs = '';
      let nextCustomGamescopeArgs = '';

      let detectedFaugus: ResolvedFaugusContext | null = null;

      if (appId) {
        const key = String(appId);
        const existingApp = loadedStore.apps[key];
        detectedFaugus = await resolveFaugusContextForApp(appId, existingApp);
        if (cancelled) return;

        if (existingApp) {
          nextAppMode = existingApp.mode;
          nextAppOptions = existingApp.options;
          nextExtraArgs = existingApp.extraArgs;
          nextCustomPrefixArgs = existingApp.customPrefixArgs ?? '';
          nextCustomGamescopeArgs = existingApp.customGamescopeArgs ?? '';
          if (
            detectedFaugus &&
            !existingApp.faugusGameId &&
            existingApp.extraArgs.trim() === detectedFaugus.cleanSteamLaunchOptions.trim()
          ) {
            nextExtraArgs = (detectedFaugus.game.game_arguments ?? '').trim();
          }
        } else if (detectedFaugus) {
          const parsed = parseFaugusGameToCommand(
            detectedFaugus.game,
            detectedFaugus.legacySteamPrefix,
          );
          if (parsed.hasManagedFlags) {
            nextAppMode = 'custom';
            nextAppOptions = parsed.options;
            nextExtraArgs = parsed.extraArgs;
            nextCustomPrefixArgs = parsed.customPrefixArgs;
            nextCustomGamescopeArgs = parsed.customGamescopeArgs;
            setBanner({
              type: 'info',
              text: loadStrings.banners.importedFromFaugus,
            });
          } else {
            nextAppMode = 'global';
            nextAppOptions = { ...loadedStore.global };
            nextExtraArgs = parsed.extraArgs;
            nextCustomPrefixArgs = parsed.customPrefixArgs;
            nextCustomGamescopeArgs = parsed.customGamescopeArgs;
            if (parsed.extraArgs) {
              setBanner({
                type: 'info',
                text: loadStrings.banners.manualArgsPreserved(parsed.extraArgs),
              });
            }
          }
        } else {
          const steamCurrentCmd = await getSteamLaunchOptions(appId);
          if (cancelled) return;

          if (steamCurrentCmd.trim().length > 0) {
            const parsed = parseLaunchCommand(steamCurrentCmd);
            if (parsed.hasManagedFlags) {
              nextAppMode = 'custom';
              nextAppOptions = parsed.options;
              nextExtraArgs = parsed.extraArgs;
              nextCustomPrefixArgs = parsed.customPrefixArgs;
              nextCustomGamescopeArgs = parsed.customGamescopeArgs;
              setBanner({
                type: 'info',
                text: loadStrings.banners.importedFromSteam,
              });
            } else {
              nextAppMode = 'global';
              nextAppOptions = { ...loadedStore.global };
              nextExtraArgs = parsed.extraArgs;
              nextCustomPrefixArgs = parsed.customPrefixArgs;
              nextCustomGamescopeArgs = parsed.customGamescopeArgs;
              if (parsed.extraArgs) {
                setBanner({
                  type: 'info',
                  text: loadStrings.banners.manualArgsPreserved(parsed.extraArgs),
                });
              }
            }
          }
        }
      }

      setFaugusCtx(detectedFaugus);
      setStore(loadedStore);
      setLanguage(resolvedLang);
      setDraftGlobal(loadedStore.global);
      setAppMode(nextAppMode);
      setAppOptions(nextAppOptions);
      setExtraArgs(nextExtraArgs);
      setCustomPrefixArgs(nextCustomPrefixArgs);
      setCustomGamescopeArgs(nextCustomGamescopeArgs);
      setBaseline({
        draftGlobal: { ...loadedStore.global },
        appMode: nextAppMode,
        appOptions: { ...nextAppOptions },
        extraArgs: nextExtraArgs,
        customPrefixArgs: nextCustomPrefixArgs,
        customGamescopeArgs: nextCustomGamescopeArgs,
      });
      setLoading(false);

      const status = await getAnrStatus(appId);
      if (!cancelled && status.ok) {
        setAnrStatus(status);
      }
    }

    hydrate().catch((err) => {
      if (!cancelled) {
        const msg = err instanceof Error ? err.message : String(err);
        setBanner({
          type: 'error',
          text: getUiStrings(getCurrentLanguage()).modal.banners.initError(msg),
        });
        setLoading(false);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [appId]);

  const isGlobalView = viewContext === 'global' || !appId;

  useEffect(() => {
    if (isGlobalView && category === 'extras') {
      setCategory('salkim');
    }
  }, [isGlobalView, category]);

  const activeOptions = isGlobalView
    ? draftGlobal
    : appMode === 'custom'
      ? appOptions
      : draftGlobal;
  const controlsReadOnly = !isGlobalView && appMode !== 'custom';

  const currentSnapshot: EditorSnapshot = useMemo(
    () => ({
      draftGlobal,
      appMode,
      appOptions,
      extraArgs,
      customPrefixArgs,
      customGamescopeArgs,
    }),
    [draftGlobal, appMode, appOptions, extraArgs, customPrefixArgs, customGamescopeArgs],
  );

  const generatedPreview = useMemo(() => {
    if (isGlobalView) {
      return buildLaunchCommand(draftGlobal);
    }
    if (appMode === 'disabled') {
      return extraArgs.trim();
    }
    const baseOptions = appMode === 'custom' ? appOptions : draftGlobal;
    return buildLaunchCommand(baseOptions, {
      extraArgs,
      customPrefixArgs,
      customGamescopeArgs,
    });
  }, [
    isGlobalView,
    draftGlobal,
    appMode,
    appOptions,
    extraArgs,
    customPrefixArgs,
    customGamescopeArgs,
  ]);

  const isDirty = useMemo(() => {
    if (!baseline) return false;
    return (
      !snapshotsEqual(currentSnapshot, baseline) ||
      (manualPreviewEdit && manualPreviewText.trim() !== generatedPreview)
    );
  }, [baseline, currentSnapshot, manualPreviewEdit, manualPreviewText, generatedPreview]);

  const sectionActiveCounts = useMemo(
    () => countActiveBySection(activeOptions, extraArgs, customPrefixArgs, isGlobalView),
    [activeOptions, extraArgs, customPrefixArgs, isGlobalView],
  );

  const activeCount = useMemo(
    () => countActiveDescriptors(activeOptions, extraArgs, customPrefixArgs, isGlobalView),
    [activeOptions, extraArgs, customPrefixArgs, isGlobalView],
  );

  const allVisibleCount = useMemo(
    () =>
      filterOptionDescriptors({
        options: activeOptions,
        extraArgs,
        customPrefixArgs,
        category: 'all',
        query: '',
        lang: language,
        isGlobalView,
      }).length,
    [activeOptions, extraArgs, customPrefixArgs, language, isGlobalView],
  );

  const isCleanupView = category === 'cleanup';
  const isProtonManagerView = category === 'protons';
  const isUtilityView = isCleanupView || isProtonManagerView;

  const effectiveCategory: CategoryFilterId = isUtilityView
    ? 'all'
    : searchQuery.trim() && category !== 'active'
      ? 'all'
      : category;

  const activeOptiscalerPresetId = useMemo(
    () => detectOptiscalerQuickPreset(activeOptions),
    [activeOptions],
  );

  const activeOptiscalerPresetSummary = useMemo(() => {
    const found = optiscalerQuickPresets.find((p) => p.id === activeOptiscalerPresetId);
    return found ? found.summary : m.optiscalerPresets.customHint;
  }, [optiscalerQuickPresets, activeOptiscalerPresetId, m.optiscalerPresets.customHint]);

  const filteredItems = useMemo(
    () =>
      filterOptionDescriptors({
        options: activeOptions,
        extraArgs,
        customPrefixArgs,
        category: effectiveCategory,
        query: searchQuery,
        lang: language,
        isGlobalView,
      }),
    [
      activeOptions,
      extraArgs,
      customPrefixArgs,
      effectiveCategory,
      searchQuery,
      language,
      isGlobalView,
    ],
  );

  const modeDropdownOptions = useMemo(
    () => [
      { data: 'global' as AppProfileMode, label: m.modeOptions.global },
      { data: 'custom' as AppProfileMode, label: m.modeOptions.custom },
      { data: 'disabled' as AppProfileMode, label: m.modeOptions.disabled },
    ],
    [m.modeOptions],
  );

  useEffect(() => {
    if (!manualPreviewEdit) {
      setManualPreviewText(generatedPreview);
    }
  }, [generatedPreview, manualPreviewEdit]);

  const updateActiveOptions = (patch: Partial<LaunchOptionsConfig>) => {
    if (controlsReadOnly) return;

    const applyPatch = (prev: LaunchOptionsConfig): LaunchOptionsConfig => {
      const next: LaunchOptionsConfig = { ...prev, ...patch };
      if (patch.disableWayland === true) {
        next.enableWayland = false;
      } else if (patch.enableWayland === true) {
        next.disableWayland = false;
      }
      if (patch.protonFsr4Rdna3Upgrade === true) {
        next.protonFsr4Upgrade = false;
      } else if (patch.protonFsr4Upgrade === true) {
        next.protonFsr4Rdna3Upgrade = false;
      }
      if (patch.protonUseAnrFg === true) {
        next.protonUseOptiscaler = 'nightly';
        if (prev.optiscalerFgInput === '') {
          next.optiscalerFgInput = 'NvngxFG';
          if (prev.optiscalerDisableHudless === '') {
            next.optiscalerDisableHudless = 'false';
          }
        } else if (prev.optiscalerFgInput !== 'NvngxFG' && prev.optiscalerFgOutput === '') {
          next.optiscalerFgOutput = 'DLSSG';
        }
      }

      if (patch.protonUseOptiscaler === '') {
        next.protonUseAnrFg = false;
      } else if (patch.protonUseOptiscaler === '1') {
        next.protonUseAnrFg = false;
        if (next.optiscalerFgInput === 'NvngxFG' || next.optiscalerFgInput === 'XeFG') {
          next.optiscalerFgInput = '';
        }
        if (next.optiscalerFgOutput === 'DLSSG') {
          next.optiscalerFgOutput = '';
        }
      }

      if (patch.optiscalerFgInput !== undefined) {
        if (patch.optiscalerFgInput === '') {
          next.optiscalerFgOutput = '';
          next.optiscalerFgEnabled = false;
          next.optiscalerHudFix = false;
          next.optiscalerDisableHudless = '';
        } else if (patch.optiscalerFgInput === 'NvngxFG') {
          next.protonUseOptiscaler = 'nightly';
          next.optiscalerFgOutput = '';
          next.optiscalerFgEnabled = false;
          next.optiscalerHudFix = false;
        } else if (patch.optiscalerFgInput === 'XeFG') {
          next.protonUseOptiscaler = 'nightly';
          next.optiscalerHudFix = false;
          if (prev.optiscalerFgOutput === '') {
            next.optiscalerFgOutput = 'FSRFG';
          }
        } else if (patch.optiscalerFgInput === 'Upscaler') {
          if (prev.optiscalerFgInput !== 'Upscaler') {
            next.optiscalerFgEnabled = true;
            if (prev.optiscalerFgOutput === '') {
              next.optiscalerFgOutput = 'FSRFG';
            }
          }
        } else {
          // DLSSG or FSRFG
          next.optiscalerHudFix = false;
          if (prev.optiscalerFgOutput === '') {
            next.optiscalerFgOutput = 'FSRFG';
          }
        }
      }

      if (next.optiscalerFgOutput === 'DLSSG') {
        next.protonUseOptiscaler = 'nightly';
      }

      return next;
    };

    if (isGlobalView) {
      setDraftGlobal(applyPatch);
    } else {
      setAppOptions(applyPatch);
    }
  };

  const handleLanguageChange = (nextLang: UiLanguage) => {
    setLanguage(nextLang);
    void setUiLanguage(nextLang);
  };

  const handleModeChange = (nextMode: AppProfileMode) => {
    setAppMode(nextMode);
    if (nextMode === 'custom' && appMode === 'global') {
      const totalCustom = sumSectionCounts(countActiveOptionsBySection(appOptions));
      if (totalCustom === 0) {
        setAppOptions({ ...draftGlobal });
      }
    }
  };

  const handleCloneGlobalIntoCustom = () => {
    setAppMode('custom');
    setAppOptions({ ...draftGlobal });
    setBanner({
      type: 'info',
      text: m.banners.clonedFromGlobal,
    });
  };

  const handleReimportFromSteam = async () => {
    if (!appId) return;
    if (faugusCtx) {
      const res = await getFaugusGame(faugusCtx.gameId, faugusCtx.isFlatpak);
      if (!res.ok || !res.found || !res.game) {
        setBanner({
          type: 'error',
          text: m.banners.initError(res.error || `Faugus game not found: ${faugusCtx.gameId}`),
        });
        return;
      }
      const parsed = parseFaugusGameToCommand(res.game);
      setFaugusCtx((prev) => (prev ? { ...prev, game: res.game! } : prev));
      setAppMode('custom');
      setAppOptions(parsed.options);
      setExtraArgs(parsed.extraArgs);
      setCustomPrefixArgs(parsed.customPrefixArgs);
      setCustomGamescopeArgs(parsed.customGamescopeArgs);
      const hasAny =
        parsed.hasManagedFlags ||
        Boolean(parsed.extraArgs.trim()) ||
        Boolean(parsed.customPrefixArgs.trim()) ||
        Boolean(parsed.customGamescopeArgs.trim());
      setBanner({
        type: 'info',
        text: hasAny ? m.banners.reimportedFaugusOk : m.banners.reimportFaugusEmpty,
      });
      return;
    }
    const raw = await getSteamLaunchOptions(appId);
    const parsed = parseLaunchCommand(raw);
    setAppMode('custom');
    setAppOptions(parsed.options);
    setExtraArgs(parsed.extraArgs);
    setCustomPrefixArgs(parsed.customPrefixArgs);
    setCustomGamescopeArgs(parsed.customGamescopeArgs);
    setBanner({
      type: 'info',
      text: raw.trim() ? m.banners.reimportedOk : m.banners.reimportEmpty,
    });
  };

  const handleApplyManualPreviewToControls = () => {
    const parsed = parseLaunchCommand(manualPreviewText);
    if (isGlobalView) {
      setDraftGlobal(parsed.options);
    } else {
      setAppMode('custom');
      setAppOptions(parsed.options);
      setExtraArgs(parsed.extraArgs);
      setCustomPrefixArgs(parsed.customPrefixArgs);
      setCustomGamescopeArgs(parsed.customGamescopeArgs);
    }
    setManualPreviewEdit(false);
    setBanner({
      type: 'info',
      text: m.banners.manualApplied,
    });
  };

  const handleDiscard = () => {
    if (!baseline) return;
    setDraftGlobal({ ...baseline.draftGlobal });
    setAppMode(baseline.appMode);
    setAppOptions({ ...baseline.appOptions });
    setExtraArgs(baseline.extraArgs);
    setCustomPrefixArgs(baseline.customPrefixArgs);
    setCustomGamescopeArgs(baseline.customGamescopeArgs);
    setManualPreviewEdit(false);
    setBanner(null);
  };

  const buildStoreSnapshot = (
    includeCurrentApp: boolean,
    overrides?: {
      global?: LaunchOptionsConfig;
      appMode?: AppProfileMode;
      appOptions?: LaunchOptionsConfig;
      extraArgs?: string;
      customPrefixArgs?: string;
      customGamescopeArgs?: string;
    },
  ): ProfilesStore => {
    const nextApps = { ...store.apps };
    if (includeCurrentApp && appId) {
      const existing = store.apps[String(appId)];
      nextApps[String(appId)] = {
        mode: overrides?.appMode ?? appMode,
        options: overrides?.appOptions ?? appOptions,
        extraArgs: (overrides?.extraArgs ?? extraArgs).trim(),
        customPrefixArgs: (overrides?.customPrefixArgs ?? customPrefixArgs).trim() || undefined,
        customGamescopeArgs:
          (overrides?.customGamescopeArgs ?? customGamescopeArgs).trim() || undefined,
        faugusGameId: faugusCtx?.gameId ?? existing?.faugusGameId,
        faugusFlatpak: faugusCtx ? faugusCtx.isFlatpak : existing?.faugusFlatpak,
        updatedAt: new Date().toISOString(),
      };
    }
    return {
      version: 1,
      language,
      global: overrides?.global ?? draftGlobal,
      apps: nextApps,
    };
  };

  const captureCurrentAsBaseline = (
    includeCurrentApp: boolean,
    overrides?: {
      global?: LaunchOptionsConfig;
      appMode?: AppProfileMode;
      appOptions?: LaunchOptionsConfig;
      extraArgs?: string;
      customPrefixArgs?: string;
      customGamescopeArgs?: string;
    },
  ) => {
    const nextGlobal = { ...(overrides?.global ?? draftGlobal) };
    if (!includeCurrentApp) {
      setBaseline((prev) =>
        prev
          ? { ...prev, draftGlobal: nextGlobal }
          : {
              draftGlobal: nextGlobal,
              appMode,
              appOptions: { ...appOptions },
              extraArgs,
              customPrefixArgs,
              customGamescopeArgs,
            },
      );
      return;
    }
    setBaseline({
      draftGlobal: nextGlobal,
      appMode: overrides?.appMode ?? appMode,
      appOptions: { ...(overrides?.appOptions ?? appOptions) },
      extraArgs: overrides?.extraArgs ?? extraArgs,
      customPrefixArgs: overrides?.customPrefixArgs ?? customPrefixArgs,
      customGamescopeArgs: overrides?.customGamescopeArgs ?? customGamescopeArgs,
    });
  };

  const handleSave = async () => {
    setSaving(true);
    setBanner(null);

    try {
      if (!isGlobalView && appId) {
        let nextMode = appMode;
        let nextOptions = appOptions;
        let nextExtraArgs = extraArgs;
        let nextCustomPrefixArgs = customPrefixArgs;
        let nextCustomGamescopeArgs = customGamescopeArgs;
        const finalCommand = manualPreviewEdit ? manualPreviewText.trim() : generatedPreview;

        if (manualPreviewEdit) {
          const parsed = parseLaunchCommand(finalCommand);
          nextMode =
            appMode === 'disabled' && !parsed.hasManagedFlags && !parsed.customPrefixArgs
              ? 'disabled'
              : 'custom';
          nextOptions = parsed.options;
          nextExtraArgs = parsed.extraArgs;
          nextCustomPrefixArgs = parsed.customPrefixArgs;
          nextCustomGamescopeArgs = parsed.customGamescopeArgs;
          setAppMode(nextMode);
          setAppOptions(nextOptions);
          setExtraArgs(nextExtraArgs);
          setCustomPrefixArgs(nextCustomPrefixArgs);
          setCustomGamescopeArgs(nextCustomGamescopeArgs);
          setManualPreviewEdit(false);
        }

        const nextStore = buildStoreSnapshot(true, {
          appMode: nextMode,
          appOptions: nextOptions,
          extraArgs: nextExtraArgs,
          customPrefixArgs: nextCustomPrefixArgs,
          customGamescopeArgs: nextCustomGamescopeArgs,
        });

        let steamCleanupWarn: string | null = null;
        if (faugusCtx) {
          const { launchArguments, gameArguments } = buildFaugusLaunchFields(
            nextMode === 'custom' ? nextOptions : draftGlobal,
            {
              extraArgs: nextExtraArgs,
              customPrefixArgs: nextCustomPrefixArgs,
              customGamescopeArgs: nextCustomGamescopeArgs,
            },
            nextMode === 'disabled',
          );
          const faugusRes = await updateFaugusGame({
            gameId: faugusCtx.gameId,
            isFlatpak: faugusCtx.isFlatpak,
            launchArguments,
            gameArguments,
          });
          if (!faugusRes.ok) {
            throw new Error(faugusRes.error || 'Failed to update Faugus games.json');
          }
          if (faugusCtx.hadSteamWrapper && faugusCtx.cleanSteamLaunchOptions) {
            try {
              await setSteamLaunchOptions(appId, faugusCtx.cleanSteamLaunchOptions);
              setFaugusCtx((prev) => (prev ? { ...prev, hadSteamWrapper: false } : prev));
            } catch (err) {
              steamCleanupWarn = err instanceof Error ? err.message : String(err);
            }
          }
        } else {
          await setSteamLaunchOptions(appId, finalCommand);
        }

        const persistRes = await saveProfilesStore(nextStore);
        setStore(nextStore);
        captureCurrentAsBaseline(true, {
          appMode: nextMode,
          appOptions: nextOptions,
          extraArgs: nextExtraArgs,
          customPrefixArgs: nextCustomPrefixArgs,
          customGamescopeArgs: nextCustomGamescopeArgs,
        });

        const effectiveAnr =
          nextMode === 'disabled'
            ? false
            : nextMode === 'custom'
              ? nextOptions.protonUseAnrFg
              : draftGlobal.protonUseAnrFg;

        let anrWarning: string | null = null;
        if (effectiveAnr && !(faugusCtx && isFaugusNonProtonRunner(faugusCtx.game.runner))) {
          setAnrBusy(true);
          try {
            const installRes = await installAnrForApp(appId, {
              faugusGameId: faugusCtx?.gameId,
              faugusFlatpak: faugusCtx?.isFlatpak,
            });
            if (installRes.ok) {
              setAnrStatus(installRes);
            } else {
              anrWarning = m.anr.installFailed(installRes.error || 'unknown error');
            }
          } finally {
            setAnrBusy(false);
          }
        } else {
          const currentAnr = anrStatus ?? (await getAnrStatus(appId));
          if (currentAnr.ok && currentAnr.installedForApp) {
            setAnrBusy(true);
            try {
              const removeRes = await removeAnrForApp(appId, {
                faugusGameId: faugusCtx?.gameId,
                faugusFlatpak: faugusCtx?.isFlatpak,
              });
              if (removeRes.ok) {
                setAnrStatus(removeRes);
              } else {
                anrWarning = m.anr.removeFailed(removeRes.error || 'unknown error');
              }
            } finally {
              setAnrBusy(false);
            }
          } else if (currentAnr.ok && !anrStatus) {
            setAnrStatus(currentAnr);
          }
        }

        const warnings = [persistRes.warning, steamCleanupWarn, anrWarning].filter(Boolean).join(' ');
        setBanner({
          type: warnings ? 'warn' : 'success',
          text: faugusCtx
            ? warnings
              ? m.banners.appliedFaugusWarn(gameName, warnings)
              : m.banners.appliedFaugusOk(gameName)
            : warnings
              ? m.banners.appliedSteamWarn(gameName, warnings)
              : m.banners.appliedSteamOk(gameName),
        });
      } else {
        let nextGlobal = draftGlobal;
        if (manualPreviewEdit) {
          const parsed = parseLaunchCommand(manualPreviewText);
          nextGlobal = parsed.options;
          setDraftGlobal(nextGlobal);
          setManualPreviewEdit(false);
        }

        const nextStore = buildStoreSnapshot(false, { global: nextGlobal });
        const persistRes = await saveProfilesStore(nextStore);
        setStore(nextStore);
        captureCurrentAsBaseline(false, { global: nextGlobal });
        setBanner({
          type: persistRes.warning ? 'warn' : 'success',
          text: persistRes.warning
            ? m.banners.globalSavedLocal(persistRes.warning)
            : m.banners.globalSavedOk,
        });
      }
    } catch (err) {
      setBanner({
        type: 'error',
        text: m.banners.saveFailed(err instanceof Error ? err.message : String(err)),
      });
    } finally {
      setSaving(false);
    }
  };

  const handleApplyGlobalToAllConfigured = async () => {
    setSaving(true);
    setBanner(null);

    try {
      let nextGlobal = draftGlobal;
      if (manualPreviewEdit) {
        const parsed = parseLaunchCommand(manualPreviewText);
        nextGlobal = parsed.options;
        setDraftGlobal(nextGlobal);
        setManualPreviewEdit(false);
      }

      const nextStore = buildStoreSnapshot(false, { global: nextGlobal });
      const persistRes = await saveProfilesStore(nextStore);
      setStore(nextStore);
      captureCurrentAsBaseline(false, { global: nextGlobal });

      const syncRes = await syncGlobalBoundApps(nextStore);

      const latestAnrStatus = await getAnrStatus(appId);
      if (latestAnrStatus.ok) {
        setAnrStatus(latestAnrStatus);
      }

      if (syncRes.failedIds.length > 0) {
        setBanner({
          type: 'warn',
          text: m.banners.syncPartialFail(syncRes.appliedCount, syncRes.failedIds),
        });
      } else if (syncRes.anrFailedCount > 0) {
        setBanner({
          type: 'warn',
          text: `${m.banners.syncOk(syncRes.appliedCount)} ${m.anr.syncWarning(syncRes.anrFailedCount)}`,
        });
      } else {
        setBanner({
          type: persistRes.warning ? 'warn' : 'success',
          text:
            syncRes.total === 0
              ? m.banners.syncEmpty
              : m.banners.syncOk(syncRes.appliedCount),
        });
      }
    } catch (err) {
      setBanner({
        type: 'error',
        text: m.banners.syncError(err instanceof Error ? err.message : String(err)),
      });
    } finally {
      setSaving(false);
    }
  };

  const handleCopyCommand = async () => {
    const targetWin = rootRef.current?.ownerDocument?.defaultView ?? parentWindow ?? window;
    const textToCopy = manualPreviewEdit ? manualPreviewText : generatedPreview;
    const ok = await copyToClipboard(textToCopy, targetWin);
    if (ok) {
      setCopied(true);
      if (copyTimerRef.current !== null) {
        clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = setTimeout(() => {
        setCopied(false);
        copyTimerRef.current = null;
      }, 1600);
    } else {
      setBanner({
        type: 'error',
        text: m.banners.clipboardError,
      });
    }
  };

  const handleReset = () => {
    const empty = resetOptionsPreservingDefaults();
    setManualPreviewEdit(false);
    if (isGlobalView) {
      setDraftGlobal(empty);
      setBanner({
        type: 'info',
        text: m.banners.resetGlobal,
      });
    } else {
      setAppOptions(empty);
      setCustomPrefixArgs('');
      setCustomGamescopeArgs('');
      setBanner({
        type: 'info',
        text: m.banners.resetGame,
      });
    }
  };

  const handleSearchKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Escape' && searchQuery.length > 0) {
      event.preventDefault();
      event.stopPropagation();
      setSearchQuery('');
    }
  };

  const getSectionTitle = (sec: OptionDescriptorSection): string => {
    if (sec === 'extras') return m.extrasPane.title;
    return sectionsMeta.find((s) => s.id === sec)?.shortTitle ?? sec;
  };

  const showSectionHeadings = effectiveCategory === 'all' || effectiveCategory === 'active';

  const renderOptionRow = (item: FilteredOptionItem): ReactNode => {
    const { descriptor, active, lockedByGamescope, lockedByOptiscaler } = item;
    const key = descriptor.key;
    const title = descriptor.getTitle(language);
    const flagHint = descriptor.getFlagHint(language);
    const sectionLabel = showSectionHeadings ? getSectionTitle(descriptor.section) : undefined;
    const rowDisabled = controlsReadOnly || lockedByGamescope || lockedByOptiscaler;

    const shared = {
      title,
      sectionLabel,
      flagHint,
      helpKey: key,
      lang: language,
      active,
      sub: descriptor.sub,
      lockedByGamescope,
      lockedByOptiscaler,
    };

    const boolField = BOOLEAN_KEY_MAP[key];
    if (boolField) {
      return (
        <OptionToggleRow
          key={key}
          {...shared}
          disabled={rowDisabled}
          checked={activeOptions[boolField]}
          onChange={(checked) => updateActiveOptions({ [boolField]: checked })}
        />
      );
    }

    switch (key) {
      case 'gamescopeHdrEnabled':
        return (
          <OptionToggleRow
            key={key}
            {...shared}
            disabled={rowDisabled}
            checked={activeOptions.gamescopeHdrEnabled}
            onChange={(checked) =>
              updateActiveOptions({
                gamescopeHdrEnabled: checked,
                ...(!checked ? { gamescopeHdrItmEnable: false } : {}),
              })
            }
          />
        );

      case 'protonUseOptiscaler':
        return (
          <OptionDropdownRow
            key={key}
            {...shared}
            disabled={rowDisabled}
            value={resolveEffectiveOptiscalerMode(activeOptions)}
            options={optiscalerOptions}
            onChange={(val) => updateActiveOptions({ protonUseOptiscaler: val })}
          />
        );

      case 'optiscalerUpscaler':
        return (
          <OptionDropdownRow
            key={key}
            {...shared}
            disabled={rowDisabled}
            value={activeOptions.optiscalerUpscaler}
            options={optiscalerUpscalerOptions}
            onChange={(val) => updateActiveOptions({ optiscalerUpscaler: val })}
          />
        );

      case 'optiscalerFgInput':
        return (
          <OptionDropdownRow
            key={key}
            {...shared}
            disabled={rowDisabled}
            value={activeOptions.optiscalerFgInput}
            options={optiscalerFgInputOptions}
            onChange={(val) => updateActiveOptions({ optiscalerFgInput: val })}
          />
        );

      case 'optiscalerFgOutput':
        return (
          <OptionDropdownRow
            key={key}
            {...shared}
            disabled={rowDisabled}
            value={activeOptions.optiscalerFgOutput}
            options={optiscalerFgOutputOptions}
            onChange={(val) => updateActiveOptions({ optiscalerFgOutput: val })}
          />
        );

      case 'optiscalerDisableHudless':
        return (
          <OptionDropdownRow
            key={key}
            {...shared}
            disabled={rowDisabled}
            value={activeOptions.optiscalerDisableHudless}
            options={optiscalerDisableHudlessOptions}
            onChange={(val) => updateActiveOptions({ optiscalerDisableHudless: val })}
          />
        );

      case 'optiscalerExtraConfig':
        return (
          <OptionTextRow
            key={key}
            {...shared}
            disabled={rowDisabled}
            value={activeOptions.optiscalerExtraConfig}
            placeholder={m.options.optiscalerExtraConfig.placeholder}
            onChange={(val) => updateActiveOptions({ optiscalerExtraConfig: val })}
          />
        );

      case 'protonUseAnrFg': {
        const statusText = anrBusy
          ? m.anr.statusInstalling
          : !isGlobalView && anrStatus?.installedForApp
            ? m.anr.statusInstalled(anrStatus.installedTag || anrStatus.cachedTag || '')
            : anrStatus?.hasCache
              ? m.anr.statusCached(anrStatus.cachedTag || '')
              : m.anr.statusNotInstalled;
        const sharedSuffix =
          anrStatus && (anrStatus.installedCount ?? 0) > 0
            ? ` · ${m.anr.statusSharedCount(anrStatus.installedCount ?? 0)}`
            : '';

        return (
          <OptionToggleRow
            key={key}
            {...shared}
            disabled={rowDisabled || anrBusy}
            checked={activeOptions.protonUseAnrFg}
            onChange={(checked) => updateActiveOptions({ protonUseAnrFg: checked })}
            below={
              <div className="plm-preset-row">
                <span className="plm-row-meta">{statusText}{sharedSuffix}</span>
                {!isGlobalView && appId && anrStatus?.installedForApp && (
                  <>
                    <button
                      type="button"
                      className="plm-preset-btn"
                      disabled={anrBusy || saving}
                      onClick={async () => {
                        setAnrBusy(true);
                        try {
                          const res = await installAnrForApp(appId, {
                            forceUpdate: true,
                            faugusGameId: faugusCtx?.gameId,
                            faugusFlatpak: faugusCtx?.isFlatpak,
                          });
                          if (res.ok) {
                            setAnrStatus(res);
                            setBanner({ type: 'success', text: m.anr.updatedOk(res.cachedTag || '') });
                          } else {
                            setBanner({ type: 'warn', text: m.anr.installFailed(res.error || 'unknown error') });
                          }
                        } finally {
                          setAnrBusy(false);
                        }
                      }}
                    >
                      {m.anr.checkUpdateBtn}
                    </button>
                    <button
                      type="button"
                      className="plm-preset-btn"
                      disabled={anrBusy || saving}
                      onClick={async () => {
                        setAnrBusy(true);
                        try {
                          const res = await removeAnrForApp(appId, {
                            faugusGameId: faugusCtx?.gameId,
                            faugusFlatpak: faugusCtx?.isFlatpak,
                          });
                          if (res.ok) {
                            setAnrStatus(res);
                            setBanner({ type: 'info', text: m.anr.removedOk });
                          } else {
                            setBanner({ type: 'warn', text: m.anr.removeFailed(res.error || 'unknown error') });
                          }
                        } finally {
                          setAnrBusy(false);
                        }
                      }}
                    >
                      {m.anr.removeBtn}
                    </button>
                  </>
                )}
                {isGlobalView && anrStatus?.hasCache && (
                  <button
                    type="button"
                    className="plm-preset-btn"
                    disabled={anrBusy || saving}
                    onClick={async () => {
                      setAnrBusy(true);
                      try {
                        const res = await cleanAnrCache();
                        if (res.ok) {
                          const refreshed = await getAnrStatus(appId);
                          if (refreshed.ok) setAnrStatus(refreshed);
                          setBanner({ type: 'info', text: m.anr.cacheCleanedOk });
                        } else {
                          setBanner({ type: 'warn', text: m.anr.removeFailed(res.error || 'unknown error') });
                        }
                      } finally {
                        setAnrBusy(false);
                      }
                    }}
                  >
                    {m.anr.cleanCacheBtn}
                  </button>
                )}
              </div>
            }
          />
        );
      }

      case 'protonHudLevel':
        return (
          <OptionDropdownRow
            key={key}
            {...shared}
            disabled={rowDisabled}
            value={activeOptions.protonHudLevel}
            options={protonHudOptions}
            onChange={(val) =>
              updateActiveOptions({
                protonHudLevel: val,
                ...(val === '' ? { protonHudHide: false, protonHudGraphs: false } : {}),
              })
            }
          />
        );

      case 'gamescopeDisplayMode':
        return (
          <OptionDropdownRow
            key={key}
            {...shared}
            disabled={rowDisabled}
            value={activeOptions.gamescopeDisplayMode}
            options={gamescopeDisplayOptions}
            onChange={(val) => updateActiveOptions({ gamescopeDisplayMode: val })}
          />
        );

      case 'gamescopeFilter':
        return (
          <OptionDropdownRow
            key={key}
            {...shared}
            disabled={rowDisabled}
            value={activeOptions.gamescopeFilter}
            options={gamescopeFilterOptions}
            onChange={(val) =>
              updateActiveOptions({
                gamescopeFilter: val,
                ...(val !== 'fsr' && val !== 'nis' ? { gamescopeSharpness: '' } : {}),
              })
            }
          />
        );

      case 'waylandPrimaryMonitor':
        return (
          <OptionTextRow
            key={key}
            {...shared}
            disabled={rowDisabled}
            inline
            value={activeOptions.waylandPrimaryMonitor}
            placeholder={m.options.waylandPrimaryMonitor.placeholder}
            onChange={(val) => updateActiveOptions({ waylandPrimaryMonitor: val })}
          />
        );

      case 'wineDllOverrides':
        return (
          <OptionTextRow
            key={key}
            {...shared}
            disabled={rowDisabled}
            value={activeOptions.wineDllOverrides}
            placeholder={m.options.wineDllOverrides.placeholder}
            onChange={(val) => updateActiveOptions({ wineDllOverrides: val })}
            belowExtra={
              <div className="plm-preset-row">
                {DLL_OVERRIDE_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    className="plm-preset-btn"
                    data-active={
                      hasDllOverridePreset(activeOptions.wineDllOverrides, preset) ? 'true' : 'false'
                    }
                    disabled={rowDisabled}
                    onClick={() =>
                      updateActiveOptions({
                        wineDllOverrides: toggleDllOverridePreset(
                          activeOptions.wineDllOverrides,
                          preset,
                        ),
                      })
                    }
                  >
                    {preset}
                  </button>
                ))}
              </div>
            }
          />
        );

      case 'extraArgs':
        return (
          <OptionTextRow
            key={key}
            {...shared}
            disabled={false}
            value={extraArgs}
            placeholder={m.options.extraArgs.placeholder}
            onChange={setExtraArgs}
          />
        );

      case 'customPrefixArgs':
        return (
          <OptionTextRow
            key={key}
            {...shared}
            disabled={appMode === 'disabled'}
            value={customPrefixArgs}
            placeholder={m.options.customPrefixArgs.placeholder}
            onChange={setCustomPrefixArgs}
          />
        );

      case 'dxvkFrameRate':
        return (
          <OptionPresetNumberRow
            key={key}
            {...shared}
            disabled={rowDisabled}
            value={activeOptions.dxvkFrameRate}
            presets={DXVK_FPS_PRESETS}
            resetLabel={ui.controls.noLimit}
            presetSuffix={` ${ui.controls.fpsSuffix}`}
            placeholder={ui.controls.fpsPlaceholder}
            onChange={(val) => updateActiveOptions({ dxvkFrameRate: val })}
          />
        );

      case 'vkd3dFrameRate':
        return (
          <OptionPresetNumberRow
            key={key}
            {...shared}
            disabled={rowDisabled}
            value={activeOptions.vkd3dFrameRate}
            presets={DXVK_FPS_PRESETS}
            resetLabel={ui.controls.noLimit}
            presetSuffix={` ${ui.controls.fpsSuffix}`}
            placeholder={ui.controls.fpsPlaceholder}
            onChange={(val) => updateActiveOptions({ vkd3dFrameRate: val })}
          />
        );

      case 'gamescopeRefreshRate':
        return (
          <OptionPresetNumberRow
            key={key}
            {...shared}
            disabled={rowDisabled}
            value={activeOptions.gamescopeRefreshRate}
            presets={REFRESH_RATE_PRESETS}
            resetLabel={ui.controls.auto}
            presetSuffix="Hz"
            placeholder={ui.controls.hzPlaceholder}
            onChange={(val) => updateActiveOptions({ gamescopeRefreshRate: val })}
          />
        );

      case 'gamescopeUnfocusedRefreshRate':
        return (
          <OptionPresetNumberRow
            key={key}
            {...shared}
            disabled={rowDisabled}
            value={activeOptions.gamescopeUnfocusedRefreshRate}
            presets={GAMESCOPE_UNFOCUSED_FPS_PRESETS}
            resetLabel={ui.controls.auto}
            presetSuffix={` ${ui.controls.fpsSuffix}`}
            placeholder={ui.controls.fpsPlaceholder}
            onChange={(val) => updateActiveOptions({ gamescopeUnfocusedRefreshRate: val })}
          />
        );

      case 'gamescopeSharpness':
        return (
          <OptionPresetNumberRow
            key={key}
            {...shared}
            disabled={rowDisabled}
            value={activeOptions.gamescopeSharpness}
            presets={GAMESCOPE_SHARPNESS_PRESETS}
            resetLabel={ui.controls.auto}
            placeholder={ui.controls.sharpnessPlaceholder}
            min={0}
            max={20}
            clampOnInput
            onChange={(val) => updateActiveOptions({ gamescopeSharpness: val })}
          />
        );

      case 'gamescopeInternalResolution':
        return (
          <OptionResolutionRow
            key={key}
            {...shared}
            disabled={rowDisabled}
            width={activeOptions.gamescopeInternalWidth}
            height={activeOptions.gamescopeInternalHeight}
            onChange={(w, h) =>
              updateActiveOptions({
                gamescopeInternalWidth: w,
                gamescopeInternalHeight: h,
              })
            }
          />
        );

      case 'gamescopeOutputResolution':
        return (
          <OptionResolutionRow
            key={key}
            {...shared}
            disabled={rowDisabled}
            width={activeOptions.gamescopeOutputWidth}
            height={activeOptions.gamescopeOutputHeight}
            onChange={(w, h) =>
              updateActiveOptions({
                gamescopeOutputWidth: w,
                gamescopeOutputHeight: h,
              })
            }
          />
        );

      default:
        return null;
    }
  };

  const showConflicts = isGlobalView || appMode !== 'disabled';
  const hudConflict = Boolean(
    showConflicts &&
      activeOptions.protonHudLevel &&
      (activeOptions.mangohud ||
        (activeOptions.gamescopeEnabled && activeOptions.gamescopeMangoApp)),
  );
  const mangoGamescopeConflict = Boolean(
    showConflicts &&
      activeOptions.gamescopeEnabled &&
      activeOptions.mangohud &&
      activeOptions.gamescopeMangoApp,
  );
  const anrFgOutputMismatch = Boolean(
    showConflicts &&
      activeOptions.protonUseAnrFg &&
      activeOptions.optiscalerFgInput !== '' &&
      activeOptions.optiscalerFgInput !== 'NvngxFG' &&
      activeOptions.optiscalerFgOutput !== 'DLSSG',
  );
  const globalBoundCount = getGlobalBoundAppIds(store).length;
  const previewValue = manualPreviewEdit ? manualPreviewText : generatedPreview;

  const handlePurgeAll = async () => {
    setCleanupBusy(true);
    setCleanupResult(null);
    setBanner(null);
    try {
      const res = await purgeAllPluginData();
      setCleanupResult(res);
      setCleanupConfirm(false);
      const emptyOpts = createDefaultLaunchOptions();
      const emptyStore = createDefaultProfilesStore();
      setStore(emptyStore);
      setDraftGlobal(emptyOpts);
      setAppMode('global');
      setAppOptions({ ...emptyOpts });
      setExtraArgs('');
      setCustomPrefixArgs('');
      setCustomGamescopeArgs('');
      setManualPreviewEdit(false);
      setAnrStatus(null);
      setBaseline({
        draftGlobal: { ...emptyOpts },
        appMode: 'global',
        appOptions: { ...emptyOpts },
        extraArgs: '',
        customPrefixArgs: '',
        customGamescopeArgs: '',
      });
    } finally {
      setCleanupBusy(false);
    }
  };

  const activeCategoryMeta = useMemo(() => {
    if (
      isUtilityView ||
      searchQuery.trim() ||
      effectiveCategory === 'all' ||
      effectiveCategory === 'active'
    ) {
      return null;
    }
    if (effectiveCategory === 'extras') {
      return {
        section: 'extras' as CategoryFilterId,
        title: m.extrasPane.title,
        subtitle: m.extrasPane.subtitle,
      };
    }
    const sec = sectionsMeta.find((s) => s.id === effectiveCategory);
    if (!sec) return null;
    return {
      section: sec.id as CategoryFilterId,
      title: sec.title,
      subtitle: sec.subtitle,
    };
  }, [isUtilityView, searchQuery, effectiveCategory, m.extrasPane, sectionsMeta]);

  const headerSubtitle = loading
    ? m.loadingText
    : isGlobalView
      ? m.subtitleGlobal(activeCount, globalBoundCount)
      : appMode === 'disabled'
        ? `${m.subtitleAppDisabled(appId ?? 0)}${faugusCtx ? ` · ${m.faugusBadge}` : ''}`
        : `${m.subtitleApp(activeCount, m.modes[appMode], appId ?? 0)}${faugusCtx ? ` · ${m.faugusBadge}` : ''}`;

  const hasBanners = Boolean(
    !isUtilityView &&
      ((!loading && !isGlobalView && (appMode === 'global' || appMode === 'disabled')) ||
        hudConflict ||
        mangoGamescopeConflict ||
        anrFgOutputMismatch ||
        banner),
  );

  const selectCategory = (nextCat: CategoryFilterId | 'protons' | 'cleanup') => {
    setCategory(nextCat);
    setSearchQuery('');
    if (nextCat !== 'cleanup') {
      setCleanupConfirm(false);
    }
  };

  let lastRenderedSection: OptionDescriptorSection | null = null;

  return (
    <ModalFrame closeModal={closeModal}>
      <div
        ref={rootRef}
        className="plm-modal-root"
        data-popout={isPopout ? 'true' : 'false'}
      >
        <style>{MODAL_STYLES}</style>

        <header className="plm-header">
          <div className="plm-header-text">
            <h2 className="plm-header-title">{isGlobalView ? m.globalTitle : gameName}</h2>
            <p className="plm-header-sub">{headerSubtitle}</p>
          </div>

          <div className="plm-header-right">
            <div className="plm-lang-switch" role="group" aria-label={m.languageLabel}>
              <button
                type="button"
                className="plm-lang-btn"
                data-active={language === 'en' ? 'true' : 'false'}
                onClick={() => handleLanguageChange('en')}
              >
                EN
              </button>
              <button
                type="button"
                className="plm-lang-btn"
                data-active={language === 'pt-BR' ? 'true' : 'false'}
                onClick={() => handleLanguageChange('pt-BR')}
              >
                PT
              </button>
            </div>
          </div>
        </header>

        <div className="plm-header-divider" />

        <div className="plm-body">
          <aside className="plm-sidebar" aria-label={m.navAria}>
            <div className="plm-nav-list" role="tablist" aria-orientation="vertical">
              {sectionsMeta.map((sec) => {
                const count = sectionActiveCounts[sec.id];
                const isActive = !isUtilityView && effectiveCategory === sec.id;
                return (
                  <button
                    key={sec.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    className="plm-nav-item"
                    data-active={isActive ? 'true' : 'false'}
                    onClick={() => selectCategory(sec.id)}
                  >
                    <span className="plm-nav-item-left">
                      <SectionIcon section={sec.id} className="plm-nav-icon" />
                      <span className="plm-nav-item-label">{sec.shortTitle}</span>
                    </span>
                    {count > 0 && (
                      <span className="plm-nav-count plm-nav-count--active">{count}</span>
                    )}
                  </button>
                );
              })}

              {!isGlobalView && (
                <button
                  type="button"
                  role="tab"
                  aria-selected={!isUtilityView && effectiveCategory === 'extras'}
                  className="plm-nav-item"
                  data-active={!isUtilityView && effectiveCategory === 'extras' ? 'true' : 'false'}
                  onClick={() => selectCategory('extras')}
                >
                  <span className="plm-nav-item-left">
                    <SectionIcon section="extras" className="plm-nav-icon" />
                    <span className="plm-nav-item-label">{m.extrasTabTitle}</span>
                  </span>
                  {sectionActiveCounts.extras > 0 && (
                    <span className="plm-nav-count plm-nav-count--active">
                      {sectionActiveCounts.extras}
                    </span>
                  )}
                </button>
              )}

              <div className="plm-nav-sep" />

              <button
                type="button"
                role="tab"
                aria-selected={!isUtilityView && effectiveCategory === 'active'}
                className="plm-nav-item"
                data-active={!isUtilityView && effectiveCategory === 'active' ? 'true' : 'false'}
                onClick={() => selectCategory('active')}
              >
                <span className="plm-nav-item-left">
                  <SectionIcon section="active" className="plm-nav-icon" />
                  <span className="plm-nav-item-label">{m.activeOnly}</span>
                </span>
                <span
                  className={`plm-nav-count ${activeCount > 0 ? 'plm-nav-count--active' : ''}`.trim()}
                >
                  {activeCount}
                </span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={!isUtilityView && effectiveCategory === 'all'}
                className="plm-nav-item"
                data-active={!isUtilityView && effectiveCategory === 'all' ? 'true' : 'false'}
                onClick={() => selectCategory('all')}
              >
                <span className="plm-nav-item-left">
                  <SectionIcon section="all" className="plm-nav-icon" />
                  <span className="plm-nav-item-label">{m.allCategories}</span>
                </span>
                <span className="plm-nav-count">{allVisibleCount}</span>
              </button>

              <div className="plm-nav-sep" />

              <button
                type="button"
                role="tab"
                aria-selected={isProtonManagerView}
                className="plm-nav-item"
                data-active={isProtonManagerView ? 'true' : 'false'}
                onClick={() => selectCategory('protons')}
              >
                <span className="plm-nav-item-left">
                  <DownloadIcon className="plm-nav-icon" />
                  <span className="plm-nav-item-label">{ui.protonManager.tabTitle}</span>
                </span>
                {protonHasBadge && <span className="plm-nav-count--dot" />}
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={isCleanupView}
                className="plm-nav-item plm-nav-item--danger"
                data-active={isCleanupView ? 'true' : 'false'}
                onClick={() => selectCategory('cleanup')}
              >
                <span className="plm-nav-item-left">
                  <TrashIcon className="plm-nav-icon" />
                  <span className="plm-nav-item-label">{ui.cleanup.tabTitle}</span>
                </span>
              </button>
            </div>

            <div className="plm-sidebar-footer">
              {appId && (
                <button
                  type="button"
                  className="plm-nav-action"
                  onClick={() => {
                    setManualPreviewEdit(false);
                    setViewContext(isGlobalView ? 'app' : 'global');
                  }}
                >
                  {isGlobalView ? (
                    <ArrowLeftIcon className="plm-nav-action-icon" />
                  ) : (
                    <GlobeIcon className="plm-nav-action-icon" />
                  )}
                  <span>{isGlobalView ? m.backToGame : m.editGlobalProfile}</span>
                </button>
              )}
              {!isGlobalView && appId && (
                <button
                  type="button"
                  className="plm-nav-action"
                  disabled={loading || saving}
                  onClick={handleReimportFromSteam}
                >
                  <RefreshIcon className="plm-nav-action-icon" />
                  <span>{faugusCtx ? m.reimportFaugus : m.reimportSteam}</span>
                </button>
              )}
              <button
                type="button"
                className="plm-nav-action plm-nav-action--danger"
                disabled={loading || saving || controlsReadOnly || isUtilityView}
                onClick={handleReset}
              >
                <ResetIcon className="plm-nav-action-icon" />
                <span>{m.resetOptions}</span>
              </button>
            </div>
          </aside>

          <section className="plm-main">
            {!isUtilityView && (
              <div className="plm-toolbar">
                <div className="plm-search-wrap">
                  <SearchIcon className="plm-search-icon" />
                  <input
                    type="text"
                    className="plm-search-input"
                    value={searchQuery}
                    placeholder={m.searchPlaceholder}
                    aria-label={m.searchPlaceholder}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onKeyDown={handleSearchKeyDown}
                  />
                  {searchQuery.length > 0 && (
                    <button
                      type="button"
                      className="plm-search-clear"
                      aria-label={m.searchClearAria}
                      onClick={() => setSearchQuery('')}
                    >
                      ×
                    </button>
                  )}
                </div>

                {!isGlobalView && appId && (
                  <div className="plm-toolbar-mode" aria-label={m.modeDropdownAria}>
                    <Dropdown
                      rgOptions={modeDropdownOptions}
                      selectedOption={appMode}
                      disabled={loading || saving}
                      onChange={(opt) => handleModeChange(opt.data as AppProfileMode)}
                    />
                  </div>
                )}
              </div>
            )}

            {hasBanners && (
              <div className="plm-banners">
                {!loading && !isGlobalView && appMode === 'global' && (
                  <div className="plm-banner plm-banner--info">
                    <InfoIcon className="plm-banner-icon" />
                    <span className="plm-banner-text">
                      {m.banners.globalInheritPrefix}{' '}
                      <strong>{m.banners.globalProfileStrong}</strong>{' '}
                      {m.banners.globalInheritSuffix}
                    </span>
                    <div className="plm-banner-actions">
                      <button
                        type="button"
                        className="plm-banner-btn"
                        onClick={handleCloneGlobalIntoCustom}
                      >
                        {m.banners.customizeGameBtn}
                      </button>
                    </div>
                  </div>
                )}

                {!loading && !isGlobalView && appMode === 'disabled' && (
                  <div className="plm-banner plm-banner--warn">
                    <WarningIcon className="plm-banner-icon" />
                    <span className="plm-banner-text">{m.banners.disabledMode}</span>
                  </div>
                )}

                {hudConflict && (
                  <div className="plm-banner plm-banner--warn">
                    <WarningIcon className="plm-banner-icon" />
                    <span className="plm-banner-text">{m.banners.hudConflict}</span>
                  </div>
                )}

                {mangoGamescopeConflict && (
                  <div className="plm-banner plm-banner--warn">
                    <WarningIcon className="plm-banner-icon" />
                    <span className="plm-banner-text">{m.banners.mangoGamescopeConflict}</span>
                  </div>
                )}

                {anrFgOutputMismatch && (
                  <div className="plm-banner plm-banner--warn">
                    <WarningIcon className="plm-banner-icon" />
                    <span className="plm-banner-text">{m.banners.anrFgOutputMismatch}</span>
                  </div>
                )}

                {banner && (
                  <div className={`plm-banner plm-banner--${banner.type}`}>
                    {banner.type === 'info' && <InfoIcon className="plm-banner-icon" />}
                    {banner.type === 'warn' && <WarningIcon className="plm-banner-icon" />}
                    {banner.type === 'success' && <SuccessIcon className="plm-banner-icon" />}
                    {banner.type === 'error' && <ErrorIcon className="plm-banner-icon" />}
                    <span className="plm-banner-text">{banner.text}</span>
                    <button
                      type="button"
                      className="plm-banner-close"
                      aria-label={m.closeNoticeAria}
                      onClick={() => setBanner(null)}
                    >
                      ×
                    </button>
                  </div>
                )}
              </div>
            )}

            <div className="plm-list-scroll">
              {isProtonManagerView ? (
                <ProtonManagerPane
                  language={language}
                  parentWindow={parentWindow}
                  closeModal={closeModal}
                />
              ) : isCleanupView ? (
                <div className="plm-cleanup-pane">
                  <div className="plm-category-header">
                    <h3 className="plm-category-title">{ui.cleanup.title}</h3>
                    <p className="plm-category-sub">{ui.cleanup.subtitle}</p>
                  </div>

                  <div className="plm-cleanup-block">
                    <h4 className="plm-cleanup-block-title">{ui.cleanup.whatWillBeRemovedTitle}</h4>
                    <ul className="plm-cleanup-list">
                      {ui.cleanup.items.map((item, idx) => (
                        <li key={idx}>{item}</li>
                      ))}
                    </ul>
                  </div>

                  {!cleanupConfirm ? (
                    <div className="plm-cleanup-actions">
                      <button
                        type="button"
                        className="plm-danger-btn"
                        disabled={cleanupBusy}
                        onClick={() => {
                          setCleanupResult(null);
                          setCleanupConfirm(true);
                        }}
                      >
                        <TrashIcon className="plm-ghost-btn-icon" />
                        <span>{ui.cleanup.startBtn}</span>
                      </button>
                    </div>
                  ) : (
                    <div className="plm-cleanup-confirm">
                      <p className="plm-cleanup-confirm-title">{ui.cleanup.confirmTitle}</p>
                      <div className="plm-cleanup-actions">
                        <button
                          type="button"
                          className="plm-danger-btn"
                          disabled={cleanupBusy}
                          onClick={handlePurgeAll}
                        >
                          {cleanupBusy ? (
                            <Spinner className="plm-spinner" />
                          ) : (
                            <TrashIcon className="plm-ghost-btn-icon" />
                          )}
                          <span>{cleanupBusy ? ui.cleanup.runningBtn : ui.cleanup.confirmBtn}</span>
                        </button>
                        <button
                          type="button"
                          className="plm-secondary-btn"
                          disabled={cleanupBusy}
                          onClick={() => setCleanupConfirm(false)}
                        >
                          {ui.cleanup.cancelBtn}
                        </button>
                      </div>
                    </div>
                  )}

                  {cleanupResult && (
                    <div
                      className={`plm-cleanup-result ${cleanupResult.ok ? 'plm-cleanup-result--ok' : 'plm-cleanup-result--err'}`.trim()}
                    >
                      <div>
                        {ui.cleanup.doneSummary(
                          cleanupResult.clearedSteamGames,
                          cleanupResult.clearedFaugusGames,
                          cleanupResult.removedAnrApps,
                        )}
                      </div>
                      {!cleanupResult.ok && (
                        <div>
                          {ui.cleanup.partialError(
                            [
                              cleanupResult.backendError,
                              cleanupResult.failedGames.length > 0
                                ? `AppIDs: ${cleanupResult.failedGames.join(', ')}`
                                : '',
                            ]
                              .filter(Boolean)
                              .join(' · '),
                          )}
                        </div>
                      )}
                      <div>{ui.cleanup.uninstallNextStep}</div>
                    </div>
                  )}
                </div>
              ) : loading ? (
                <div className="plm-loading-state">
                  <Spinner className="plm-modal-spinner" />
                  <span>{m.loadingText}</span>
                </div>
              ) : (
                <>
                  {activeCategoryMeta && (
                    <div className="plm-category-header">
                      <h3 className="plm-category-title">{activeCategoryMeta.title}</h3>
                      <p className="plm-category-sub">{activeCategoryMeta.subtitle}</p>
                    </div>
                  )}

                  {effectiveCategory === 'optiscaler' && !searchQuery.trim() && (
                    <div className="plm-quick-presets">
                      <div className="plm-quick-presets-head">{m.optiscalerPresets.title}</div>
                      <div className="plm-quick-presets-row">
                        {optiscalerQuickPresets.map((preset) => (
                          <button
                            key={preset.id}
                            type="button"
                            className="plm-quick-preset-btn"
                            data-active={activeOptiscalerPresetId === preset.id ? 'true' : 'false'}
                            disabled={controlsReadOnly || saving}
                            onClick={() => updateActiveOptions(preset.patch)}
                          >
                            {preset.label}
                          </button>
                        ))}
                      </div>
                      <p className="plm-quick-presets-summary">{activeOptiscalerPresetSummary}</p>
                    </div>
                  )}

                  <div className="plm-list-items">
                    {filteredItems.map((item, idx) => {
                      const sec = item.descriptor.section;
                      const needsHeading = showSectionHeadings && sec !== lastRenderedSection;
                      lastRenderedSection = sec;
                      return (
                        <Fragment key={item.descriptor.key}>
                          {needsHeading && (
                            <div
                              className={`plm-section-heading ${idx === 0 ? 'plm-section-heading--first' : ''}`.trim()}
                            >
                              {getSectionTitle(sec)}
                            </div>
                          )}
                          {renderOptionRow(item)}
                        </Fragment>
                      );
                    })}
                  </div>

                  {effectiveCategory === 'gamescope' &&
                    !activeOptions.gamescopeEnabled &&
                    !searchQuery.trim() && (
                      <div className="plm-empty-box">{m.gamescopeEmptyHint}</div>
                    )}

                  {(effectiveCategory === 'extras' || effectiveCategory === 'all') &&
                    !isGlobalView &&
                    customGamescopeArgs.trim().length > 0 && (
                      <div className="plm-empty-box">
                        <div>
                          {m.extrasPane.preservedGamescope}{' '}
                          <code className="plm-empty-code">{customGamescopeArgs.trim()}</code>
                        </div>
                      </div>
                    )}

                  {filteredItems.length === 0 && (
                    <div className="plm-empty-box">
                      <span>
                        {searchQuery.trim()
                          ? m.emptySearchTitle(searchQuery.trim())
                          : m.emptyActiveTitle}
                      </span>
                      <button
                        type="button"
                        className="plm-preset-btn"
                        onClick={() => {
                          setSearchQuery('');
                          if (category === 'active') setCategory('salkim');
                        }}
                      >
                        {m.clearFiltersBtn}
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          </section>
        </div>

        {!isUtilityView && (
        <footer className="plm-footer">
          {!manualPreviewEdit ? (
            <div className="plm-footer-cmd">
              <div
                className={`plm-footer-cmd-text ${previewValue ? '' : 'plm-footer-cmd-text--empty'}`.trim()}
                title={previewValue || m.footer.noOptionsTitle}
              >
                {previewValue || m.footer.emptyCommandHint}
              </div>
              <button
                type="button"
                className="plm-ghost-btn"
                data-active={copied ? 'true' : 'false'}
                disabled={loading}
                onClick={handleCopyCommand}
              >
                {copied ? (
                  <CheckIcon className="plm-ghost-btn-icon" />
                ) : (
                  <CopyIcon className="plm-ghost-btn-icon" />
                )}
                <span>{copied ? m.footer.copied : m.footer.copy}</span>
              </button>
              <button
                type="button"
                className="plm-ghost-btn"
                disabled={loading}
                onClick={() => {
                  setManualPreviewText(generatedPreview);
                  setManualPreviewEdit(true);
                }}
              >
                <EditIcon className="plm-ghost-btn-icon" />
                <span>{m.footer.edit}</span>
              </button>
            </div>
          ) : (
            <div className="plm-footer-cmd">
              <input
                type="text"
                className="plm-input"
                value={manualPreviewText}
                placeholder={m.footer.manualPlaceholder}
                aria-label={m.footer.manualTitle}
                onChange={(e) => setManualPreviewText(e.target.value)}
              />
              <button
                type="button"
                className="plm-ghost-btn"
                data-active="true"
                onClick={handleApplyManualPreviewToControls}
              >
                {m.footer.parseManual}
              </button>
              <button
                type="button"
                className="plm-ghost-btn"
                onClick={() => setManualPreviewEdit(false)}
              >
                {m.footer.cancelManual}
              </button>
            </div>
          )}

          <div className="plm-footer-bar">
            {isGlobalView && (
              <div className="plm-footer-utils">
                <DialogButton
                  className="plm-footer-btn"
                  disabled={loading || saving}
                  onClick={handleApplyGlobalToAllConfigured}
                >
                  {m.footer.syncAll(globalBoundCount)}
                </DialogButton>
              </div>
            )}

            <div className="plm-footer-actions">
              <DialogButton
                className="plm-footer-btn"
                disabled={loading || saving || !isDirty}
                onClick={handleDiscard}
              >
                {m.footer.discard}
              </DialogButton>

              <DialogButtonPrimary
                className="plm-footer-btn plm-footer-btn--primary"
                disabled={loading || saving}
                onClick={handleSave}
              >
                {saving
                  ? m.footer.applying
                  : isGlobalView
                    ? m.footer.saveGlobal
                    : m.footer.saveSteam}
              </DialogButtonPrimary>

              {!HAS_NATIVE_MODAL_ROOT && closeModal && (
                <DialogButton className="plm-footer-btn" onClick={closeModal}>
                  {m.footer.close}
                </DialogButton>
              )}
            </div>
          </div>
        </footer>
        )}
      </div>
    </ModalFrame>
  );
}
