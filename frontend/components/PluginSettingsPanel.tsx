import { useEffect, useState } from 'react';
import { buildLaunchCommand, countActiveOptionsBySection } from '../domain/commandBuilder';
import { getUiStrings } from '../domain/i18n';
import { getGlobalBoundAppIds, normalizeLanguage, resolveEffectiveCommandForApp } from '../domain/profiles';
import { createDefaultProfilesStore, type ProfilesStore, type UiLanguage } from '../domain/types';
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
import { setSteamLaunchOptions } from '../services/steamApps';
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
  const counts = countActiveOptionsBySection(store.global);
  const totalGlobalActive = counts.salkim + counts.proton + counts.performance + counts.gamescope;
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
      const ids = getGlobalBoundAppIds(latest);
      let okCount = 0;
      for (const idStr of ids) {
        const num = Number(idStr);
        if (!Number.isSafeInteger(num) || num <= 0) continue;
        await setSteamLaunchOptions(num, resolveEffectiveCommandForApp(latest, idStr));
        okCount++;
      }
      setSyncMessage(
        ids.length === 0 ? strings.syncNone : strings.syncDone(okCount),
      );
    } catch (err) {
      setSyncError(true);
      setSyncMessage(strings.syncError(err instanceof Error ? err.message : String(err)));
    } finally {
      setSyncing(false);
    }
  };

  return (
    <div className="plm-side">
      <style>{SIDEBAR_STYLES}</style>

      <div className="plm-side-card">
        <div className="plm-side-head">
          <h4 className="plm-side-title">{strings.globalProfileTitle}</h4>
          <span className="plm-side-pill">{strings.activeOptionsCount(totalGlobalActive)}</span>
        </div>

        <div className={`plm-side-code ${globalPreview ? '' : 'plm-side-code--muted'}`}>
          {globalPreview || strings.noGlobalOptions}
        </div>

        <button
          type="button"
          className="plm-side-btn plm-side-btn--primary"
          onClick={onOpenGlobalEditor}
        >
          {strings.openGlobalEditor}
        </button>
      </div>

      <div className="plm-side-card">
        <div className="plm-side-head">
          <h4 className="plm-side-title">{strings.managedGamesTitle}</h4>
        </div>

        <div className="plm-side-stats">
          <div className="plm-side-stat">
            <strong>{globalApps.length}</strong>
            <span>{strings.statGlobal}</span>
          </div>
          <div className="plm-side-stat">
            <strong>{customAppsCount}</strong>
            <span>{strings.statCustom}</span>
          </div>
          <div className="plm-side-stat">
            <strong>{disabledAppsCount}</strong>
            <span>{strings.statDisabled}</span>
          </div>
        </div>

        <button
          type="button"
          className="plm-side-btn"
          disabled={syncing}
          onClick={handleSyncAll}
        >
          {syncing ? strings.syncing : strings.syncGlobalGames}
        </button>

        {syncMessage && (
          <p className={`plm-side-msg ${syncError ? 'plm-side-msg--error' : ''}`}>
            {syncMessage}
          </p>
        )}
      </div>

      <div className="plm-side-card">
        <div className="plm-side-head">
          <h4 className="plm-side-title">{strings.profilesFileTitle}</h4>
          <span className={`plm-side-pill ${fallbackActive ? 'plm-side-pill--warn' : 'plm-side-pill--ok'}`}>
            {fallbackActive ? strings.localCacheBadge : strings.luaOkBadge}
          </span>
        </div>

        <div className="plm-side-code plm-side-code--muted">{storagePath}</div>

        <div className="plm-side-lang">
          <span className="plm-side-title" style={{ fontSize: '12px' }}>
            {strings.languageLabel}
          </span>
          <div className="plm-side-lang-group" role="group" aria-label={strings.languageLabel}>
            <button
              type="button"
              className="plm-side-lang-btn"
              data-active={language === 'en' ? 'true' : 'false'}
              onClick={() => handleLanguageChange('en')}
            >
              EN
            </button>
            <button
              type="button"
              className="plm-side-lang-btn"
              data-active={language === 'pt-BR' ? 'true' : 'false'}
              onClick={() => handleLanguageChange('pt-BR')}
            >
              PT
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
