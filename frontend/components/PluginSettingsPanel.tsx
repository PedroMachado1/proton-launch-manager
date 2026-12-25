import {
  DialogButton,
  DialogButtonPrimary,
  DialogControlsSection,
  Focusable,
  Spinner,
} from '@steambrew/client';
import { useEffect, useState } from 'react';
import { buildLaunchCommand } from '../domain/commandBuilder';
import { getUiStrings } from '../domain/i18n';
import { countActiveDescriptors } from '../domain/optionList';
import { getGlobalBoundAppIds, normalizeLanguage } from '../domain/profiles';
import { createDefaultProfilesStore, type ProfilesStore, type UiLanguage } from '../domain/types';
import { syncGlobalBoundApps } from '../services/globalSync';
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
import { GlobeIcon, RefreshIcon, SlidersIcon } from './Icons';
import { SIDEBAR_STYLES } from './styles';

export interface PluginSettingsPanelProps {
  onOpenGlobalEditor: () => void;
}

export function PluginSettingsPanel({ onOpenGlobalEditor }: PluginSettingsPanelProps) {
  const [store, setStore] = useState<ProfilesStore>(() => getCachedStore() ?? createDefaultProfilesStore());
  const [language, setLanguage] = useState<UiLanguage>(() => getCurrentLanguage());
  const [storagePath, setStoragePath] = useState<string>(() => getProfilesFilePath());
  const [syncMessage, setSyncMessage] = useState<string>('');
  const [syncError, setSyncError] = useState<boolean>(false);
  const [syncing, setSyncing] = useState<boolean>(false);

  useEffect(() => {
    loadProfilesStore().then((loaded) => {
      setStore(loaded);
      setLanguage(normalizeLanguage(loaded.language));
    });
    refreshProfilesFilePath().then(setStoragePath);
    return subscribeProfilesStore((next) => {
      setStore(next);
      setLanguage(normalizeLanguage(next.language));
      setStoragePath(getProfilesFilePath());
    });
  }, []);

  const strings = getUiStrings(language).settingsPanel;
  const totalGlobalActive = countActiveDescriptors(store.global, '', '', true);
  const globalApps = getGlobalBoundAppIds(store);
  const customAppsCount = Object.values(store.apps).filter((a) => a.mode === 'custom').length;
  const disabledAppsCount = Object.values(store.apps).filter((a) => a.mode === 'disabled').length;
  const globalPreview = buildLaunchCommand(store.global);
  const fallbackActive = isUsingLocalFallback();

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
        setSyncMessage(
          getUiStrings(language).modal.banners.syncPartialFail(res.appliedCount, res.failedIds),
        );
      } else if (res.anrFailedCount > 0) {
        setSyncError(true);
        setSyncMessage(
          `${strings.syncDone(res.appliedCount)} ${getUiStrings(language).modal.anr.syncWarning(res.anrFailedCount)}`,
        );
      } else {
        setSyncMessage(
          res.total === 0 ? strings.syncNone : strings.syncDone(res.appliedCount),
        );
      }
    } catch (err) {
      setSyncError(true);
      setSyncMessage(strings.syncError(err instanceof Error ? err.message : String(err)));
    } finally {
      setSyncing(false);
    }
  };

  return (
    <DialogControlsSection className="plm-side">
      <style>{SIDEBAR_STYLES}</style>

      <Focusable className="plm-side-card" flow-children="column">
        <div className="plm-side-head">
          <span className="plm-side-title-group">
            <SlidersIcon className="plm-side-title-icon" />
            <span>{strings.globalProfileTitle}</span>
          </span>
          <span className="plm-side-pill">{strings.activeOptionsCount(totalGlobalActive)}</span>
        </div>

        <span className={`plm-side-code ${globalPreview ? '' : 'plm-side-code--muted'}`.trim()}>
          {globalPreview || strings.noGlobalOptions}
        </span>

        <DialogButtonPrimary
          className="plm-side-btn plm-side-btn--primary"
          onClick={onOpenGlobalEditor}
        >
          {strings.openGlobalEditor}
        </DialogButtonPrimary>
      </Focusable>

      <Focusable className="plm-side-card" flow-children="column">
        <div className="plm-side-head">
          <span className="plm-side-title-group">
            <span>{strings.managedGamesTitle}</span>
          </span>
        </div>

        <div className="plm-side-stats">
          <div className="plm-side-stat">
            <span className="plm-side-stat-val">{globalApps.length}</span>
            <span className="plm-side-stat-lbl">{strings.statGlobal}</span>
          </div>
          <div className="plm-side-stat">
            <span className="plm-side-stat-val">{customAppsCount}</span>
            <span className="plm-side-stat-lbl">{strings.statCustom}</span>
          </div>
          <div className="plm-side-stat">
            <span className="plm-side-stat-val">{disabledAppsCount}</span>
            <span className="plm-side-stat-lbl">{strings.statDisabled}</span>
          </div>
        </div>

        <div className="plm-side-actions">
          <DialogButton className="plm-side-btn" disabled={syncing} onClick={handleSyncAll}>
            <span className="plm-side-btn-content">
              {syncing ? (
                <Spinner className="plm-spinner" />
              ) : (
                <RefreshIcon className="plm-side-btn-icon" />
              )}
              <span>{syncing ? strings.syncing : strings.syncGlobalGames}</span>
            </span>
          </DialogButton>
          {syncMessage && (
            <p className={`plm-side-msg ${syncError ? 'plm-side-msg--error' : ''}`.trim()}>
              {syncMessage}
            </p>
          )}
        </div>
      </Focusable>

      <Focusable className="plm-side-card" flow-children="column">
        <div className="plm-side-lang-row">
          <span className="plm-side-title-group">
            <GlobeIcon className="plm-side-title-icon" />
            <span>{strings.languageLabel}</span>
          </span>
          <div className="plm-side-seg" role="group" aria-label={strings.languageLabel}>
            <button
              type="button"
              className="plm-side-seg-btn"
              data-active={language === 'en' ? 'true' : 'false'}
              onClick={() => handleLanguageChange('en')}
            >
              EN
            </button>
            <button
              type="button"
              className="plm-side-seg-btn"
              data-active={language === 'pt-BR' ? 'true' : 'false'}
              onClick={() => handleLanguageChange('pt-BR')}
            >
              PT
            </button>
          </div>
        </div>

        <div className="plm-side-divider" />

        <div className="plm-side-head">
          <span className="plm-side-title-group">
            <span>{strings.profilesFileTitle}</span>
          </span>
          <span className={`plm-side-pill ${fallbackActive ? 'plm-side-pill--warn' : 'plm-side-pill--ok'}`}>
            {fallbackActive ? strings.localCacheBadge : strings.luaOkBadge}
          </span>
        </div>
        <span className="plm-side-code plm-side-code--muted">{storagePath}</span>
      </Focusable>
    </DialogControlsSection>
  );
}
