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
  DLL_OVERRIDE_PRESETS,
  DXVK_FPS_PRESETS,
  GAMESCOPE_SHARPNESS_PRESETS,
  GAMESCOPE_UNFOCUSED_FPS_PRESETS,
  getGamescopeDisplayOptions,
  getGamescopeFilterOptions,
  getOptiscalerOptions,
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
  sumSectionCounts,
  toggleDllOverridePreset,
} from '../domain/commandBuilder';
import { parseLaunchCommand } from '../domain/commandParser';
import { getUiStrings } from '../domain/i18n';
import {
  countActiveDescriptors,
  filterOptionDescriptors,
  type CategoryFilterId,
  type FilteredOptionItem,
  type OptionDescriptorSection,
} from '../domain/optionList';
import {
  getGlobalBoundAppIds,
  normalizeLanguage,
  resolveEffectiveCommandForApp,
} from '../domain/profiles';
import {
  createDefaultLaunchOptions,
  type AppProfileMode,
  type LaunchOptionsConfig,
  type ProfilesStore,
  type UiLanguage,
} from '../domain/types';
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
import {
  OptionDropdownRow,
  OptionPresetNumberRow,
  OptionResolutionRow,
  OptionTextRow,
  OptionToggleRow,
} from './OptionControls';
import { MODAL_STYLES } from './styles';

export interface LaunchManagerModalProps {
  appId?: number;
  initialView?: 'app' | 'global';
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
  parentWindow,
  closeModal,
}: LaunchManagerModalProps) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [isPopout, setIsPopout] = useState<boolean>(HAS_NATIVE_MODAL_ROOT);
  const [viewContext, setViewContext] = useState<'app' | 'global'>(
    appId ? initialView : 'global',
  );
  const [category, setCategory] = useState<CategoryFilterId>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);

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

  const ui = useMemo(() => getUiStrings(language), [language]);
  const m = ui.modal;
  const sectionsMeta = useMemo(() => getSectionsMeta(language), [language]);
  const protonHudOptions = useMemo(() => getProtonHudOptions(language), [language]);
  const optiscalerOptions = useMemo(() => getOptiscalerOptions(language), [language]);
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

      if (appId) {
        const key = String(appId);
        const existingApp = loadedStore.apps[key];
        const steamCurrentCmd = await getSteamLaunchOptions(appId);
        if (cancelled) return;

        if (existingApp) {
          nextAppMode = existingApp.mode;
          nextAppOptions = existingApp.options;
          nextExtraArgs = existingApp.extraArgs;
          nextCustomPrefixArgs = existingApp.customPrefixArgs ?? '';
          nextCustomGamescopeArgs = existingApp.customGamescopeArgs ?? '';
        } else if (steamCurrentCmd.trim().length > 0) {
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
      setCategory('all');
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

  const isDirty = useMemo(() => {
    if (!baseline) return false;
    return !snapshotsEqual(currentSnapshot, baseline);
  }, [baseline, currentSnapshot]);

  const activeCount = useMemo(
    () => countActiveDescriptors(activeOptions, extraArgs, customPrefixArgs, isGlobalView),
    [activeOptions, extraArgs, customPrefixArgs, isGlobalView],
  );

  const filteredItems = useMemo(
    () =>
      filterOptionDescriptors({
        options: activeOptions,
        extraArgs,
        customPrefixArgs,
        category,
        query: searchQuery,
        lang: language,
        isGlobalView,
      }),
    [activeOptions, extraArgs, customPrefixArgs, category, searchQuery, language, isGlobalView],
  );

  const categoryOptions = useMemo(() => {
    const countFor = (cat: CategoryFilterId) =>
      filterOptionDescriptors({
        options: activeOptions,
        extraArgs,
        customPrefixArgs,
        category: cat,
        query: '',
        lang: language,
        isGlobalView,
      }).length;

    const opts: Array<{ data: CategoryFilterId; label: string }> = [
      { data: 'all', label: `${m.allCategories} (${countFor('all')})` },
      { data: 'active', label: `${m.activeOnly} (${countFor('active')})` },
    ];
    for (const sec of sectionsMeta) {
      opts.push({ data: sec.id, label: `${sec.shortTitle} (${countFor(sec.id)})` });
    }
    if (!isGlobalView) {
      opts.push({ data: 'extras', label: `${m.extrasTabTitle} (${countFor('extras')})` });
    }
    return opts;
  }, [activeOptions, extraArgs, customPrefixArgs, language, isGlobalView, m, sectionsMeta]);

  const modeDropdownOptions = useMemo(
    () => [
      { data: 'global' as AppProfileMode, label: m.modeOptions.global },
      { data: 'custom' as AppProfileMode, label: m.modeOptions.custom },
      { data: 'disabled' as AppProfileMode, label: m.modeOptions.disabled },
    ],
    [m.modeOptions],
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

  const buildStoreSnapshot = (): ProfilesStore => {
    const nextApps = { ...store.apps };
    if (appId) {
      nextApps[String(appId)] = {
        mode: appMode,
        options: appOptions,
        extraArgs: extraArgs.trim(),
        customPrefixArgs: customPrefixArgs.trim() || undefined,
        customGamescopeArgs: customGamescopeArgs.trim() || undefined,
        updatedAt: new Date().toISOString(),
      };
    }
    return {
      version: 1,
      language,
      global: draftGlobal,
      apps: nextApps,
    };
  };

  const captureCurrentAsBaseline = () => {
    setBaseline({
      draftGlobal: { ...draftGlobal },
      appMode,
      appOptions: { ...appOptions },
      extraArgs,
      customPrefixArgs,
      customGamescopeArgs,
    });
  };

  const handleSave = async () => {
    setSaving(true);
    setBanner(null);

    try {
      const nextStore = buildStoreSnapshot();

      if (!isGlobalView && appId) {
        const finalCommand = manualPreviewEdit ? manualPreviewText.trim() : generatedPreview;
        await setSteamLaunchOptions(appId, finalCommand);
        const persistRes = await saveProfilesStore(nextStore);
        setStore(nextStore);
        captureCurrentAsBaseline();
        setBanner({
          type: persistRes.warning ? 'warn' : 'success',
          text: persistRes.warning
            ? m.banners.appliedSteamWarn(gameName, persistRes.warning)
            : m.banners.appliedSteamOk(gameName),
        });
      } else {
        const persistRes = await saveProfilesStore(nextStore);
        setStore(nextStore);
        captureCurrentAsBaseline();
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
      const nextStore = buildStoreSnapshot();
      const persistRes = await saveProfilesStore(nextStore);
      setStore(nextStore);
      captureCurrentAsBaseline();

      const boundIds = getGlobalBoundAppIds(nextStore);
      let appliedCount = 0;
      const failedIds: string[] = [];

      for (const idStr of boundIds) {
        const numericId = Number(idStr);
        if (!Number.isSafeInteger(numericId) || numericId <= 0) continue;
        const effective = resolveEffectiveCommandForApp(nextStore, idStr);
        try {
          await setSteamLaunchOptions(numericId, effective);
          appliedCount++;
        } catch {
          failedIds.push(idStr);
        }
      }

      if (failedIds.length > 0) {
        setBanner({
          type: 'warn',
          text: m.banners.syncPartialFail(appliedCount, failedIds),
        });
      } else {
        setBanner({
          type: persistRes.warning ? 'warn' : 'success',
          text:
            boundIds.length === 0
              ? m.banners.syncEmpty
              : m.banners.syncOk(appliedCount),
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

  const renderOptionRow = (item: FilteredOptionItem): ReactNode => {
    const { descriptor, active, lockedByGamescope } = item;
    const key = descriptor.key;
    const title = descriptor.getTitle(language);
    const flagHint = descriptor.getFlagHint(language);
    const sectionLabel = getSectionTitle(descriptor.section);
    const rowDisabled = controlsReadOnly || lockedByGamescope;

    const shared = {
      title,
      sectionLabel,
      flagHint,
      helpKey: key,
      lang: language,
      active,
      sub: descriptor.sub,
      lockedByGamescope,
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
            value={activeOptions.protonUseOptiscaler}
            options={optiscalerOptions}
            onChange={(val) => updateActiveOptions({ protonUseOptiscaler: val })}
          />
        );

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

  const hudConflict = Boolean(
    activeOptions.protonHudLevel &&
      (activeOptions.mangohud ||
        (activeOptions.gamescopeEnabled && activeOptions.gamescopeMangoApp)),
  );
  const mangoGamescopeConflict = Boolean(
    activeOptions.gamescopeEnabled && activeOptions.mangohud && activeOptions.gamescopeMangoApp,
  );
  const globalBoundCount = getGlobalBoundAppIds(store).length;
  const previewValue = manualPreviewEdit ? manualPreviewText : generatedPreview;

  const headerSubtitle = loading
    ? m.loadingText
    : isGlobalView
      ? m.subtitleGlobal(activeCount, globalBoundCount)
      : appMode === 'disabled'
        ? m.subtitleAppDisabled(appId ?? 0)
        : m.subtitleApp(activeCount, m.modes[appMode], appId ?? 0);

  const hasBanners = Boolean(
    (!loading && !isGlobalView && (appMode === 'global' || appMode === 'disabled')) ||
      hudConflict ||
      mangoGamescopeConflict ||
      banner,
  );

  const showSectionHeadings = category === 'all';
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

        <div className="plm-toolbar">
          <div className="plm-search-wrap">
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

          <div className="plm-toolbar-cat" aria-label={m.categoryAria}>
            <Dropdown
              rgOptions={categoryOptions}
              selectedOption={category}
              onChange={(opt) => setCategory(opt.data as CategoryFilterId)}
            />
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

        {hasBanners && (
          <div className="plm-banners">
            {!loading && !isGlobalView && appMode === 'global' && (
              <div className="plm-banner plm-banner--info">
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
                <span className="plm-banner-text">{m.banners.disabledMode}</span>
              </div>
            )}

            {hudConflict && (
              <div className="plm-banner plm-banner--warn">
                <span className="plm-banner-text">{m.banners.hudConflict}</span>
              </div>
            )}

            {mangoGamescopeConflict && (
              <div className="plm-banner plm-banner--warn">
                <span className="plm-banner-text">{m.banners.mangoGamescopeConflict}</span>
              </div>
            )}

            {banner && (
              <div className={`plm-banner plm-banner--${banner.type}`}>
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
          {loading ? (
            <div className="plm-loading-state">
              <Spinner className="plm-modal-spinner" />
              <span>{m.loadingText}</span>
            </div>
          ) : (
            <>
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

              {category === 'gamescope' &&
                !activeOptions.gamescopeEnabled &&
                !searchQuery.trim() && (
                  <div className="plm-empty-box">{m.gamescopeEmptyHint}</div>
                )}

              {(category === 'extras' || category === 'all') &&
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
                      setCategory('all');
                      setSearchQuery('');
                    }}
                  >
                    {m.clearFiltersBtn}
                  </button>
                </div>
              )}
            </>
          )}
        </div>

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
                {copied ? m.footer.copied : m.footer.copy}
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
                {m.footer.edit}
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
            <div className="plm-footer-utils">
              {appId && (
                <button
                  type="button"
                  className="plm-ghost-btn"
                  onClick={() => {
                    setManualPreviewEdit(false);
                    setViewContext(isGlobalView ? 'app' : 'global');
                  }}
                >
                  {isGlobalView ? m.footer.backToGameShort : m.footer.globalProfileShort}
                </button>
              )}
              {!isGlobalView && appId && (
                <button
                  type="button"
                  className="plm-ghost-btn"
                  disabled={loading || saving}
                  onClick={handleReimportFromSteam}
                >
                  {m.footer.reimportShort}
                </button>
              )}
              <button
                type="button"
                className="plm-ghost-btn"
                disabled={loading || saving || controlsReadOnly}
                onClick={handleReset}
              >
                {m.footer.resetShort}
              </button>
            </div>

            <div className="plm-footer-actions">
              {isGlobalView && (
                <DialogButton
                  className="plm-footer-btn"
                  disabled={loading || saving}
                  onClick={handleApplyGlobalToAllConfigured}
                >
                  {m.footer.syncAll(globalBoundCount)}
                </DialogButton>
              )}

              <DialogButton
                className="plm-footer-btn"
                disabled={loading || saving || !isDirty}
                onClick={handleDiscard}
              >
                {m.footer.discard}
              </DialogButton>

              <DialogButtonPrimary
                className="plm-footer-btn"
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
      </div>
    </ModalFrame>
  );
}
