import { ModalRoot } from '@steambrew/client';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  GAMESCOPE_DISPLAY_OPTIONS,
  GAMESCOPE_FILTER_OPTIONS,
  OPTISCALER_OPTIONS,
  PROTON_HUD_OPTIONS,
  SECTIONS_META,
} from '../domain/catalog';
import {
  buildLaunchCommand,
  countActiveOptionsBySection,
  resetOptionsPreservingDefaults,
} from '../domain/commandBuilder';
import { parseLaunchCommand } from '../domain/commandParser';
import { getGlobalBoundAppIds, resolveEffectiveCommandForApp } from '../domain/profiles';
import {
  createDefaultLaunchOptions,
  type AppProfileMode,
  type LaunchOptionsConfig,
  type OptionSectionId,
  type ProfilesStore,
} from '../domain/types';
import {
  getCachedStore,
  loadProfilesStore,
  saveProfilesStore,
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

  const gameName = useMemo(() => (appId ? getAppDisplayName(appId) : 'Perfil Global'), [appId]);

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

      setStore(loadedStore);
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
              text: 'Opções existentes da Steam importadas automaticamente, preservando argumentos extras.',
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
                text: `Argumentos manuais preservados (${parsed.extraArgs}). Herdará o Perfil Global ao salvar.`,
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
        setBanner({
          type: 'error',
          text: `Erro ao inicializar dados do jogo: ${err instanceof Error ? err.message : String(err)}`,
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
      return next;
    };

    if (isGlobalView) {
      setDraftGlobal(applyPatch);
    } else {
      setAppOptions(applyPatch);
    }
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

  const handleCloneGlobalIntoCustom = () => {
    setAppMode('custom');
    setAppOptions({ ...draftGlobal });
    setBanner({
      type: 'info',
      text: 'Opções do Perfil Global clonadas para personalização exclusiva deste jogo.',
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
      text: raw.trim()
        ? 'Comando atual da Steam reimportado com sucesso.'
        : 'Nenhuma Launch Option configurada na Steam para este jogo.',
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
      text: 'Comando analisado e sincronizado nos controles visuais.',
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
            ? `Aplicado na Steam para ${gameName}! Aviso de disco: ${persistRes.warning}`
            : `Launch Options aplicadas na Steam para ${gameName}.`,
        });
      } else {
        const persistRes = await saveProfilesStore(nextStore);
        setStore(nextStore);
        setBanner({
          type: persistRes.warning ? 'warn' : 'success',
          text: persistRes.warning
            ? `Perfil Global atualizado em cache local (${persistRes.warning}).`
            : 'Perfil Global salvo com sucesso.',
        });
      }
    } catch (err) {
      setBanner({
        type: 'error',
        text: `Falha ao aplicar/salvar: ${err instanceof Error ? err.message : String(err)}`,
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
          text: `Perfil Global salvo, aplicado em ${appliedCount} jogo(s), mas falhou nos AppIDs: ${failedIds.join(', ')}.`,
        });
      } else {
        setBanner({
          type: persistRes.warning ? 'warn' : 'success',
          text:
            boundIds.length === 0
              ? 'Perfil Global salvo! Nenhum jogo está registrado ainda no modo Global.'
              : `Perfil Global salvo e sincronizado na Steam para ${appliedCount} jogo(s).`,
        });
      }
    } catch (err) {
      setBanner({
        type: 'error',
        text: `Erro ao sincronizar Perfil Global: ${err instanceof Error ? err.message : String(err)}`,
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
        text: 'Não foi possível copiar automaticamente para a área de transferência.',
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
        text: 'Opções do Perfil Global resetadas (clique em Salvar para confirmar).',
      });
    } else {
      setAppOptions(empty);
      setCustomPrefixArgs('');
      setCustomGamescopeArgs('');
      setBanner({
        type: 'info',
        text: 'Opções deste jogo resetadas (clique em Salvar e Aplicar para confirmar).',
      });
    }
  };

  const hudConflict = Boolean(activeOptions.protonHudLevel && activeOptions.mangohud);
  const globalBoundCount = getGlobalBoundAppIds(store).length;
  const activeSectionMeta = SECTIONS_META.find((s) => s.id === activeTab);
  const previewValue = manualPreviewEdit ? manualPreviewText : generatedPreview;

  const hasBanners = Boolean(
    (!loading && !isGlobalView && (appMode === 'global' || appMode === 'disabled')) ||
      hudConflict ||
      banner,
  );

  return (
    <ModalFrame closeModal={closeModal}>
      <div ref={rootRef} className="plm-modal-root">
        <style>{MODAL_STYLES}</style>

        <header className="plm-modal-header">
          <div className="plm-header-title-wrap">
            <h2 className="plm-header-title">
              {isGlobalView ? 'Perfil Global (Padrão)' : gameName}
            </h2>
            {!isGlobalView && appId && <span className="plm-appid-pill">AppID {appId}</span>}
          </div>

          <div className="plm-header-actions">
            {!loading && !isGlobalView && appId && (
              <div className="plm-segmented" role="radiogroup" aria-label="Modo de operação">
                <button
                  type="button"
                  className="plm-seg-btn"
                  data-active={appMode === 'global' ? 'true' : 'false'}
                  onClick={() => handleModeChange('global')}
                >
                  Global
                </button>
                <button
                  type="button"
                  className="plm-seg-btn"
                  data-active={appMode === 'custom' ? 'true' : 'false'}
                  onClick={() => handleModeChange('custom')}
                >
                  Personalizado
                </button>
                <button
                  type="button"
                  className="plm-seg-btn"
                  data-variant="danger"
                  data-active={appMode === 'disabled' ? 'true' : 'false'}
                  onClick={() => handleModeChange('disabled')}
                >
                  Desativado
                </button>
              </div>
            )}

            {!loading && isGlobalView && (
              <span className="plm-appid-pill">
                {globalBoundCount === 1
                  ? '1 jogo vinculado'
                  : `${globalBoundCount} jogos vinculados`}
              </span>
            )}
          </div>
        </header>

        <div className="plm-modal-body">
          <aside className="plm-nav" aria-label="Categorias de opções">
            <div className="plm-nav-list" role="tablist" aria-orientation="vertical">
              {SECTIONS_META.map((sec) => {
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
                  <span className="plm-nav-item-label">Argumentos Extras</span>
                  {hasExtras && <span className="plm-nav-dot" title="Argumentos ativos" />}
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
                  {isGlobalView ? 'Voltar para o Jogo' : 'Editar Perfil Global'}
                </button>
              )}
              {!isGlobalView && appId && (
                <button
                  type="button"
                  className="plm-nav-action"
                  disabled={loading || saving}
                  onClick={handleReimportFromSteam}
                >
                  Reimportar da Steam
                </button>
              )}
              <button
                type="button"
                className="plm-nav-action plm-nav-action--danger"
                disabled={loading || saving || controlsReadOnly}
                onClick={handleReset}
              >
                Resetar opções
              </button>
            </div>
          </aside>

          <section className="plm-main">
            {hasBanners && (
              <div className="plm-banners">
                {!loading && !isGlobalView && appMode === 'global' && (
                  <div className="plm-banner plm-banner--info">
                    <span className="plm-banner-text">
                      Herdando o <strong>Perfil Global</strong> (somente leitura).
                    </span>
                    <div className="plm-banner-actions">
                      <button
                        type="button"
                        className="plm-banner-btn"
                        onClick={handleCloneGlobalIntoCustom}
                      >
                        Personalizar este jogo
                      </button>
                    </div>
                  </div>
                )}

                {!loading && !isGlobalView && appMode === 'disabled' && (
                  <div className="plm-banner plm-banner--warn">
                    <span className="plm-banner-text">
                      Modo desativado — salva apenas Argumentos Extras do jogo.
                    </span>
                  </div>
                )}

                {hudConflict && (
                  <div className="plm-banner plm-banner--warn">
                    <span className="plm-banner-text">
                      <strong>PROTON_HUD</strong> e <strong>MangoHud</strong> estão ambos ativos
                      (overlays duplicados).
                    </span>
                  </div>
                )}

                {banner && (
                  <div className={`plm-banner plm-banner--${banner.type}`}>
                    <span className="plm-banner-text">{banner.text}</span>
                    <button
                      type="button"
                      className="plm-banner-close"
                      aria-label="Fechar aviso"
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
                <div className="plm-banner plm-banner--info">
                  Carregando perfis e opções atuais da Steam...
                </div>
              ) : (
                <>
                  <div className="plm-pane-head">
                    <h3 className="plm-pane-title">
                      {activeTab === 'extras'
                        ? 'Argumentos Extras e Prefixos'
                        : activeSectionMeta?.title}
                    </h3>
                    <p className="plm-pane-sub">
                      {activeTab === 'extras'
                        ? 'Parâmetros adicionais preservados antes ou depois de %command% para este jogo.'
                        : activeSectionMeta?.subtitle}
                    </p>
                  </div>

                  {activeTab === 'salkim' && (
                    <>
                      <OptionGroupTitle title="Upscaling & Drivers" first />
                      <OptionToggleRow
                        title="Upgrade Automático de Upscalers (FSR 4 / DLSS / XeSS)"
                        flagHint="PROTON_UPSCALER_UPGRADE=1"
                        helpKey="protonUpscalerUpgrade"
                        activeHelpKey={activeHelpKey}
                        onToggleHelp={setActiveHelpKey}
                        disabled={controlsReadOnly}
                        checked={activeOptions.protonUpscalerUpgrade}
                        onChange={(checked) => updateActiveOptions({ protonUpscalerUpgrade: checked })}
                      />

                      <OptionToggleRow
                        title="Diagnóstico do Upscaler na Tela"
                        flagHint="PROTON_UPSCALER_INFO=1"
                        helpKey="protonUpscalerInfo"
                        activeHelpKey={activeHelpKey}
                        onToggleHelp={setActiveHelpKey}
                        disabled={controlsReadOnly}
                        checked={activeOptions.protonUpscalerInfo}
                        onChange={(checked) => updateActiveOptions({ protonUpscalerInfo: checked })}
                      />

                      <OptionToggleRow
                        title="Driver Vulkan RADV Empacotado (Mesa Dev)"
                        flagHint="PROTON_RADV=1"
                        helpKey="protonRadv"
                        activeHelpKey={activeHelpKey}
                        onToggleHelp={setActiveHelpKey}
                        disabled={controlsReadOnly}
                        checked={activeOptions.protonRadv}
                        onChange={(checked) => updateActiveOptions({ protonRadv: checked })}
                      />

                      <OptionDropdownRow
                        title="OptiScaler Automático"
                        flagHint="PROTON_USE_OPTISCALER=<valor>"
                        helpKey="protonUseOptiscaler"
                        activeHelpKey={activeHelpKey}
                        onToggleHelp={setActiveHelpKey}
                        disabled={controlsReadOnly}
                        inline
                        value={activeOptions.protonUseOptiscaler}
                        options={OPTISCALER_OPTIONS}
                        onChange={(val) => updateActiveOptions({ protonUseOptiscaler: val })}
                      />

                      <OptionGroupTitle title="HUD & Latência" />
                      <OptionDropdownRow
                        title="HUD Nativo do Proton Salkim"
                        flagHint="PROTON_HUD=<valor>"
                        helpKey="protonHudLevel"
                        activeHelpKey={activeHelpKey}
                        onToggleHelp={setActiveHelpKey}
                        disabled={controlsReadOnly}
                        value={activeOptions.protonHudLevel}
                        options={PROTON_HUD_OPTIONS}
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
                            title="Iniciar HUD oculto (Ctrl+Shift+O)"
                            flagHint=",hide"
                            helpKey="protonHudHide"
                            activeHelpKey={activeHelpKey}
                            onToggleHelp={setActiveHelpKey}
                            disabled={controlsReadOnly}
                            sub
                            checked={activeOptions.protonHudHide}
                            onChange={(checked) => updateActiveOptions({ protonHudHide: checked })}
                          />

                          <OptionToggleRow
                            title="Gráficos de frametime e latência"
                            flagHint=",fps.graph,latency.queue.graph,latency.display.graph"
                            helpKey="protonHudGraphs"
                            activeHelpKey={activeHelpKey}
                            onToggleHelp={setActiveHelpKey}
                            disabled={controlsReadOnly}
                            sub
                            checked={activeOptions.protonHudGraphs}
                            onChange={(checked) => updateActiveOptions({ protonHudGraphs: checked })}
                          />
                        </>
                      )}

                      <OptionToggleRow
                        title="Baixa Latência Estendida DXVK"
                        flagHint="PROTON_DXVK_LOWLATENCY=1"
                        helpKey="protonDxvkLowLatency"
                        activeHelpKey={activeHelpKey}
                        onToggleHelp={setActiveHelpKey}
                        disabled={controlsReadOnly}
                        checked={activeOptions.protonDxvkLowLatency}
                        onChange={(checked) => updateActiveOptions({ protonDxvkLowLatency: checked })}
                      />

                      <OptionGroupTitle title="Wayland & Áudio" />
                      <OptionTextRow
                        title="Forçar Monitor Principal no Wayland"
                        flagHint="WAYLANDDRV_PRIMARY_MONITOR=<saída>"
                        helpKey="waylandPrimaryMonitor"
                        activeHelpKey={activeHelpKey}
                        onToggleHelp={setActiveHelpKey}
                        disabled={controlsReadOnly}
                        inline
                        value={activeOptions.waylandPrimaryMonitor}
                        placeholder="Ex: DP-1"
                        onChange={(val) => updateActiveOptions({ waylandPrimaryMonitor: val })}
                      />

                      <OptionToggleRow
                        title="Desativar Wayland Nativo (XWayland)"
                        flagHint="PROTON_ENABLE_WAYLAND=0"
                        helpKey="disableWayland"
                        activeHelpKey={activeHelpKey}
                        onToggleHelp={setActiveHelpKey}
                        disabled={controlsReadOnly}
                        checked={activeOptions.disableWayland}
                        onChange={(checked) => updateActiveOptions({ disableWayland: checked })}
                      />

                      <OptionToggleRow
                        title="Desativar Áudio PipeWire Nativo"
                        flagHint="PROTON_USE_PIPEWIRE=0"
                        helpKey="disablePipewire"
                        activeHelpKey={activeHelpKey}
                        onToggleHelp={setActiveHelpKey}
                        disabled={controlsReadOnly}
                        checked={activeOptions.disablePipewire}
                        onChange={(checked) => updateActiveOptions({ disablePipewire: checked })}
                      />
                    </>
                  )}

                  {activeTab === 'proton' && (
                    <>
                      <OptionGroupTitle title="Recursos & Compatibilidade" first />
                      <OptionToggleRow
                        title="Upgrade FSR 4 (GE-Proton)"
                        flagHint="PROTON_FSR4_UPGRADE=1"
                        helpKey="protonFsr4Upgrade"
                        activeHelpKey={activeHelpKey}
                        onToggleHelp={setActiveHelpKey}
                        disabled={controlsReadOnly}
                        checked={activeOptions.protonFsr4Upgrade}
                        onChange={(checked) => updateActiveOptions({ protonFsr4Upgrade: checked })}
                      />

                      <OptionToggleRow
                        title="Upgrade Frame Generation MLFG (GE-Proton)"
                        flagHint="PROTON_MLFG_UPGRADE=1"
                        helpKey="protonMlfgUpgrade"
                        activeHelpKey={activeHelpKey}
                        onToggleHelp={setActiveHelpKey}
                        disabled={controlsReadOnly}
                        checked={activeOptions.protonMlfgUpgrade}
                        onChange={(checked) => updateActiveOptions({ protonMlfgUpgrade: checked })}
                      />

                      <OptionToggleRow
                        title="Ativar Wayland Nativo (GE / Experimental)"
                        flagHint="PROTON_ENABLE_WAYLAND=1"
                        helpKey="enableWayland"
                        activeHelpKey={activeHelpKey}
                        onToggleHelp={setActiveHelpKey}
                        disabled={controlsReadOnly}
                        checked={activeOptions.enableWayland}
                        onChange={(checked) => updateActiveOptions({ enableWayland: checked })}
                      />

                      <OptionToggleRow
                        title="Habilitar HDR no Wayland"
                        flagHint="PROTON_ENABLE_HDR=1"
                        helpKey="enableHdr"
                        activeHelpKey={activeHelpKey}
                        onToggleHelp={setActiveHelpKey}
                        disabled={controlsReadOnly}
                        checked={activeOptions.enableHdr}
                        onChange={(checked) => updateActiveOptions({ enableHdr: checked })}
                      />

                      <OptionToggleRow
                        title="Sincronização NTSync"
                        flagHint="PROTON_USE_NTSYNC=1"
                        helpKey="useNtsync"
                        activeHelpKey={activeHelpKey}
                        onToggleHelp={setActiveHelpKey}
                        disabled={controlsReadOnly}
                        checked={activeOptions.useNtsync}
                        onChange={(checked) => updateActiveOptions({ useNtsync: checked })}
                      />

                      <OptionGroupTitle title="Diagnóstico & Troubleshooting" />
                      <OptionToggleRow
                        title="Desativar Esync"
                        flagHint="PROTON_NO_ESYNC=1"
                        helpKey="noEsync"
                        activeHelpKey={activeHelpKey}
                        onToggleHelp={setActiveHelpKey}
                        disabled={controlsReadOnly}
                        checked={activeOptions.noEsync}
                        onChange={(checked) => updateActiveOptions({ noEsync: checked })}
                      />

                      <OptionToggleRow
                        title="Desativar Fsync"
                        flagHint="PROTON_NO_FSYNC=1"
                        helpKey="noFsync"
                        activeHelpKey={activeHelpKey}
                        onToggleHelp={setActiveHelpKey}
                        disabled={controlsReadOnly}
                        checked={activeOptions.noFsync}
                        onChange={(checked) => updateActiveOptions({ noFsync: checked })}
                      />

                      <OptionToggleRow
                        title="Gerar Log de Diagnóstico"
                        flagHint="PROTON_LOG=1"
                        helpKey="protonLog"
                        activeHelpKey={activeHelpKey}
                        onToggleHelp={setActiveHelpKey}
                        disabled={controlsReadOnly}
                        checked={activeOptions.protonLog}
                        onChange={(checked) => updateActiveOptions({ protonLog: checked })}
                      />
                    </>
                  )}

                  {activeTab === 'performance' && (
                    <>
                      <OptionToggleRow
                        title="GameMode"
                        flagHint="gamemoderun"
                        helpKey="gamemode"
                        activeHelpKey={activeHelpKey}
                        onToggleHelp={setActiveHelpKey}
                        disabled={controlsReadOnly}
                        checked={activeOptions.gamemode}
                        onChange={(checked) => updateActiveOptions({ gamemode: checked })}
                      />

                      <OptionToggleRow
                        title="MangoHud"
                        flagHint="mangohud"
                        helpKey="mangohud"
                        activeHelpKey={activeHelpKey}
                        onToggleHelp={setActiveHelpKey}
                        disabled={controlsReadOnly}
                        checked={activeOptions.mangohud}
                        onChange={(checked) => updateActiveOptions({ mangohud: checked })}
                      />

                      <OptionFpsSliderRow
                        title="Limitar FPS via DXVK"
                        flagHint="DXVK_FRAME_RATE=<número>"
                        helpKey="dxvkFrameRate"
                        activeHelpKey={activeHelpKey}
                        onToggleHelp={setActiveHelpKey}
                        disabled={controlsReadOnly}
                        value={activeOptions.dxvkFrameRate}
                        onChange={(val) => updateActiveOptions({ dxvkFrameRate: val })}
                      />

                      <OptionToggleRow
                        title="Cache de Shaders Expandido (12 GB)"
                        flagHint="__GL_SHADER_DISK_CACHE_SKIP_CLEANUP=1 MESA_SHADER_CACHE_MAX_SIZE=12G"
                        helpKey="unlimitedShaderCache"
                        activeHelpKey={activeHelpKey}
                        onToggleHelp={setActiveHelpKey}
                        disabled={controlsReadOnly}
                        checked={activeOptions.unlimitedShaderCache}
                        onChange={(checked) => updateActiveOptions({ unlimitedShaderCache: checked })}
                      />
                    </>
                  )}

                  {activeTab === 'gamescope' && (
                    <>
                      <OptionToggleRow
                        title="Ativar Gamescope"
                        flagHint="gamescope ... -- %command%"
                        helpKey="gamescopeEnabled"
                        activeHelpKey={activeHelpKey}
                        onToggleHelp={setActiveHelpKey}
                        disabled={controlsReadOnly}
                        checked={activeOptions.gamescopeEnabled}
                        onChange={(checked) => updateActiveOptions({ gamescopeEnabled: checked })}
                      />

                      {!activeOptions.gamescopeEnabled ? (
                        <div className="plm-empty-hint">
                          Ative o Gamescope acima para configurar resolução interna e de saída,
                          taxa de atualização em Hz, VRR/FreeSync, baixa latência, HDR, filtros
                          FSR/NIS e captura de cursor.
                        </div>
                      ) : (
                        <>
                          <OptionGroupTitle title="Resolução & Tela" />
                          <OptionResolutionRow
                            title="Resolução Interna do Jogo"
                            flagHint="-w <largura> -h <altura>"
                            helpKey="gamescopeInternalResolution"
                            activeHelpKey={activeHelpKey}
                            onToggleHelp={setActiveHelpKey}
                            disabled={controlsReadOnly}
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
                            title="Resolução de Saída / Monitor"
                            flagHint="-W <largura> -H <altura>"
                            helpKey="gamescopeOutputResolution"
                            activeHelpKey={activeHelpKey}
                            onToggleHelp={setActiveHelpKey}
                            disabled={controlsReadOnly}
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
                            title="Taxa de Atualização / Limite de Hz"
                            flagHint="-r <valor>"
                            helpKey="gamescopeRefreshRate"
                            activeHelpKey={activeHelpKey}
                            onToggleHelp={setActiveHelpKey}
                            disabled={controlsReadOnly}
                            value={activeOptions.gamescopeRefreshRate}
                            onChange={(val) => updateActiveOptions({ gamescopeRefreshRate: val })}
                          />

                          <OptionDropdownRow
                            title="Modo de Exibição"
                            flagHint="-f | -b"
                            helpKey="gamescopeDisplayMode"
                            activeHelpKey={activeHelpKey}
                            onToggleHelp={setActiveHelpKey}
                            disabled={controlsReadOnly}
                            inline
                            value={activeOptions.gamescopeDisplayMode}
                            options={GAMESCOPE_DISPLAY_OPTIONS}
                            onChange={(val) => updateActiveOptions({ gamescopeDisplayMode: val })}
                          />

                          <OptionDropdownRow
                            title="Upscaling Integrado"
                            flagHint="-F <linear|nearest|fsr|nis>"
                            helpKey="gamescopeFilter"
                            activeHelpKey={activeHelpKey}
                            onToggleHelp={setActiveHelpKey}
                            disabled={controlsReadOnly}
                            inline
                            value={activeOptions.gamescopeFilter}
                            options={GAMESCOPE_FILTER_OPTIONS}
                            onChange={(val) => updateActiveOptions({ gamescopeFilter: val })}
                          />

                          <OptionGroupTitle title="Sync, HDR & Cursor" />
                          <OptionToggleRow
                            title="Adaptive Sync / FreeSync / VRR"
                            flagHint="--adaptive-sync"
                            helpKey="gamescopeAdaptiveSync"
                            activeHelpKey={activeHelpKey}
                            onToggleHelp={setActiveHelpKey}
                            disabled={controlsReadOnly}
                            checked={activeOptions.gamescopeAdaptiveSync}
                            onChange={(checked) =>
                              updateActiveOptions({ gamescopeAdaptiveSync: checked })
                            }
                          />

                          <OptionToggleRow
                            title="Immediate Flips (Baixa Latência)"
                            flagHint="--immediate-flips"
                            helpKey="gamescopeImmediateFlips"
                            activeHelpKey={activeHelpKey}
                            onToggleHelp={setActiveHelpKey}
                            disabled={controlsReadOnly}
                            checked={activeOptions.gamescopeImmediateFlips}
                            onChange={(checked) =>
                              updateActiveOptions({ gamescopeImmediateFlips: checked })
                            }
                          />

                          <OptionToggleRow
                            title="HDR no Gamescope"
                            flagHint="--hdr-enabled"
                            helpKey="gamescopeHdrEnabled"
                            activeHelpKey={activeHelpKey}
                            onToggleHelp={setActiveHelpKey}
                            disabled={controlsReadOnly}
                            checked={activeOptions.gamescopeHdrEnabled}
                            onChange={(checked) =>
                              updateActiveOptions({ gamescopeHdrEnabled: checked })
                            }
                          />

                          <OptionToggleRow
                            title="Forçar Captura de Mouse"
                            flagHint="--force-grab-cursor"
                            helpKey="gamescopeForceGrabCursor"
                            activeHelpKey={activeHelpKey}
                            onToggleHelp={setActiveHelpKey}
                            disabled={controlsReadOnly}
                            checked={activeOptions.gamescopeForceGrabCursor}
                            onChange={(checked) =>
                              updateActiveOptions({ gamescopeForceGrabCursor: checked })
                            }
                          />
                        </>
                      )}
                    </>
                  )}

                  {activeTab === 'extras' && !isGlobalView && (
                    <>
                      <OptionTextRow
                        title="Argumentos Extras do Jogo (após %command%)"
                        flagHint="%command% <args>"
                        helpKey="extraArgs"
                        activeHelpKey={activeHelpKey}
                        onToggleHelp={setActiveHelpKey}
                        value={extraArgs}
                        placeholder="Ex: -dx11 +fps_max 0 -novid"
                        onChange={setExtraArgs}
                      />

                      <OptionTextRow
                        title="Argumentos de Prefixo Personalizados (antes do %command%)"
                        flagHint="<prefixo manual>"
                        helpKey="customPrefixArgs"
                        activeHelpKey={activeHelpKey}
                        onToggleHelp={setActiveHelpKey}
                        disabled={appMode === 'disabled'}
                        value={customPrefixArgs}
                        placeholder="Ex: MANGOHUD_CONFIG=fps_limit=60 OBS_VKCAPTURE=1"
                        onChange={setCustomPrefixArgs}
                      />

                      {customGamescopeArgs.trim().length > 0 && (
                        <div className="plm-empty-hint">
                          Flags extras do Gamescope preservadas automaticamente:{' '}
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
                title={previewValue || 'Nenhuma opção ativa'}
              >
                {previewValue || '(nenhuma opção ativa — Launch Options ficará vazia)'}
              </div>
              <button
                type="button"
                className="plm-cmd-btn"
                data-active={copied ? 'true' : 'false'}
                disabled={loading}
                onClick={handleCopyCommand}
              >
                {copied ? 'Copiado ✓' : 'Copiar'}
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
                Editar
              </button>
            </div>
          ) : (
            <>
              <div className="plm-preview-head">
                <span className="plm-preview-title">Edição manual do comando</span>
                <div className="plm-btn-group">
                  <button
                    type="button"
                    className="plm-cmd-btn"
                    onClick={handleApplyManualPreviewToControls}
                  >
                    Aplicar nos controles
                  </button>
                  <button
                    type="button"
                    className="plm-cmd-btn"
                    onClick={() => setManualPreviewEdit(false)}
                  >
                    Concluir
                  </button>
                </div>
              </div>
              <textarea
                className="plm-preview-textarea"
                value={manualPreviewText}
                placeholder="(Nenhuma opção ativa — Launch Options da Steam ficará vazia)"
                onChange={(e) => setManualPreviewText(e.target.value)}
              />
            </>
          )}

          <div className="plm-footer-actions">
            <span className="plm-footer-meta">
              {!isGlobalView && appMode === 'disabled'
                ? 'Modo desativado'
                : totalActiveCount === 1
                  ? '1 opção ativa'
                  : `${totalActiveCount} opções ativas`}
            </span>

            <div className="plm-btn-group">
              {isGlobalView && (
                <NativeButton
                  subtle
                  disabled={loading || saving}
                  onClick={handleApplyGlobalToAllConfigured}
                >
                  Sincronizar todos ({globalBoundCount})
                </NativeButton>
              )}

              <NativeButton primary disabled={loading || saving} onClick={handleSave}>
                {saving
                  ? 'Aplicando...'
                  : isGlobalView
                    ? 'Salvar Perfil Global'
                    : 'Salvar e Aplicar na Steam'}
              </NativeButton>

              {!HAS_NATIVE_MODAL_ROOT && closeModal && (
                <NativeButton subtle onClick={closeModal}>
                  Fechar
                </NativeButton>
              )}
            </div>
          </div>
        </footer>
      </div>
    </ModalFrame>
  );
}
