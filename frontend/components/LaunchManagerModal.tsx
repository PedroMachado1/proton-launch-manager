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
  getProfilesFilePath,
  loadProfilesStore,
  saveProfilesStore,
} from '../services/profileStorage';
import {
  copyToClipboard,
  getAppDisplayName,
  getSteamLaunchOptions,
  setSteamLaunchOptions,
} from '../services/steamApps';
import { HelpButton, HelpCard, useHelpPopoverState } from './HelpButton';
import {
  NativeButton,
  OptionDropdownRow,
  OptionFpsSliderRow,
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

interface StatusBanner {
  type: 'info' | 'warn' | 'success' | 'error';
  text: string;
}

function ModalFrame({
  closeModal,
  children,
}: {
  closeModal?: () => void;
  children: ReactNode;
}) {
  const hasNativeModalRoot = typeof ModalRoot === 'function' || (ModalRoot && typeof ModalRoot === 'object');
  if (hasNativeModalRoot) {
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
  const [viewContext, setViewContext] = useState<'app' | 'global'>(
    appId ? initialView : 'global',
  );
  const [activeTab, setActiveTab] = useState<OptionSectionId>('salkim');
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
  const [showAdvancedPreserved, setShowAdvancedPreserved] = useState<boolean>(false);

  const [manualPreviewEdit, setManualPreviewEdit] = useState<boolean>(false);
  const [manualPreviewText, setManualPreviewText] = useState<string>('');

  const [banner, setBanner] = useState<StatusBanner | null>(null);
  const { activeHelpKey, setActiveHelpKey, closeHelp } = useHelpPopoverState();

  const gameName = useMemo(() => (appId ? getAppDisplayName(appId) : 'Perfil Global'), [appId]);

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
          if (existingApp.customPrefixArgs || existingApp.customGamescopeArgs) {
            setShowAdvancedPreserved(true);
          }
        } else if (steamCurrentCmd.trim().length > 0) {
          const parsed = parseLaunchCommand(steamCurrentCmd);
          if (parsed.hasManagedFlags) {
            setAppMode('custom');
            setAppOptions(parsed.options);
            setExtraArgs(parsed.extraArgs);
            setCustomPrefixArgs(parsed.customPrefixArgs);
            setCustomGamescopeArgs(parsed.customGamescopeArgs);
            if (parsed.customPrefixArgs || parsed.customGamescopeArgs) {
              setShowAdvancedPreserved(true);
            }
            setBanner({
              type: 'info',
              text: 'Launch Options existentes na Steam foram importadas automaticamente para este jogo, preservando argumentos extras.',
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
                text: `Argumentos manuais existentes preservados (${parsed.extraArgs}). O jogo herdará o Perfil Global ao salvar.`,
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
    if (parsed.customPrefixArgs || parsed.customGamescopeArgs) {
      setShowAdvancedPreserved(true);
    }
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
      text: 'Texto do preview analisado e aplicado nos controles visuais.',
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
            : `Launch Options aplicadas na Steam para ${gameName} e salvas em ${persistRes.path}.`,
        });
      } else {
        const persistRes = await saveProfilesStore(nextStore);
        setStore(nextStore);
        setBanner({
          type: persistRes.warning ? 'warn' : 'success',
          text: persistRes.warning
            ? `Perfil Global atualizado em cache local (${persistRes.warning}).`
            : `Perfil Global salvo com sucesso em ${persistRes.path}.`,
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
              ? 'Perfil Global salvo! Nenhum jogo está registrado ainda no modo Padrão Global.'
              : `Perfil Global salvo e sincronizado na Steam para ${appliedCount} jogo(s) no modo Padrão Global.`,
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
    setBanner(
      ok
        ? { type: 'success', text: 'Comando copiado para a área de transferência.' }
        : { type: 'error', text: 'Não foi possível copiar automaticamente para a área de transferência.' },
    );
  };

  const handleReset = () => {
    const empty = resetOptionsPreservingDefaults();
    setManualPreviewEdit(false);
    if (isGlobalView) {
      setDraftGlobal(empty);
      setBanner({ type: 'info', text: 'Opções do Perfil Global resetadas (clique em Salvar para confirmar).' });
    } else {
      setAppOptions(empty);
      setCustomPrefixArgs('');
      setCustomGamescopeArgs('');
      setBanner({ type: 'info', text: 'Opções deste jogo resetadas (clique em Salvar e Aplicar para confirmar).' });
    }
  };

  const hudConflict = Boolean(activeOptions.protonHudLevel && activeOptions.mangohud);
  const globalBoundCount = getGlobalBoundAppIds(store).length;
  const activeSectionMeta = SECTIONS_META.find((s) => s.id === activeTab) ?? SECTIONS_META[0];

  return (
    <ModalFrame closeModal={closeModal}>
      <div ref={rootRef} className="plm-modal-root">
        <style>{MODAL_STYLES}</style>

        <header className="plm-modal-header">
          <div className="plm-header-title-wrap">
            <span className="plm-header-kicker">Proton & Gamescope Launch Manager</span>
            <h2 className="plm-header-title">
              {isGlobalView
                ? 'Configuração Global (Padrão para Jogos)'
                : `${gameName} (AppID ${appId})`}
            </h2>
          </div>

          <div className="plm-header-actions">
            {appId && (
              <NativeButton
                subtle
                onClick={() => {
                  closeHelp();
                  setManualPreviewEdit(false);
                  setViewContext(isGlobalView ? 'app' : 'global');
                }}
              >
                {isGlobalView ? 'Voltar para o Jogo' : 'Editar Perfil Global'}
              </NativeButton>
            )}
            {!isGlobalView && appId && (
              <NativeButton subtle onClick={handleReimportFromSteam} disabled={loading || saving}>
                Reimportar da Steam
              </NativeButton>
            )}
          </div>
        </header>

        <div className="plm-modal-topbar">
          {!loading && !isGlobalView && appId && (
            <div className="plm-scope-card">
              <div className="plm-scope-row">
                <span className="plm-scope-label">Modo de Operação</span>
                <div className="plm-segmented" role="radiogroup" aria-label="Modo de operação">
                  <button
                    type="button"
                    className="plm-seg-btn"
                    data-active={appMode === 'global' ? 'true' : 'false'}
                    onClick={() => handleModeChange('global')}
                  >
                    Padrão Global
                  </button>
                  <button
                    type="button"
                    className="plm-seg-btn"
                    data-active={appMode === 'custom' ? 'true' : 'false'}
                    onClick={() => handleModeChange('custom')}
                  >
                    Personalizado para este Jogo
                  </button>
                  <button
                    type="button"
                    className="plm-seg-btn"
                    data-variant="danger"
                    data-active={appMode === 'disabled' ? 'true' : 'false'}
                    onClick={() => handleModeChange('disabled')}
                  >
                    Desativado para este Jogo
                  </button>
                </div>
              </div>

              {appMode === 'global' && (
                <div className="plm-banner plm-banner--info">
                  <span>
                    Herdando o <strong>Perfil Global</strong>. Controles bloqueados para não afetar outros jogos.
                  </span>
                  <div className="plm-btn-group">
                    <NativeButton subtle onClick={handleCloneGlobalIntoCustom}>
                      Clonar e Personalizar
                    </NativeButton>
                    <NativeButton subtle onClick={() => setViewContext('global')}>
                      Editar Global
                    </NativeButton>
                  </div>
                </div>
              )}

              {appMode === 'disabled' && (
                <div className="plm-banner plm-banner--warn">
                  <span>
                    Modo Desativado: ao salvar, limpa flags injetadas mantendo apenas os Argumentos Extras do Jogo.
                  </span>
                </div>
              )}
            </div>
          )}

          {!loading && isGlobalView && (
            <div className="plm-scope-card">
              <div className="plm-scope-row">
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div className="plm-scope-label">Sincronização Global</div>
                  <div className="plm-scope-sub">
                    {globalBoundCount} jogo(s) no modo Padrão Global • {getProfilesFilePath()}
                  </div>
                </div>
                <NativeButton
                  primary
                  disabled={saving}
                  onClick={handleApplyGlobalToAllConfigured}
                >
                  Aplicar Perfil Global a todos os jogos configurados
                </NativeButton>
              </div>
            </div>
          )}

          {hudConflict && (
            <div className="plm-banner plm-banner--warn">
              <span>
                Aviso: <strong>PROTON_HUD</strong> e <strong>MangoHud</strong> estão ambos ativos e podem exibir dois overlays na tela.
              </span>
            </div>
          )}

          {banner && (
            <div className={`plm-banner plm-banner--${banner.type}`}>
              <span>{banner.text}</span>
            </div>
          )}

          <div className="plm-tabs" role="tablist">
            {SECTIONS_META.map((sec) => (
              <button
                key={sec.id}
                type="button"
                role="tab"
                aria-selected={activeTab === sec.id}
                className="plm-tab-btn"
                data-active={activeTab === sec.id ? 'true' : 'false'}
                onClick={() => {
                  closeHelp();
                  setActiveTab(sec.id);
                }}
              >
                <span>{sec.shortTitle}</span>
                <span className="plm-tab-count">{sectionCounts[sec.id]}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="plm-modal-scroll">
          {loading ? (
            <div className="plm-banner plm-banner--info">
              Carregando perfis e opções atuais da Steam...
            </div>
          ) : (
            <>
              <p className="plm-section-subtitle">
                <strong>{activeSectionMeta.title}:</strong> {activeSectionMeta.subtitle}
              </p>

              {activeTab === 'salkim' && (
                <>
                  <OptionToggleRow
                    title="1. Upgrade Automático de Upscalers (FSR 4 / DLSS / XeSS)"
                    flagHint="PROTON_UPSCALER_UPGRADE=1"
                    helpKey="protonUpscalerUpgrade"
                    activeHelpKey={activeHelpKey}
                    onToggleHelp={setActiveHelpKey}
                    disabled={controlsReadOnly}
                    checked={activeOptions.protonUpscalerUpgrade}
                    onChange={(checked) => updateActiveOptions({ protonUpscalerUpgrade: checked })}
                  />

                  <OptionToggleRow
                    title="2. Indicador de Diagnóstico do Upscaler na Tela"
                    flagHint="PROTON_UPSCALER_INFO=1"
                    helpKey="protonUpscalerInfo"
                    activeHelpKey={activeHelpKey}
                    onToggleHelp={setActiveHelpKey}
                    disabled={controlsReadOnly}
                    checked={activeOptions.protonUpscalerInfo}
                    onChange={(checked) => updateActiveOptions({ protonUpscalerInfo: checked })}
                  />

                  <OptionToggleRow
                    title="3. Driver Vulkan RADV Empacotado (Mesa Dev / RDNA 4)"
                    flagHint="PROTON_RADV=1"
                    helpKey="protonRadv"
                    activeHelpKey={activeHelpKey}
                    onToggleHelp={setActiveHelpKey}
                    disabled={controlsReadOnly}
                    checked={activeOptions.protonRadv}
                    onChange={(checked) => updateActiveOptions({ protonRadv: checked })}
                  />

                  <OptionDropdownRow
                    title="4. HUD Nativo do Proton Salkim (PROTON_HUD)"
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
                    extraContent={
                      <div className="plm-inline-row" style={{ justifyContent: 'space-between' }}>
                        <label className="plm-checkbox-inline">
                          <input
                            type="checkbox"
                            checked={activeOptions.protonHudHide}
                            disabled={controlsReadOnly || !activeOptions.protonHudLevel}
                            onChange={(e) =>
                              updateActiveOptions({ protonHudHide: e.target.checked })
                            }
                          />
                          <span>Iniciar oculto (,hide — alterne com Ctrl+Shift+O)</span>
                        </label>
                        <HelpButton
                          helpKey="protonHudHide"
                          activeKey={activeHelpKey}
                          onToggle={setActiveHelpKey}
                        />
                      </div>
                    }
                  />
                  <HelpCard
                    helpKey="protonHudHide"
                    activeKey={activeHelpKey}
                    onClose={closeHelp}
                  />

                  <OptionToggleRow
                    title="5. Gráficos de Frametime e Latência no HUD"
                    flagHint=",fps.graph,latency.queue.graph,latency.display.graph"
                    description={
                      activeOptions.protonHudLevel
                        ? undefined
                        : 'Selecione um nível no PROTON_HUD acima para habilitar os gráficos.'
                    }
                    helpKey="protonHudGraphs"
                    activeHelpKey={activeHelpKey}
                    onToggleHelp={setActiveHelpKey}
                    disabled={controlsReadOnly || !activeOptions.protonHudLevel}
                    checked={activeOptions.protonHudGraphs}
                    onChange={(checked) => updateActiveOptions({ protonHudGraphs: checked })}
                  />

                  <OptionDropdownRow
                    title="6. OptiScaler Automático (Injeção de FSR 4 / Frame Gen)"
                    flagHint="PROTON_USE_OPTISCALER=<valor>"
                    helpKey="protonUseOptiscaler"
                    activeHelpKey={activeHelpKey}
                    onToggleHelp={setActiveHelpKey}
                    disabled={controlsReadOnly}
                    value={activeOptions.protonUseOptiscaler}
                    options={OPTISCALER_OPTIONS}
                    onChange={(val) => updateActiveOptions({ protonUseOptiscaler: val })}
                  />

                  <OptionToggleRow
                    title="7. Baixa Latência Estendida DXVK"
                    flagHint="PROTON_DXVK_LOWLATENCY=1"
                    helpKey="protonDxvkLowLatency"
                    activeHelpKey={activeHelpKey}
                    onToggleHelp={setActiveHelpKey}
                    disabled={controlsReadOnly}
                    checked={activeOptions.protonDxvkLowLatency}
                    onChange={(checked) => updateActiveOptions({ protonDxvkLowLatency: checked })}
                  />

                  <OptionTextRow
                    title="8. Forçar Monitor Principal no Wayland"
                    flagHint="WAYLANDDRV_PRIMARY_MONITOR=<saída>"
                    helpKey="waylandPrimaryMonitor"
                    activeHelpKey={activeHelpKey}
                    onToggleHelp={setActiveHelpKey}
                    disabled={controlsReadOnly}
                    value={activeOptions.waylandPrimaryMonitor}
                    placeholder="Ex: DP-1, DP-2, HDMI-A-1"
                    onChange={(val) => updateActiveOptions({ waylandPrimaryMonitor: val })}
                  />

                  <OptionToggleRow
                    title="9. Desativar Wayland Nativo (Voltar para XWayland)"
                    flagHint="PROTON_ENABLE_WAYLAND=0"
                    helpKey="disableWayland"
                    activeHelpKey={activeHelpKey}
                    onToggleHelp={setActiveHelpKey}
                    disabled={controlsReadOnly}
                    checked={activeOptions.disableWayland}
                    onChange={(checked) => updateActiveOptions({ disableWayland: checked })}
                  />

                  <OptionToggleRow
                    title="10. Desativar Áudio PipeWire Nativo"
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
                  <OptionToggleRow
                    title="1. Upgrade FSR 4 (GE-Proton)"
                    flagHint="PROTON_FSR4_UPGRADE=1"
                    helpKey="protonFsr4Upgrade"
                    activeHelpKey={activeHelpKey}
                    onToggleHelp={setActiveHelpKey}
                    disabled={controlsReadOnly}
                    checked={activeOptions.protonFsr4Upgrade}
                    onChange={(checked) => updateActiveOptions({ protonFsr4Upgrade: checked })}
                  />

                  <OptionToggleRow
                    title="2. Upgrade Frame Generation MLFG (GE-Proton)"
                    flagHint="PROTON_MLFG_UPGRADE=1"
                    helpKey="protonMlfgUpgrade"
                    activeHelpKey={activeHelpKey}
                    onToggleHelp={setActiveHelpKey}
                    disabled={controlsReadOnly}
                    checked={activeOptions.protonMlfgUpgrade}
                    onChange={(checked) => updateActiveOptions({ protonMlfgUpgrade: checked })}
                  />

                  <OptionToggleRow
                    title="3. Ativar Wayland Nativo (GE-Proton / Experimental)"
                    flagHint="PROTON_ENABLE_WAYLAND=1"
                    helpKey="enableWayland"
                    activeHelpKey={activeHelpKey}
                    onToggleHelp={setActiveHelpKey}
                    disabled={controlsReadOnly}
                    checked={activeOptions.enableWayland}
                    onChange={(checked) => updateActiveOptions({ enableWayland: checked })}
                  />

                  <OptionToggleRow
                    title="4. Habilitar HDR no Wayland"
                    flagHint="PROTON_ENABLE_HDR=1"
                    helpKey="enableHdr"
                    activeHelpKey={activeHelpKey}
                    onToggleHelp={setActiveHelpKey}
                    disabled={controlsReadOnly}
                    checked={activeOptions.enableHdr}
                    onChange={(checked) => updateActiveOptions({ enableHdr: checked })}
                  />

                  <OptionToggleRow
                    title="5. Sincronização NTSync"
                    flagHint="PROTON_USE_NTSYNC=1"
                    helpKey="useNtsync"
                    activeHelpKey={activeHelpKey}
                    onToggleHelp={setActiveHelpKey}
                    disabled={controlsReadOnly}
                    checked={activeOptions.useNtsync}
                    onChange={(checked) => updateActiveOptions({ useNtsync: checked })}
                  />

                  <OptionToggleRow
                    title="6a. Desativar Esync (Troubleshooting)"
                    flagHint="PROTON_NO_ESYNC=1"
                    helpKey="noEsync"
                    activeHelpKey={activeHelpKey}
                    onToggleHelp={setActiveHelpKey}
                    disabled={controlsReadOnly}
                    checked={activeOptions.noEsync}
                    onChange={(checked) => updateActiveOptions({ noEsync: checked })}
                  />

                  <OptionToggleRow
                    title="6b. Desativar Fsync (Troubleshooting)"
                    flagHint="PROTON_NO_FSYNC=1"
                    helpKey="noFsync"
                    activeHelpKey={activeHelpKey}
                    onToggleHelp={setActiveHelpKey}
                    disabled={controlsReadOnly}
                    checked={activeOptions.noFsync}
                    onChange={(checked) => updateActiveOptions({ noFsync: checked })}
                  />

                  <OptionToggleRow
                    title="7. Gerar Log de Diagnóstico do Proton"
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
                    title="1. GameMode (gamemoderun)"
                    flagHint="gamemoderun"
                    helpKey="gamemode"
                    activeHelpKey={activeHelpKey}
                    onToggleHelp={setActiveHelpKey}
                    disabled={controlsReadOnly}
                    checked={activeOptions.gamemode}
                    onChange={(checked) => updateActiveOptions({ gamemode: checked })}
                  />

                  <OptionToggleRow
                    title="2. MangoHud (mangohud)"
                    flagHint="mangohud"
                    helpKey="mangohud"
                    activeHelpKey={activeHelpKey}
                    onToggleHelp={setActiveHelpKey}
                    disabled={controlsReadOnly}
                    checked={activeOptions.mangohud}
                    onChange={(checked) => updateActiveOptions({ mangohud: checked })}
                  />

                  <OptionFpsSliderRow
                    title="3. Limitar FPS via DXVK (DXVK_FRAME_RATE)"
                    flagHint="DXVK_FRAME_RATE=<número>"
                    helpKey="dxvkFrameRate"
                    activeHelpKey={activeHelpKey}
                    onToggleHelp={setActiveHelpKey}
                    disabled={controlsReadOnly}
                    value={activeOptions.dxvkFrameRate}
                    onChange={(val) => updateActiveOptions({ dxvkFrameRate: val })}
                  />

                  <OptionToggleRow
                    title="4. Cache de Shaders Sem Limite de Tamanho"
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
                    title="1. Ativar Gamescope"
                    flagHint="gamescope ... -- %command%"
                    helpKey="gamescopeEnabled"
                    activeHelpKey={activeHelpKey}
                    onToggleHelp={setActiveHelpKey}
                    disabled={controlsReadOnly}
                    checked={activeOptions.gamescopeEnabled}
                    onChange={(checked) => updateActiveOptions({ gamescopeEnabled: checked })}
                  />

                  <OptionResolutionRow
                    title="2. Resolução Interna do Jogo (-w e -h)"
                    flagHint="-w <largura> -h <altura>"
                    helpKey="gamescopeInternalResolution"
                    activeHelpKey={activeHelpKey}
                    onToggleHelp={setActiveHelpKey}
                    disabled={controlsReadOnly || !activeOptions.gamescopeEnabled}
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
                    title="3. Resolução de Saída / Monitor (-W e -H)"
                    flagHint="-W <largura> -H <altura>"
                    helpKey="gamescopeOutputResolution"
                    activeHelpKey={activeHelpKey}
                    onToggleHelp={setActiveHelpKey}
                    disabled={controlsReadOnly || !activeOptions.gamescopeEnabled}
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
                    title="4. Taxa de Atualização / Limite de Hz (-r)"
                    flagHint="-r <valor>"
                    helpKey="gamescopeRefreshRate"
                    activeHelpKey={activeHelpKey}
                    onToggleHelp={setActiveHelpKey}
                    disabled={controlsReadOnly || !activeOptions.gamescopeEnabled}
                    value={activeOptions.gamescopeRefreshRate}
                    onChange={(val) => updateActiveOptions({ gamescopeRefreshRate: val })}
                  />

                  <OptionDropdownRow
                    title="5. Modo de Exibição (-f / -b)"
                    flagHint="-f | -b"
                    helpKey="gamescopeDisplayMode"
                    activeHelpKey={activeHelpKey}
                    onToggleHelp={setActiveHelpKey}
                    disabled={controlsReadOnly || !activeOptions.gamescopeEnabled}
                    value={activeOptions.gamescopeDisplayMode}
                    options={GAMESCOPE_DISPLAY_OPTIONS}
                    onChange={(val) => updateActiveOptions({ gamescopeDisplayMode: val })}
                  />

                  <OptionToggleRow
                    title="6. Adaptive Sync / FreeSync / VRR (--adaptive-sync)"
                    flagHint="--adaptive-sync"
                    helpKey="gamescopeAdaptiveSync"
                    activeHelpKey={activeHelpKey}
                    onToggleHelp={setActiveHelpKey}
                    disabled={controlsReadOnly || !activeOptions.gamescopeEnabled}
                    checked={activeOptions.gamescopeAdaptiveSync}
                    onChange={(checked) =>
                      updateActiveOptions({ gamescopeAdaptiveSync: checked })
                    }
                  />

                  <OptionToggleRow
                    title="7. Immediate Flips / Baixa Latência (--immediate-flips)"
                    flagHint="--immediate-flips"
                    helpKey="gamescopeImmediateFlips"
                    activeHelpKey={activeHelpKey}
                    onToggleHelp={setActiveHelpKey}
                    disabled={controlsReadOnly || !activeOptions.gamescopeEnabled}
                    checked={activeOptions.gamescopeImmediateFlips}
                    onChange={(checked) =>
                      updateActiveOptions({ gamescopeImmediateFlips: checked })
                    }
                  />

                  <OptionToggleRow
                    title="8. HDR no Gamescope (--hdr-enabled)"
                    flagHint="--hdr-enabled"
                    helpKey="gamescopeHdrEnabled"
                    activeHelpKey={activeHelpKey}
                    onToggleHelp={setActiveHelpKey}
                    disabled={controlsReadOnly || !activeOptions.gamescopeEnabled}
                    checked={activeOptions.gamescopeHdrEnabled}
                    onChange={(checked) =>
                      updateActiveOptions({ gamescopeHdrEnabled: checked })
                    }
                  />

                  <OptionDropdownRow
                    title="9. Upscaling Integrado do Gamescope (-F)"
                    flagHint="-F <linear|nearest|fsr|nis>"
                    helpKey="gamescopeFilter"
                    activeHelpKey={activeHelpKey}
                    onToggleHelp={setActiveHelpKey}
                    disabled={controlsReadOnly || !activeOptions.gamescopeEnabled}
                    value={activeOptions.gamescopeFilter}
                    options={GAMESCOPE_FILTER_OPTIONS}
                    onChange={(val) => updateActiveOptions({ gamescopeFilter: val })}
                  />

                  <OptionToggleRow
                    title="10. Forçar Captura de Mouse (--force-grab-cursor)"
                    flagHint="--force-grab-cursor"
                    helpKey="gamescopeForceGrabCursor"
                    activeHelpKey={activeHelpKey}
                    onToggleHelp={setActiveHelpKey}
                    disabled={controlsReadOnly || !activeOptions.gamescopeEnabled}
                    checked={activeOptions.gamescopeForceGrabCursor}
                    onChange={(checked) =>
                      updateActiveOptions({ gamescopeForceGrabCursor: checked })
                    }
                  />
                </>
              )}

              {!isGlobalView && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '4px' }}>
                  <OptionTextRow
                    title="Argumentos Extras do Jogo (após %command%)"
                    flagHint="%command% <args>"
                    helpKey="extraArgs"
                    activeHelpKey={activeHelpKey}
                    onToggleHelp={setActiveHelpKey}
                    value={extraArgs}
                    placeholder="Ex: -dx11 +fps_max 0 -novid"
                    onChange={setExtraArgs}
                    extraContent={
                      <div className="plm-inline-row" style={{ justifyContent: 'space-between' }}>
                        <button
                          type="button"
                          className="plm-chip-btn"
                          onClick={() => setShowAdvancedPreserved((v) => !v)}
                        >
                          {showAdvancedPreserved
                            ? 'Ocultar prefixos manuais preservados'
                            : `Mostrar prefixos manuais preservados${customPrefixArgs || customGamescopeArgs ? ' (ativos)' : ''}`}
                        </button>
                      </div>
                    }
                  />

                  {showAdvancedPreserved && (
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
                  )}
                </div>
              )}
            </>
          )}
        </div>

        <footer className="plm-modal-footer">
          <div className="plm-preview-head">
            <span className="plm-preview-title">
              Pré-visualização em Tempo Real (Live Command Preview)
            </span>
            <div className="plm-btn-group">
              {manualPreviewEdit && (
                <button
                  type="button"
                  className="plm-chip-btn"
                  onClick={handleApplyManualPreviewToControls}
                >
                  Sincronizar nos Controles
                </button>
              )}
              <button
                type="button"
                className="plm-chip-btn"
                data-active={manualPreviewEdit ? 'true' : 'false'}
                onClick={() => {
                  if (!manualPreviewEdit) {
                    setManualPreviewText(generatedPreview);
                  }
                  setManualPreviewEdit((v) => !v);
                }}
              >
                {manualPreviewEdit ? 'Voltar para Preview Automático' : 'Editar Texto Manualmente'}
              </button>
            </div>
          </div>

          <textarea
            className="plm-preview-textarea"
            readOnly={!manualPreviewEdit}
            value={manualPreviewEdit ? manualPreviewText : generatedPreview}
            placeholder="(Nenhuma opção ativa — Launch Options da Steam ficará vazia)"
            onChange={(e) => setManualPreviewText(e.target.value)}
          />

          <div className="plm-footer-actions">
            <div className="plm-btn-group">
              <NativeButton
                primary
                disabled={loading || saving}
                onClick={handleSave}
              >
                {saving
                  ? 'Aplicando...'
                  : isGlobalView
                    ? 'Salvar Perfil Global'
                    : 'Salvar e Aplicar na Steam'}
              </NativeButton>

              <NativeButton disabled={loading} onClick={handleCopyCommand}>
                Copiar Comando
              </NativeButton>

              <NativeButton
                subtle
                disabled={loading || saving || controlsReadOnly}
                onClick={handleReset}
              >
                Resetar Opções
              </NativeButton>
            </div>

            {closeModal && (
              <NativeButton subtle onClick={closeModal}>
                Fechar
              </NativeButton>
            )}
          </div>
        </footer>
      </div>
    </ModalFrame>
  );
}
