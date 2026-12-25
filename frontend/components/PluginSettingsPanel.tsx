import {
  DialogButton,
  DialogButtonPrimary,
  DialogControlsSection,
  Dropdown,
  Field,
  Focusable,
  Spinner,
} from '@steambrew/client';
import { useEffect, useState } from 'react';
import { buildLaunchCommand } from '../domain/commandBuilder';
import { getUiStrings } from '../domain/i18n';
import { countActiveDescriptors } from '../domain/optionList';
import { getGlobalBoundAppIds, normalizeLanguage } from '../domain/profiles';
import { createDefaultProfilesStore, type ProfilesStore, type UiLanguage } from '../domain/types';
import {
  countManagedProtons,
  hasAnyProtonUpdate,
  type ProtonManagerState,
} from '../domain/protonManager';
import {
  acquireProtonManagerActivePoll,
  getCachedProtonManagerError,
  getCachedProtonManagerState,
  subscribeProtonManagerState,
} from '../services/protonManager';
import { syncGlobalBoundApps } from '../services/globalSync';
import { purgeAllPluginData, type PluginPurgeResult } from '../services/pluginCleanup';
import {
  getCachedStore,
  getCurrentLanguage,
  getProfilesFilePath,
  isUsingLocalFallback,
  loadProfilesStore,
  refreshProfilesFilePath,
  setUiLanguage,
  subscribeProfilesStore,
} from '../services/profileStorage';
import { SIDEBAR_STYLES } from './styles';

export interface PluginSettingsPanelProps {
  onOpenGlobalEditor: () => void;
  onOpenProtonManager: () => void;
}

const LANGUAGE_OPTIONS = [
  { data: 'en' as UiLanguage, label: 'English (EN)' },
  { data: 'pt-BR' as UiLanguage, label: 'Português (PT-BR)' },
];

export function PluginSettingsPanel({
  onOpenGlobalEditor,
  onOpenProtonManager,
}: PluginSettingsPanelProps) {
  const [store, setStore] = useState<ProfilesStore>(() => getCachedStore() ?? createDefaultProfilesStore());
  const [language, setLanguage] = useState<UiLanguage>(() => getCurrentLanguage());
  const [storagePath, setStoragePath] = useState<string>(() => getProfilesFilePath());
  const [syncMessage, setSyncMessage] = useState<string>('');
  const [syncError, setSyncError] = useState<boolean>(false);
  const [syncing, setSyncing] = useState<boolean>(false);
  const [purgeConfirm, setPurgeConfirm] = useState<boolean>(false);
  const [purging, setPurging] = useState<boolean>(false);
  const [purgeResult, setPurgeResult] = useState<PluginPurgeResult | null>(null);
  const [protonState, setProtonState] = useState<ProtonManagerState | null>(() =>
    getCachedProtonManagerState(),
  );
  const [protonError, setProtonError] = useState<string | null>(() =>
    getCachedProtonManagerError(),
  );

  useEffect(() => {
    loadProfilesStore().then((loaded) => {
      setStore(loaded);
      setLanguage(normalizeLanguage(loaded.language));
    });
    refreshProfilesFilePath().then(setStoragePath);
    const unsubProfiles = subscribeProfilesStore((next) => {
      setStore(next);
      setLanguage(normalizeLanguage(next.language));
      setStoragePath(getProfilesFilePath());
    });
    const releasePoll = acquireProtonManagerActivePoll();
    const unsubProton = subscribeProtonManagerState((next, err) => {
      setProtonState(next);
      setProtonError(err);
    });
    return () => {
      unsubProfiles();
      unsubProton();
      releasePoll();
    };
  }, []);

  const ui = getUiStrings(language);
  const strings = ui.settingsPanel;
  const cleanup = ui.cleanup;
  const totalGlobalActive = countActiveDescriptors(store.global, '', '', true);
  const globalApps = getGlobalBoundAppIds(store);
  const customAppsCount = Object.values(store.apps).filter((a) => a.mode === 'custom').length;
  const disabledAppsCount = Object.values(store.apps).filter((a) => a.mode === 'disabled').length;
  const globalPreview = buildLaunchCommand(store.global);
  const fallbackActive = isUsingLocalFallback();
  const protonCounts = countManagedProtons(protonState);
  const protonUpdateAvail = hasAnyProtonUpdate(protonState);
  const protonPill = protonState?.job
    ? {
        text:
          protonState.job.kind === 'remove'
            ? strings.protonManagerRemovingBadge
            : strings.protonManagerBusyBadge,
        cls: 'plm-side-pill--info',
      }
    : protonState?.restartRequired
      ? { text: strings.protonManagerRestartBadge, cls: 'plm-side-pill--warn' }
      : protonUpdateAvail
        ? { text: strings.protonManagerUpdateBadge, cls: 'plm-side-pill--ok' }
        : null;

  const handleLanguageChange = (nextLang: UiLanguage) => {
    setLanguage(nextLang);
    void setUiLanguage(nextLang);
  };

  const handleSyncAll = async () => {
    setSyncing(true);
    setSyncMessage('');
    setSyncError(false);
    try {
      const latest = await loadProfilesStore(true);
      const res = await syncGlobalBoundApps(latest);
      if (res.failedIds.length > 0) {
        setSyncError(true);
        setSyncMessage(ui.modal.banners.syncPartialFail(res.appliedCount, res.failedIds));
      } else if (res.anrFailedCount > 0) {
        setSyncError(true);
        setSyncMessage(
          `${strings.syncDone(res.appliedCount)} ${ui.modal.anr.syncWarning(res.anrFailedCount)}`,
        );
      } else {
        setSyncMessage(res.total === 0 ? strings.syncNone : strings.syncDone(res.appliedCount));
      }
    } catch (err) {
      setSyncError(true);
      setSyncMessage(strings.syncError(err instanceof Error ? err.message : String(err)));
    } finally {
      setSyncing(false);
    }
  };

  const handlePurgeAll = async () => {
    setPurging(true);
    setPurgeResult(null);
    setSyncMessage('');
    try {
      const res = await purgeAllPluginData();
      setPurgeResult(res);
      setPurgeConfirm(false);
    } finally {
      setPurging(false);
    }
  };

  return (
    <DialogControlsSection className="plm-side">
      <style>{SIDEBAR_STYLES}</style>

      <Field
        label={
          <span className="plm-side-head">
            <span>{strings.globalProfileTitle}</span>
            <span className="plm-side-pill">{strings.activeOptionsCount(totalGlobalActive)}</span>
          </span>
        }
        description={
          <span className={`plm-side-code ${globalPreview ? '' : 'plm-side-code--muted'}`.trim()}>
            {globalPreview || strings.noGlobalOptions}
          </span>
        }
        childrenLayout="below"
        childrenContainerWidth="max"
        bottomSeparator="standard"
      >
        <DialogButtonPrimary onClick={onOpenGlobalEditor}>
          {strings.openGlobalEditor}
        </DialogButtonPrimary>
      </Field>

      <Field
        label={
          <span className="plm-side-head">
            <span>{strings.protonManagerTitle}</span>
            {protonPill && (
              <span className={`plm-side-pill ${protonPill.cls}`}>{protonPill.text}</span>
            )}
          </span>
        }
        description={
          protonState?.ok
            ? strings.protonManagerSummary(protonCounts.salkim, protonCounts.ge)
            : protonError
              ? <span className="plm-side-msg--error">{protonError}</span>
              : strings.protonManagerUnavailable
        }
        childrenLayout="below"
        childrenContainerWidth="max"
        bottomSeparator="standard"
      >
        <DialogButton onClick={onOpenProtonManager}>
          {strings.protonManagerBtn}
        </DialogButton>
      </Field>

      <Field
        label={strings.managedGamesTitle}
        description={`${strings.statGlobal}: ${globalApps.length} · ${strings.statCustom}: ${customAppsCount} · ${strings.statDisabled}: ${disabledAppsCount}`}
        childrenLayout="below"
        childrenContainerWidth="max"
        bottomSeparator="standard"
      >
        <Focusable className="plm-side-actions" flow-children="column">
          <DialogButton disabled={syncing || purging} onClick={handleSyncAll}>
            {syncing ? (
              <span className="plm-side-btn-content">
                <Spinner className="plm-spinner" />
                {strings.syncing}
              </span>
            ) : (
              strings.syncGlobalGames
            )}
          </DialogButton>
          {syncMessage && (
            <p className={`plm-side-msg ${syncError ? 'plm-side-msg--error' : ''}`.trim()}>
              {syncMessage}
            </p>
          )}
        </Focusable>
      </Field>

      <Field
        label={strings.languageLabel}
        childrenLayout="inline"
        childrenContainerWidth="fixed"
        bottomSeparator="standard"
      >
        <Dropdown
          rgOptions={LANGUAGE_OPTIONS}
          selectedOption={language}
          onChange={(opt) => handleLanguageChange(opt.data as UiLanguage)}
        />
      </Field>

      <Field
        label={
          <span className="plm-side-head">
            <span>{strings.profilesFileTitle}</span>
            <span className={`plm-side-pill ${fallbackActive ? 'plm-side-pill--warn' : 'plm-side-pill--ok'}`}>
              {fallbackActive ? strings.localCacheBadge : strings.luaOkBadge}
            </span>
          </span>
        }
        description={<span className="plm-side-code plm-side-code--muted">{storagePath}</span>}
        bottomSeparator="standard"
      />

      <Field
        label={cleanup.tabTitle}
        description={cleanup.subtitle}
        childrenLayout="below"
        childrenContainerWidth="max"
        bottomSeparator="none"
      >
        <Focusable className="plm-side-actions" flow-children="column">
          {!purgeConfirm ? (
            <button
              type="button"
              className="plm-side-danger-btn"
              disabled={purging || syncing}
              onClick={() => {
                setPurgeResult(null);
                setPurgeConfirm(true);
              }}
            >
              {cleanup.startBtn}
            </button>
          ) : (
            <div className="plm-side-confirm">
              <p className="plm-side-confirm-text">{cleanup.confirmTitle}</p>
              <div className="plm-side-confirm-row">
                <button
                  type="button"
                  className="plm-side-danger-btn plm-side-danger-btn--solid"
                  disabled={purging}
                  onClick={handlePurgeAll}
                >
                  {purging ? cleanup.runningBtn : cleanup.confirmBtn}
                </button>
                <button
                  type="button"
                  className="plm-side-cancel-btn"
                  disabled={purging}
                  onClick={() => setPurgeConfirm(false)}
                >
                  {cleanup.cancelBtn}
                </button>
              </div>
            </div>
          )}

          {purgeResult && (
            <>
              <p className={`plm-side-msg ${purgeResult.ok ? '' : 'plm-side-msg--error'}`.trim()}>
                {cleanup.doneSummary(
                  purgeResult.clearedSteamGames,
                  purgeResult.clearedFaugusGames,
                  purgeResult.removedAnrApps,
                )}
              </p>
              {!purgeResult.ok && (
                <p className="plm-side-msg plm-side-msg--error">
                  {cleanup.partialError(
                    [
                      purgeResult.backendError,
                      purgeResult.failedGames.length > 0
                        ? `AppIDs: ${purgeResult.failedGames.join(', ')}`
                        : '',
                    ]
                      .filter(Boolean)
                      .join(' · '),
                  )}
                </p>
              )}
              <p className="plm-side-msg plm-side-msg--muted">{cleanup.uninstallNextStep}</p>
            </>
          )}
        </Focusable>
      </Field>
    </DialogControlsSection>
  );
}
