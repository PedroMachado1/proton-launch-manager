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
