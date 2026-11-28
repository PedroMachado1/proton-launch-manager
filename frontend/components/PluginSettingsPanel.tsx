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
import {
  buildLaunchCommand,
  countActiveOptionsBySection,
  sumSectionCounts,
} from '../domain/commandBuilder';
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

const LANGUAGE_OPTIONS = [
  { data: 'en' as UiLanguage, label: 'English (EN)' },
  { data: 'pt-BR' as UiLanguage, label: 'Português (PT-BR)' },
];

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
  const totalGlobalActive = sumSectionCounts(counts);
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
        label={strings.managedGamesTitle}
        description={`${strings.statGlobal}: ${globalApps.length} · ${strings.statCustom}: ${customAppsCount} · ${strings.statDisabled}: ${disabledAppsCount}`}
        childrenLayout="below"
        childrenContainerWidth="max"
        bottomSeparator="standard"
      >
        <Focusable className="plm-side-actions" flow-children="column">
          <DialogButton disabled={syncing} onClick={handleSyncAll}>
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
        bottomSeparator="none"
      />
    </DialogControlsSection>
  );
}
