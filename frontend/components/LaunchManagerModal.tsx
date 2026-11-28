import { ModalRoot } from '@steambrew/client';
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import {
  DLL_OVERRIDE_PRESETS,
  GAMESCOPE_UNFOCUSED_FPS_PRESETS,
  getGamescopeDisplayOptions,
  getGamescopeFilterOptions,
  getOptiscalerOptions,
  getProtonHudOptions,
  getSectionsMeta,
} from '../domain/catalog';
import {
  buildLaunchCommand,
  countActiveOptionsBySection,
  hasDllOverridePreset,
  resetOptionsPreservingDefaults,
  toggleDllOverridePreset,
} from '../domain/commandBuilder';
import { parseLaunchCommand } from '../domain/commandParser';
import { getUiStrings } from '../domain/i18n';
import {
  getGlobalBoundAppIds,
  normalizeLanguage,
  resolveEffectiveCommandForApp,
} from '../domain/profiles';
import {
  createDefaultLaunchOptions,
  type AppProfileMode,
  type LaunchOptionsConfig,
  type OptionSectionId,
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
import { useHelpPopoverState } from './HelpButton';
import {
  NativeButton,
  OptionDropdownRow,
  OptionFpsSliderRow,
  OptionGroupTitle,
  OptionRefreshRateRow,
  OptionResolutionRow,
  OptionSharpnessRow,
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

type ModalTabId = OptionSectionId | 'extras';

interface StatusBanner {
  type: 'info' | 'warn' | 'success' | 'error';
  text: string;
}

const HAS_NATIVE_MODAL_ROOT =
  typeof ModalRoot === 'function' || (ModalRoot !== null && typeof ModalRoot === 'object');

const MODE_ORDER: readonly { mode: AppProfileMode; danger?: boolean }[] = [
  { mode: 'global' },
  { mode: 'custom' },
  { mode: 'disabled', danger: true },
];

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
        modalClassName="plm-modal-shell"
      >
        {children}
      </ModalRoot>
    );
  }
  return <div style={{ background: '#1c2028' }}>{children}</div>;
}

export function LaunchManagerModal({
  appId,
  initialView = appId ? 'app' : 'global',
  parentWindow,
  closeModal,
}: LaunchManagerModalProps) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [viewContext, setViewContext] = useState<'app' | 'global'>(
    appId ? initialView : 'global',
  );
  const [activeTab, setActiveTab] = useState<ModalTabId>('salkim');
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

  const [manualPreviewEdit, setManualPreviewEdit] = useState<boolean>(false);
  const [manualPreviewText, setManualPreviewText] = useState<string>('');
  const [copied, setCopied] = useState<boolean>(false);

  const [banner, setBanner] = useState<StatusBanner | null>(null);
  const { activeHelpKey, setActiveHelpKey, closeHelp } = useHelpPopoverState();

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

      setStore(loadedStore);
      setLanguage(resolvedLang);
      setDraftGlobal(loadedStore.global);

      if (appId) {
        const key = String(appId);
        const existingApp = loadedStore.apps[key];
        const steamCurrentCmd = await getSteamLaunchOptions(appId);
        if (cancelled) return;

        if (existingApp) {
          setAppMode(existingApp.mode);
          setAppOptions(existingApp.options);
          setExtraArgs(existingApp.extraArgs);
          setCustomPrefixArgs(existingApp.customPrefixArgs ?? '');
          setCustomGamescopeArgs(existingApp.customGamescopeArgs ?? '');
        } else if (steamCurrentCmd.trim().length > 0) {
          const parsed = parseLaunchCommand(steamCurrentCmd);
          if (parsed.hasManagedFlags) {
            setAppMode('custom');
            setAppOptions(parsed.options);
            setExtraArgs(parsed.extraArgs);
            setCustomPrefixArgs(parsed.customPrefixArgs);
            setCustomGamescopeArgs(parsed.customGamescopeArgs);
            setBanner({
              type: 'info',
              text: loadStrings.banners.importedFromSteam,
            });
          } else {
            setAppMode('global');
            setAppOptions({ ...loadedStore.global });
            setExtraArgs(parsed.extraArgs);
            setCustomPrefixArgs(parsed.customPrefixArgs);
            setCustomGamescopeArgs(parsed.customGamescopeArgs);
            if (parsed.extraArgs) {
              setBanner({
                type: 'info',
                text: loadStrings.banners.manualArgsPreserved(parsed.extraArgs),
              });
            }
          }
        } else {
          setAppMode('global');
          setAppOptions({ ...loadedStore.global });
          setExtraArgs('');
          setCustomPrefixArgs('');
          setCustomGamescopeArgs('');
        }
      }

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
    if (isGlobalView && activeTab === 'extras') {
      setActiveTab('salkim');
    }
  }, [isGlobalView, activeTab]);

  const activeOptions = isGlobalView
    ? draftGlobal
    : appMode === 'custom'
      ? appOptions
      : draftGlobal;
  const controlsReadOnly = !isGlobalView && appMode !== 'custom';

  const sectionCounts = useMemo(
    () => countActiveOptionsBySection(activeOptions),
    [activeOptions],
  );
  const totalActiveCount =
    sectionCounts.salkim +
    sectionCounts.proton +
    sectionCounts.performance +
    sectionCounts.gamescope;
  const hasExtras = Boolean(
    extraArgs.trim() || customPrefixArgs.trim() || customGamescopeArgs.trim(),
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
      const hasAnyCustom = countActiveOptionsBySection(appOptions);
      const totalCustom =
        hasAnyCustom.salkim +
        hasAnyCustom.proton +
        hasAnyCustom.performance +
        hasAnyCustom.gamescope;
      if (totalCustom === 0) {
        setAppOptions({ ...draftGlobal });
      }
    }
  };

  const handleModeKeyDown = (event: KeyboardEvent<HTMLButtonElement>, currentIndex: number) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    const delta = event.key === 'ArrowRight' ? 1 : -1;
    const nextIndex = (currentIndex + delta + MODE_ORDER.length) % MODE_ORDER.length;
    const nextOpt = MODE_ORDER[nextIndex];
    handleModeChange(nextOpt.mode);
    const radios =
      event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('[role="radio"]');
    radios?.[nextIndex]?.focus();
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
        setBanner({
          type: persistRes.warning ? 'warn' : 'success',
          text: persistRes.warning
            ? m.banners.appliedSteamWarn(gameName, persistRes.warning)
            : m.banners.appliedSteamOk(gameName),
        });
      } else {
        const persistRes = await saveProfilesStore(nextStore);
        setStore(nextStore);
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

  const hudConflict = Boolean(
    activeOptions.protonHudLevel &&
      (activeOptions.mangohud ||
        (activeOptions.gamescopeEnabled && activeOptions.gamescopeMangoApp)),
  );
  const mangoGamescopeConflict = Boolean(
    activeOptions.gamescopeEnabled && activeOptions.mangohud && activeOptions.gamescopeMangoApp,
  );
  const globalBoundCount = getGlobalBoundAppIds(store).length;
  const activeSectionMeta = sectionsMeta.find((s) => s.id === activeTab);
  const previewValue = manualPreviewEdit ? manualPreviewText : generatedPreview;

  const hasBanners = Boolean(
    (!loading && !isGlobalView && (appMode === 'global' || appMode === 'disabled')) ||
      hudConflict ||
      mangoGamescopeConflict ||
      banner,
  );

  return (
    <ModalFrame closeModal={closeModal}>
      <div ref={rootRef} className="plm-modal-root">
        <style>{MODAL_STYLES}</style>

        <header className="plm-modal-header">
          <div className="plm-header-title-wrap">
            <h2 className="plm-header-title">
              {isGlobalView ? m.globalTitle : gameName}
            </h2>
            {!isGlobalView && appId && <span className="plm-appid-pill">AppID {appId}</span>}
          </div>

          {!loading && isGlobalView && (
            <div className="plm-header-actions">
              <span className="plm-appid-pill">{m.boundGamesCount(globalBoundCount)}</span>
            </div>
          )}
        </header>

        <div className="plm-modal-body">
          <aside className="plm-nav" aria-label={m.navAria}>
            <div className="plm-nav-list" role="tablist" aria-orientation="vertical">
              {sectionsMeta.map((sec) => {
                const count = sectionCounts[sec.id];
                const isActive = activeTab === sec.id;
                return (
                  <button
                    key={sec.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    className="plm-nav-item"
                    data-active={isActive ? 'true' : 'false'}
                    onClick={() => {
                      closeHelp();
                      setActiveTab(sec.id);
                    }}
                  >
                    <span className="plm-nav-item-label">{sec.shortTitle}</span>
                    {count > 0 && <span className="plm-nav-badge">{count}</span>}
                  </button>
                );
              })}

              {!isGlobalView && (
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'extras'}
                  className="plm-nav-item"
                  data-active={activeTab === 'extras' ? 'true' : 'false'}
                  onClick={() => {
                    closeHelp();
                    setActiveTab('extras');
                  }}
                >
                  <span className="plm-nav-item-label">{m.extrasTabTitle}</span>
                  {hasExtras && <span className="plm-nav-dot" title={m.extrasActiveTitle} />}
                </button>
              )}
            </div>

            <div className="plm-nav-footer">
              {appId && (
                <button
                  type="button"
                  className="plm-nav-action"
                  onClick={() => {
                    closeHelp();
                    setManualPreviewEdit(false);
                    setViewContext(isGlobalView ? 'app' : 'global');
                  }}
                >
                  {isGlobalView ? m.backToGame : m.editGlobalProfile}
                </button>
              )}
              {!isGlobalView && appId && (
                <button
                  type="button"
                  className="plm-nav-action"
                  disabled={loading || saving}
                  onClick={handleReimportFromSteam}
                >
                  {m.reimportSteam}
                </button>
              )}
              <button
                type="button"
                className="plm-nav-action plm-nav-action--danger"
                disabled={loading || saving || controlsReadOnly}
                onClick={handleReset}
              >
                {m.resetOptions}
              </button>

              <div className="plm-lang-row">
                <span className="plm-lang-label">{m.languageLabel}</span>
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
            </div>
          </aside>

          <section className="plm-main">
            {!loading && !isGlobalView && appId && (
              <div className="plm-mode-bar">
                <span className="plm-mode-label">{m.modeLabel}</span>
                <div className="plm-segmented" role="radiogroup" aria-label={m.modeGroupAria}>
                  {MODE_ORDER.map((opt, idx) => {
                    const selected = appMode === opt.mode;
                    return (
                      <button
                        key={opt.mode}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        tabIndex={selected ? 0 : -1}
                        className="plm-seg-btn"
                        data-variant={opt.danger ? 'danger' : undefined}
                        data-active={selected ? 'true' : 'false'}
                        onClick={() => handleModeChange(opt.mode)}
                        onKeyDown={(e) => handleModeKeyDown(e, idx)}
                      >
                        {m.modes[opt.mode]}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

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
                      ✕
                    </button>
                  </div>
                )}
              </div>
            )}

            <div className="plm-modal-scroll">
              {loading ? (
                <div className="plm-banner plm-banner--info">{m.loadingText}</div>
              ) : (
                <>
                  <div className="plm-pane-head">
                    <h3 className="plm-pane-title">
                      {activeTab === 'extras' ? m.extrasPane.title : activeSectionMeta?.title}
                    </h3>
                    <p className="plm-pane-sub">
                      {activeTab === 'extras'
                        ? m.extrasPane.subtitle
                        : activeSectionMeta?.subtitle}
                    </p>
                  </div>

                  {activeTab === 'salkim' && (
                    <>
                      <OptionGroupTitle title={m.groups.upscalingDrivers} first />
                      <OptionToggleRow
                        title={m.options.protonUpscalerUpgrade}
                        flagHint="PROTON_UPSCALER_UPGRADE=1"
                        helpKey="protonUpscalerUpgrade"
                        activeHelpKey={activeHelpKey}
                        onToggleHelp={setActiveHelpKey}
                        disabled={controlsReadOnly}
                        lang={language}
                        checked={activeOptions.protonUpscalerUpgrade}
                        onChange={(checked) => updateActiveOptions({ protonUpscalerUpgrade: checked })}
                      />

                      <OptionToggleRow
                        title={m.options.protonUpscalerInfo}
                        flagHint="PROTON_UPSCALER_INFO=1"
                        helpKey="protonUpscalerInfo"
                        activeHelpKey={activeHelpKey}
                        onToggleHelp={setActiveHelpKey}
                        disabled={controlsReadOnly}
                        lang={language}
                        checked={activeOptions.protonUpscalerInfo}
                        onChange={(checked) => updateActiveOptions({ protonUpscalerInfo: checked })}
                      />

                      <OptionToggleRow
                        title={m.options.protonRadv}
                        flagHint="PROTON_RADV=1"
                        helpKey="protonRadv"
                        activeHelpKey={activeHelpKey}
                        onToggleHelp={setActiveHelpKey}
                        disabled={controlsReadOnly}
                        lang={language}
                        checked={activeOptions.protonRadv}
                        onChange={(checked) => updateActiveOptions({ protonRadv: checked })}
                      />

                      <OptionDropdownRow
                        title={m.options.protonUseOptiscaler.title}
                        flagHint={m.options.protonUseOptiscaler.flagHint}
                        helpKey="protonUseOptiscaler"
                        activeHelpKey={activeHelpKey}
                        onToggleHelp={setActiveHelpKey}
                        disabled={controlsReadOnly}
                        lang={language}
                        inline
                        value={activeOptions.protonUseOptiscaler}
                        options={optiscalerOptions}
                        onChange={(val) => updateActiveOptions({ protonUseOptiscaler: val })}
                      />

                      <OptionGroupTitle title={m.groups.hudLatency} />
                      <OptionDropdownRow
                        title={m.options.protonHudLevel.title}
                        flagHint={m.options.protonHudLevel.flagHint}
                        helpKey="protonHudLevel"
                        activeHelpKey={activeHelpKey}
                        onToggleHelp={setActiveHelpKey}
                        disabled={controlsReadOnly}
                        lang={language}
                        value={activeOptions.protonHudLevel}
                        options={protonHudOptions}
                        onChange={(val) =>
                          updateActiveOptions({
                            protonHudLevel: val,
                            ...(val === '' ? { protonHudHide: false, protonHudGraphs: false } : {}),
                          })
                        }
                      />

                      {activeOptions.protonHudLevel !== '' && (
                        <>
                          <OptionToggleRow
                            title={m.options.protonHudHide}
                            flagHint=",hide"
                            helpKey="protonHudHide"
                            activeHelpKey={activeHelpKey}
                            onToggleHelp={setActiveHelpKey}
                            disabled={controlsReadOnly}
                            lang={language}
                            sub
                            checked={activeOptions.protonHudHide}
                            onChange={(checked) => updateActiveOptions({ protonHudHide: checked })}
                          />

                          <OptionToggleRow
                            title={m.options.protonHudGraphs}
                            flagHint=",fps.graph,latency.queue.graph,latency.display.graph"
                            helpKey="protonHudGraphs"
                            activeHelpKey={activeHelpKey}
                            onToggleHelp={setActiveHelpKey}
                            disabled={controlsReadOnly}
                            lang={language}
                            sub
                            checked={activeOptions.protonHudGraphs}
                            onChange={(checked) => updateActiveOptions({ protonHudGraphs: checked })}
                          />
                        </>
                      )}

                      <OptionToggleRow
                        title={m.options.protonDxvkLowLatency}
                        flagHint="PROTON_DXVK_LOWLATENCY=1"
                        helpKey="protonDxvkLowLatency"
                        activeHelpKey={activeHelpKey}
                        onToggleHelp={setActiveHelpKey}
                        disabled={controlsReadOnly}
                        lang={language}
                        checked={activeOptions.protonDxvkLowLatency}
                        onChange={(checked) => updateActiveOptions({ protonDxvkLowLatency: checked })}
                      />

                      <OptionGroupTitle title={m.groups.waylandAudio} />
                      <OptionTextRow
                        title={m.options.waylandPrimaryMonitor.title}
                        flagHint={m.options.waylandPrimaryMonitor.flagHint}
                        helpKey="waylandPrimaryMonitor"
                        activeHelpKey={activeHelpKey}
                        onToggleHelp={setActiveHelpKey}
                        disabled={controlsReadOnly}
                        lang={language}
                        inline
                        value={activeOptions.waylandPrimaryMonitor}
                        placeholder={m.options.waylandPrimaryMonitor.placeholder}
                        onChange={(val) => updateActiveOptions({ waylandPrimaryMonitor: val })}
                      />

                      <OptionToggleRow
                        title={m.options.disableWayland}
                        flagHint="PROTON_ENABLE_WAYLAND=0"
                        helpKey="disableWayland"
                        activeHelpKey={activeHelpKey}
                        onToggleHelp={setActiveHelpKey}
                        disabled={controlsReadOnly}
                        lang={language}
                        checked={activeOptions.disableWayland}
                        onChange={(checked) => updateActiveOptions({ disableWayland: checked })}
                      />

                      <OptionToggleRow
                        title={m.options.disablePipewire}
                        flagHint="PROTON_USE_PIPEWIRE=0"
                        helpKey="disablePipewire"
                        activeHelpKey={activeHelpKey}
                        onToggleHelp={setActiveHelpKey}
                        disabled={controlsReadOnly}
                        lang={language}
                        checked={activeOptions.disablePipewire}
                        onChange={(checked) => updateActiveOptions({ disablePipewire: checked })}
                      />
                    </>
                  )}

                  {activeTab === 'proton' && (
                    <>
                      <OptionGroupTitle title={m.groups.upscalersGpu} first />
                      <OptionToggleRow
                        title={m.options.protonFsr4Upgrade}
                        flagHint="PROTON_FSR4_UPGRADE=1"
                        helpKey="protonFsr4Upgrade"
                        activeHelpKey={activeHelpKey}
                        onToggleHelp={setActiveHelpKey}
                        disabled={controlsReadOnly}
                        lang={language}
                        checked={activeOptions.protonFsr4Upgrade}
                        onChange={(checked) => updateActiveOptions({ protonFsr4Upgrade: checked })}
                      />

                      <OptionToggleRow
                        title={m.options.protonFsr4Rdna3Upgrade}
                        flagHint="PROTON_FSR4_RDNA3_UPGRADE=1"
                        helpKey="protonFsr4Rdna3Upgrade"
                        activeHelpKey={activeHelpKey}
                        onToggleHelp={setActiveHelpKey}
                        disabled={controlsReadOnly}
                        lang={language}
                        checked={activeOptions.protonFsr4Rdna3Upgrade}
                        onChange={(checked) =>
                          updateActiveOptions({ protonFsr4Rdna3Upgrade: checked })
                        }
                      />

                      <OptionToggleRow
                        title={m.options.protonMlfgUpgrade}
                        flagHint="PROTON_MLFG_UPGRADE=1"
                        helpKey="protonMlfgUpgrade"
                        activeHelpKey={activeHelpKey}
                        onToggleHelp={setActiveHelpKey}
                        disabled={controlsReadOnly}
                        lang={language}
                        checked={activeOptions.protonMlfgUpgrade}
                        onChange={(checked) => updateActiveOptions({ protonMlfgUpgrade: checked })}
                      />

                      <OptionToggleRow
                        title={m.options.protonXessUpgrade}
                        flagHint="PROTON_XESS_UPGRADE=1"
                        helpKey="protonXessUpgrade"
                        activeHelpKey={activeHelpKey}
                        onToggleHelp={setActiveHelpKey}
                        disabled={controlsReadOnly}
                        lang={language}
                        checked={activeOptions.protonXessUpgrade}
                        onChange={(checked) => updateActiveOptions({ protonXessUpgrade: checked })}
                      />

                      <OptionToggleRow
                        title={m.options.protonEnableNvapi}
                        flagHint="PROTON_ENABLE_NVAPI=1"
                        helpKey="protonEnableNvapi"
                        activeHelpKey={activeHelpKey}
                        onToggleHelp={setActiveHelpKey}
                        disabled={controlsReadOnly}
                        lang={language}
                        checked={activeOptions.protonEnableNvapi}
                        onChange={(checked) => updateActiveOptions({ protonEnableNvapi: checked })}
                      />

                      <OptionToggleRow
                        title={m.options.protonDlssUpgrade}
                        flagHint="PROTON_DLSS_UPGRADE=1"
                        helpKey="protonDlssUpgrade"
                        activeHelpKey={activeHelpKey}
                        onToggleHelp={setActiveHelpKey}
                        disabled={controlsReadOnly}
                        lang={language}
                        checked={activeOptions.protonDlssUpgrade}
                        onChange={(checked) => updateActiveOptions({ protonDlssUpgrade: checked })}
                      />

                      <OptionToggleRow
                        title={m.options.protonEnableNgxUpdater}
                        flagHint="PROTON_ENABLE_NGX_UPDATER=1"
                        helpKey="protonEnableNgxUpdater"
                        activeHelpKey={activeHelpKey}
                        onToggleHelp={setActiveHelpKey}
                        disabled={controlsReadOnly}
                        lang={language}
                        checked={activeOptions.protonEnableNgxUpdater}
                        onChange={(checked) =>
                          updateActiveOptions({ protonEnableNgxUpdater: checked })
                        }
                      />

                      <OptionToggleRow
                        title={m.options.protonDlssIndicator}
                        flagHint="PROTON_DLSS_INDICATOR=1"
                        helpKey="protonDlssIndicator"
                        activeHelpKey={activeHelpKey}
                        onToggleHelp={setActiveHelpKey}
                        disabled={controlsReadOnly}
                        lang={language}
                        checked={activeOptions.protonDlssIndicator}
                        onChange={(checked) => updateActiveOptions({ protonDlssIndicator: checked })}
                      />

                      <OptionToggleRow
                        title={m.options.protonHideNvidiaGpu}
                        flagHint="PROTON_HIDE_NVIDIA_GPU=1"
                        helpKey="protonHideNvidiaGpu"
                        activeHelpKey={activeHelpKey}
                        onToggleHelp={setActiveHelpKey}
                        disabled={controlsReadOnly}
                        lang={language}
                        checked={activeOptions.protonHideNvidiaGpu}
                        onChange={(checked) => updateActiveOptions({ protonHideNvidiaGpu: checked })}
                      />

                      <OptionGroupTitle title={m.groups.waylandHdrSync} />
                      <OptionToggleRow
                        title={m.options.enableWayland}
                        flagHint="PROTON_ENABLE_WAYLAND=1"
                        helpKey="enableWayland"
                        activeHelpKey={activeHelpKey}
                        onToggleHelp={setActiveHelpKey}
                        disabled={controlsReadOnly}
                        lang={language}
                        checked={activeOptions.enableWayland}
                        onChange={(checked) => updateActiveOptions({ enableWayland: checked })}
                      />

                      <OptionToggleRow
                        title={m.options.enableHdr}
                        flagHint="PROTON_ENABLE_HDR=1"
                        helpKey="enableHdr"
                        activeHelpKey={activeHelpKey}
                        onToggleHelp={setActiveHelpKey}
                        disabled={controlsReadOnly}
                        lang={language}
                        checked={activeOptions.enableHdr}
                        onChange={(checked) => updateActiveOptions({ enableHdr: checked })}
                      />

                      <OptionToggleRow
                        title={m.options.dxvkHdr}
                        flagHint="DXVK_HDR=1"
                        helpKey="dxvkHdr"
                        activeHelpKey={activeHelpKey}
                        onToggleHelp={setActiveHelpKey}
                        disabled={controlsReadOnly}
                        lang={language}
                        checked={activeOptions.dxvkHdr}
                        onChange={(checked) => updateActiveOptions({ dxvkHdr: checked })}
                      />

                      <OptionToggleRow
                        title={m.options.enableHdrWsi}
                        flagHint="ENABLE_HDR_WSI=1"
                        helpKey="enableHdrWsi"
                        activeHelpKey={activeHelpKey}
                        onToggleHelp={setActiveHelpKey}
                        disabled={controlsReadOnly}
                        lang={language}
                        checked={activeOptions.enableHdrWsi}
                        onChange={(checked) => updateActiveOptions({ enableHdrWsi: checked })}
                      />

                      <OptionToggleRow
                        title={m.options.useNtsync}
                        flagHint="PROTON_USE_NTSYNC=1"
                        helpKey="useNtsync"
                        activeHelpKey={activeHelpKey}
                        onToggleHelp={setActiveHelpKey}
                        disabled={controlsReadOnly}
                        lang={language}
                        checked={activeOptions.useNtsync}
                        onChange={(checked) => updateActiveOptions({ useNtsync: checked })}
                      />

                      <OptionToggleRow
                        title={m.options.protonUseWow64}
                        flagHint="PROTON_USE_WOW64=1"
                        helpKey="protonUseWow64"
                        activeHelpKey={activeHelpKey}
                        onToggleHelp={setActiveHelpKey}
                        disabled={controlsReadOnly}
                        lang={language}
                        checked={activeOptions.protonUseWow64}
                        onChange={(checked) => updateActiveOptions({ protonUseWow64: checked })}
                      />

                      <OptionToggleRow
                        title={m.options.protonLocalShaderCache}
                        flagHint="PROTON_LOCAL_SHADER_CACHE=1"
                        helpKey="protonLocalShaderCache"
                        activeHelpKey={activeHelpKey}
                        onToggleHelp={setActiveHelpKey}
                        disabled={controlsReadOnly}
                        lang={language}
                        checked={activeOptions.protonLocalShaderCache}
                        onChange={(checked) =>
                          updateActiveOptions({ protonLocalShaderCache: checked })
                        }
                      />

                      <OptionGroupTitle title={m.groups.modsOverrides} />
                      <OptionTextRow
                        title={m.options.wineDllOverrides.title}
                        flagHint={m.options.wineDllOverrides.flagHint}
                        helpKey="wineDllOverrides"
                        activeHelpKey={activeHelpKey}
                        onToggleHelp={setActiveHelpKey}
                        disabled={controlsReadOnly}
                        lang={language}
                        value={activeOptions.wineDllOverrides}
                        placeholder={m.options.wineDllOverrides.placeholder}
                        onChange={(val) => updateActiveOptions({ wineDllOverrides: val })}
                        extraContent={
                          <div className="plm-chip-row">
                            {DLL_OVERRIDE_PRESETS.map((preset) => (
                              <button
                                key={preset}
                                type="button"
                                className="plm-chip-btn"
                                data-active={
                                  hasDllOverridePreset(activeOptions.wineDllOverrides, preset)
                                    ? 'true'
                                    : 'false'
                                }
                                disabled={controlsReadOnly}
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

                      <OptionGroupTitle title={m.groups.diagnostics} />
                      <OptionToggleRow
                        title={m.options.protonUseWined3d}
                        flagHint="PROTON_USE_WINED3D=1"
                        helpKey="protonUseWined3d"
                        activeHelpKey={activeHelpKey}
                        onToggleHelp={setActiveHelpKey}
                        disabled={controlsReadOnly}
                        lang={language}
                        checked={activeOptions.protonUseWined3d}
                        onChange={(checked) => updateActiveOptions({ protonUseWined3d: checked })}
                      />

                      <OptionToggleRow
                        title={m.options.protonNoD3d11}
                        flagHint="PROTON_NO_D3D11=1"
                        helpKey="protonNoD3d11"
                        activeHelpKey={activeHelpKey}
                        onToggleHelp={setActiveHelpKey}
                        disabled={controlsReadOnly}
                        lang={language}
                        checked={activeOptions.protonNoD3d11}
                        onChange={(checked) => updateActiveOptions({ protonNoD3d11: checked })}
                      />

                      <OptionToggleRow
                        title={m.options.noEsync}
                        flagHint="PROTON_NO_ESYNC=1"
                        helpKey="noEsync"
                        activeHelpKey={activeHelpKey}
                        onToggleHelp={setActiveHelpKey}
                        disabled={controlsReadOnly}
                        lang={language}
                        checked={activeOptions.noEsync}
                        onChange={(checked) => updateActiveOptions({ noEsync: checked })}
                      />

                      <OptionToggleRow
                        title={m.options.noFsync}
                        flagHint="PROTON_NO_FSYNC=1"
                        helpKey="noFsync"
                        activeHelpKey={activeHelpKey}
                        onToggleHelp={setActiveHelpKey}
                        disabled={controlsReadOnly}
                        lang={language}
                        checked={activeOptions.noFsync}
                        onChange={(checked) => updateActiveOptions({ noFsync: checked })}
                      />

                      <OptionToggleRow
                        title={m.options.protonLog}
                        flagHint="PROTON_LOG=1"
                        helpKey="protonLog"
                        activeHelpKey={activeHelpKey}
                        onToggleHelp={setActiveHelpKey}
                        disabled={controlsReadOnly}
                        lang={language}
                        checked={activeOptions.protonLog}
                        onChange={(checked) => updateActiveOptions({ protonLog: checked })}
                      />
                    </>
                  )}

                  {activeTab === 'performance' && (
                    <>
                      <OptionGroupTitle title={m.groups.wrappersCapture} first />
                      <OptionToggleRow
                        title={m.options.gamemode}
                        flagHint="gamemoderun"
                        helpKey="gamemode"
                        activeHelpKey={activeHelpKey}
                        onToggleHelp={setActiveHelpKey}
                        disabled={controlsReadOnly}
                        lang={language}
                        checked={activeOptions.gamemode}
                        onChange={(checked) => updateActiveOptions({ gamemode: checked })}
                      />

                      <OptionToggleRow
                        title={m.options.mangohud}
                        flagHint="mangohud"
                        helpKey="mangohud"
                        activeHelpKey={activeHelpKey}
                        onToggleHelp={setActiveHelpKey}
                        disabled={controlsReadOnly}
                        lang={language}
                        checked={activeOptions.mangohud}
                        onChange={(checked) => updateActiveOptions({ mangohud: checked })}
                      />

                      <OptionToggleRow
                        title={m.options.obsVkCapture}
                        flagHint="OBS_VKCAPTURE=1"
                        helpKey="obsVkCapture"
                        activeHelpKey={activeHelpKey}
                        onToggleHelp={setActiveHelpKey}
                        disabled={controlsReadOnly}
                        lang={language}
                        checked={activeOptions.obsVkCapture}
                        onChange={(checked) => updateActiveOptions({ obsVkCapture: checked })}
                      />

                      <OptionToggleRow
                        title={m.options.unlimitedShaderCache}
                        flagHint="__GL_SHADER_DISK_CACHE_SKIP_CLEANUP=1 MESA_SHADER_CACHE_MAX_SIZE=12G"
                        helpKey="unlimitedShaderCache"
                        activeHelpKey={activeHelpKey}
                        onToggleHelp={setActiveHelpKey}
                        disabled={controlsReadOnly}
                        lang={language}
                        checked={activeOptions.unlimitedShaderCache}
                        onChange={(checked) => updateActiveOptions({ unlimitedShaderCache: checked })}
                      />

                      <OptionGroupTitle title={m.groups.frameLimiters} />
                      <OptionFpsSliderRow
                        title={m.options.dxvkFrameRate.title}
                        flagHint={m.options.dxvkFrameRate.flagHint}
                        helpKey="dxvkFrameRate"
                        activeHelpKey={activeHelpKey}
                        onToggleHelp={setActiveHelpKey}
                        disabled={controlsReadOnly}
                        lang={language}
                        value={activeOptions.dxvkFrameRate}
                        onChange={(val) => updateActiveOptions({ dxvkFrameRate: val })}
                      />

                      <OptionFpsSliderRow
                        title={m.options.vkd3dFrameRate.title}
                        flagHint={m.options.vkd3dFrameRate.flagHint}
                        helpKey="vkd3dFrameRate"
                        activeHelpKey={activeHelpKey}
                        onToggleHelp={setActiveHelpKey}
                        disabled={controlsReadOnly}
                        lang={language}
                        value={activeOptions.vkd3dFrameRate}
                        onChange={(val) => updateActiveOptions({ vkd3dFrameRate: val })}
                      />
                    </>
                  )}

                  {activeTab === 'gamescope' && (
                    <>
                      <OptionToggleRow
                        title={m.options.gamescopeEnabled}
                        flagHint="gamescope ... -- %command%"
                        helpKey="gamescopeEnabled"
                        activeHelpKey={activeHelpKey}
                        onToggleHelp={setActiveHelpKey}
                        disabled={controlsReadOnly}
                        lang={language}
                        checked={activeOptions.gamescopeEnabled}
                        onChange={(checked) => updateActiveOptions({ gamescopeEnabled: checked })}
                      />

                      {!activeOptions.gamescopeEnabled ? (
                        <div className="plm-empty-hint">{m.gamescopeEmptyHint}</div>
                      ) : (
                        <>
                          <OptionGroupTitle title={m.groups.resolutionDisplay} />
                          <OptionResolutionRow
                            title={m.options.gamescopeInternalResolution.title}
                            flagHint={m.options.gamescopeInternalResolution.flagHint}
                            helpKey="gamescopeInternalResolution"
                            activeHelpKey={activeHelpKey}
                            onToggleHelp={setActiveHelpKey}
                            disabled={controlsReadOnly}
                            lang={language}
                            width={activeOptions.gamescopeInternalWidth}
                            height={activeOptions.gamescopeInternalHeight}
                            onChange={(w, h) =>
                              updateActiveOptions({
                                gamescopeInternalWidth: w,
                                gamescopeInternalHeight: h,
                              })
                            }
                          />

                          <OptionResolutionRow
                            title={m.options.gamescopeOutputResolution.title}
                            flagHint={m.options.gamescopeOutputResolution.flagHint}
                            helpKey="gamescopeOutputResolution"
                            activeHelpKey={activeHelpKey}
                            onToggleHelp={setActiveHelpKey}
                            disabled={controlsReadOnly}
                            lang={language}
                            width={activeOptions.gamescopeOutputWidth}
                            height={activeOptions.gamescopeOutputHeight}
                            onChange={(w, h) =>
                              updateActiveOptions({
                                gamescopeOutputWidth: w,
                                gamescopeOutputHeight: h,
                              })
                            }
                          />

                          <OptionRefreshRateRow
                            title={m.options.gamescopeRefreshRate.title}
                            flagHint={m.options.gamescopeRefreshRate.flagHint}
                            helpKey="gamescopeRefreshRate"
                            activeHelpKey={activeHelpKey}
                            onToggleHelp={setActiveHelpKey}
                            disabled={controlsReadOnly}
                            lang={language}
                            value={activeOptions.gamescopeRefreshRate}
                            onChange={(val) => updateActiveOptions({ gamescopeRefreshRate: val })}
                          />

                          <OptionRefreshRateRow
                            title={m.options.gamescopeUnfocusedRefreshRate.title}
                            flagHint={m.options.gamescopeUnfocusedRefreshRate.flagHint}
                            helpKey="gamescopeUnfocusedRefreshRate"
                            activeHelpKey={activeHelpKey}
                            onToggleHelp={setActiveHelpKey}
                            disabled={controlsReadOnly}
                            lang={language}
                            value={activeOptions.gamescopeUnfocusedRefreshRate}
                            presets={GAMESCOPE_UNFOCUSED_FPS_PRESETS}
                            unitSuffix="FPS"
                            placeholder={ui.controls.fpsPlaceholder}
                            onChange={(val) =>
                              updateActiveOptions({ gamescopeUnfocusedRefreshRate: val })
                            }
                          />

                          <OptionDropdownRow
                            title={m.options.gamescopeDisplayMode}
                            flagHint="-f | -b"
                            helpKey="gamescopeDisplayMode"
                            activeHelpKey={activeHelpKey}
                            onToggleHelp={setActiveHelpKey}
                            disabled={controlsReadOnly}
                            lang={language}
                            inline
                            value={activeOptions.gamescopeDisplayMode}
                            options={gamescopeDisplayOptions}
                            onChange={(val) => updateActiveOptions({ gamescopeDisplayMode: val })}
                          />

                          <OptionToggleRow
                            title={m.options.gamescopeForceWindowsFullscreen}
                            flagHint="--force-windows-fullscreen"
                            helpKey="gamescopeForceWindowsFullscreen"
                            activeHelpKey={activeHelpKey}
                            onToggleHelp={setActiveHelpKey}
                            disabled={controlsReadOnly}
                            lang={language}
                            checked={activeOptions.gamescopeForceWindowsFullscreen}
                            onChange={(checked) =>
                              updateActiveOptions({ gamescopeForceWindowsFullscreen: checked })
                            }
                          />

                          <OptionDropdownRow
                            title={m.options.gamescopeFilter}
                            flagHint="-F <linear|nearest|fsr|nis>"
                            helpKey="gamescopeFilter"
                            activeHelpKey={activeHelpKey}
                            onToggleHelp={setActiveHelpKey}
                            disabled={controlsReadOnly}
                            lang={language}
                            inline
                            value={activeOptions.gamescopeFilter}
                            options={gamescopeFilterOptions}
                            onChange={(val) =>
                              updateActiveOptions({
                                gamescopeFilter: val,
                                ...(val !== 'fsr' && val !== 'nis'
                                  ? { gamescopeSharpness: '' }
                                  : {}),
                              })
                            }
                          />

                          {(activeOptions.gamescopeFilter === 'fsr' ||
                            activeOptions.gamescopeFilter === 'nis' ||
                            activeOptions.gamescopeSharpness !== '') && (
                            <OptionSharpnessRow
                              title={m.options.gamescopeSharpness.title}
                              flagHint={m.options.gamescopeSharpness.flagHint}
                              helpKey="gamescopeSharpness"
                              activeHelpKey={activeHelpKey}
                              onToggleHelp={setActiveHelpKey}
                              disabled={controlsReadOnly}
                              lang={language}
                              sub
                              value={activeOptions.gamescopeSharpness}
                              onChange={(val) => updateActiveOptions({ gamescopeSharpness: val })}
                            />
                          )}

                          <OptionGroupTitle title={m.groups.syncHdrCursor} />
                          <OptionToggleRow
                            title={m.options.gamescopeAdaptiveSync}
                            flagHint="--adaptive-sync"
                            helpKey="gamescopeAdaptiveSync"
                            activeHelpKey={activeHelpKey}
                            onToggleHelp={setActiveHelpKey}
                            disabled={controlsReadOnly}
                            lang={language}
                            checked={activeOptions.gamescopeAdaptiveSync}
                            onChange={(checked) =>
                              updateActiveOptions({ gamescopeAdaptiveSync: checked })
                            }
                          />

                          <OptionToggleRow
                            title={m.options.gamescopeImmediateFlips}
                            flagHint="--immediate-flips"
                            helpKey="gamescopeImmediateFlips"
                            activeHelpKey={activeHelpKey}
                            onToggleHelp={setActiveHelpKey}
                            disabled={controlsReadOnly}
                            lang={language}
                            checked={activeOptions.gamescopeImmediateFlips}
                            onChange={(checked) =>
                              updateActiveOptions({ gamescopeImmediateFlips: checked })
                            }
                          />

                          <OptionToggleRow
                            title={m.options.gamescopeHdrEnabled}
                            flagHint="--hdr-enabled"
                            helpKey="gamescopeHdrEnabled"
                            activeHelpKey={activeHelpKey}
                            onToggleHelp={setActiveHelpKey}
                            disabled={controlsReadOnly}
                            lang={language}
                            checked={activeOptions.gamescopeHdrEnabled}
                            onChange={(checked) =>
                              updateActiveOptions({
                                gamescopeHdrEnabled: checked,
                                ...(!checked ? { gamescopeHdrItmEnable: false } : {}),
                              })
                            }
                          />

                          {(activeOptions.gamescopeHdrEnabled ||
                            activeOptions.gamescopeHdrItmEnable) && (
                            <OptionToggleRow
                              title={m.options.gamescopeHdrItmEnable}
                              flagHint="--hdr-itm-enable"
                              helpKey="gamescopeHdrItmEnable"
                              activeHelpKey={activeHelpKey}
                              onToggleHelp={setActiveHelpKey}
                              disabled={controlsReadOnly}
                              lang={language}
                              sub
                              checked={activeOptions.gamescopeHdrItmEnable}
                              onChange={(checked) =>
                                updateActiveOptions({ gamescopeHdrItmEnable: checked })
                              }
                            />
                          )}

                          <OptionToggleRow
                            title={m.options.gamescopeForceGrabCursor}
                            flagHint="--force-grab-cursor"
                            helpKey="gamescopeForceGrabCursor"
                            activeHelpKey={activeHelpKey}
                            onToggleHelp={setActiveHelpKey}
                            disabled={controlsReadOnly}
                            lang={language}
                            checked={activeOptions.gamescopeForceGrabCursor}
                            onChange={(checked) =>
                              updateActiveOptions({ gamescopeForceGrabCursor: checked })
                            }
                          />

                          <OptionGroupTitle title={m.groups.gamescopeIntegration} />
                          <OptionToggleRow
                            title={m.options.gamescopeExposeWayland}
                            flagHint="--expose-wayland"
                            helpKey="gamescopeExposeWayland"
                            activeHelpKey={activeHelpKey}
                            onToggleHelp={setActiveHelpKey}
                            disabled={controlsReadOnly}
                            lang={language}
                            checked={activeOptions.gamescopeExposeWayland}
                            onChange={(checked) =>
                              updateActiveOptions({ gamescopeExposeWayland: checked })
                            }
                          />

                          <OptionToggleRow
                            title={m.options.gamescopeMangoApp}
                            flagHint="--mangoapp"
                            helpKey="gamescopeMangoApp"
                            activeHelpKey={activeHelpKey}
                            onToggleHelp={setActiveHelpKey}
                            disabled={controlsReadOnly}
                            lang={language}
                            checked={activeOptions.gamescopeMangoApp}
                            onChange={(checked) =>
                              updateActiveOptions({ gamescopeMangoApp: checked })
                            }
                          />

                          <OptionToggleRow
                            title={m.options.gamescopeRt}
                            flagHint="--rt"
                            helpKey="gamescopeRt"
                            activeHelpKey={activeHelpKey}
                            onToggleHelp={setActiveHelpKey}
                            disabled={controlsReadOnly}
                            lang={language}
                            checked={activeOptions.gamescopeRt}
                            onChange={(checked) => updateActiveOptions({ gamescopeRt: checked })}
                          />
                        </>
                      )}
                    </>
                  )}

                  {activeTab === 'extras' && !isGlobalView && (
                    <>
                      <OptionTextRow
                        title={m.options.extraArgs.title}
                        flagHint={m.options.extraArgs.flagHint}
                        helpKey="extraArgs"
                        activeHelpKey={activeHelpKey}
                        onToggleHelp={setActiveHelpKey}
                        lang={language}
                        value={extraArgs}
                        placeholder={m.options.extraArgs.placeholder}
                        onChange={setExtraArgs}
                      />

                      <OptionTextRow
                        title={m.options.customPrefixArgs.title}
                        flagHint={m.options.customPrefixArgs.flagHint}
                        helpKey="customPrefixArgs"
                        activeHelpKey={activeHelpKey}
                        onToggleHelp={setActiveHelpKey}
                        disabled={appMode === 'disabled'}
                        lang={language}
                        value={customPrefixArgs}
                        placeholder={m.options.customPrefixArgs.placeholder}
                        onChange={setCustomPrefixArgs}
                      />

                      {customGamescopeArgs.trim().length > 0 && (
                        <div className="plm-empty-hint">
                          {m.extrasPane.preservedGamescope}{' '}
                          <code>{customGamescopeArgs.trim()}</code>
                        </div>
                      )}
                    </>
                  )}
                </>
              )}
            </div>
          </section>
        </div>

        <footer className="plm-modal-footer">
          {!manualPreviewEdit ? (
            <div className="plm-cmd-bar">
              <span className="plm-cmd-prefix">$</span>
              <div
                className={`plm-cmd-line ${previewValue ? '' : 'plm-cmd-line--empty'}`.trim()}
                title={previewValue || m.footer.noOptionsTitle}
              >
                {previewValue || m.footer.emptyCommandHint}
              </div>
              <button
                type="button"
                className="plm-cmd-btn"
                data-active={copied ? 'true' : 'false'}
                disabled={loading}
                onClick={handleCopyCommand}
              >
                {copied ? m.footer.copied : m.footer.copy}
              </button>
              <button
                type="button"
                className="plm-cmd-btn"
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
            <>
              <div className="plm-preview-head">
                <span className="plm-preview-title">{m.footer.manualTitle}</span>
                <div className="plm-btn-group">
                  <button
                    type="button"
                    className="plm-cmd-btn"
                    onClick={handleApplyManualPreviewToControls}
                  >
                    {m.footer.applyToControls}
                  </button>
                  <button
                    type="button"
                    className="plm-cmd-btn"
                    onClick={() => setManualPreviewEdit(false)}
                  >
                    {m.footer.done}
                  </button>
                </div>
              </div>
              <textarea
                className="plm-preview-textarea"
                value={manualPreviewText}
                placeholder={m.footer.manualPlaceholder}
                onChange={(e) => setManualPreviewText(e.target.value)}
              />
            </>
          )}

          <div className="plm-footer-actions">
            <span className="plm-footer-meta">
              {!isGlobalView && appMode === 'disabled'
                ? m.footer.disabledMeta
                : m.footer.activeOptionsCount(totalActiveCount)}
            </span>

            <div className="plm-btn-group">
              {isGlobalView && (
                <NativeButton
                  subtle
                  disabled={loading || saving}
                  onClick={handleApplyGlobalToAllConfigured}
                >
                  {m.footer.syncAll(globalBoundCount)}
                </NativeButton>
              )}

              <NativeButton primary disabled={loading || saving} onClick={handleSave}>
                {saving
                  ? m.footer.applying
                  : isGlobalView
                    ? m.footer.saveGlobal
                    : m.footer.saveSteam}
              </NativeButton>

              {!HAS_NATIVE_MODAL_ROOT && closeModal && (
                <NativeButton subtle onClick={closeModal}>
                  {m.footer.close}
                </NativeButton>
              )}
            </div>
          </div>
        </footer>
      </div>
    </ModalFrame>
  );
}
