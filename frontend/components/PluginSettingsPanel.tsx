import { useEffect, useState } from 'react';
import { buildLaunchCommand, countActiveOptionsBySection } from '../domain/commandBuilder';
import { getGlobalBoundAppIds, resolveEffectiveCommandForApp } from '../domain/profiles';
import { createDefaultProfilesStore, type ProfilesStore } from '../domain/types';
import {
  getCachedStore,
  getProfilesFilePath,
  isUsingLocalFallback,
  loadProfilesStore,
  refreshProfilesFilePath,
  subscribeProfilesStore,
} from '../services/profileStorage';
import { setSteamLaunchOptions } from '../services/steamApps';
import { SIDEBAR_STYLES } from './styles';

export interface PluginSettingsPanelProps {
  onOpenGlobalEditor: () => void;
}

export function PluginSettingsPanel({ onOpenGlobalEditor }: PluginSettingsPanelProps) {
  const [store, setStore] = useState<ProfilesStore>(() => getCachedStore() ?? createDefaultProfilesStore());
  const [storagePath, setStoragePath] = useState<string>(() => getProfilesFilePath());
  const [syncMessage, setSyncMessage] = useState<string>('');
  const [syncError, setSyncError] = useState<boolean>(false);
  const [syncing, setSyncing] = useState<boolean>(false);

  useEffect(() => {
    loadProfilesStore().then(setStore);
    refreshProfilesFilePath().then(setStoragePath);
    return subscribeProfilesStore((next) => {
      setStore(next);
      setStoragePath(getProfilesFilePath());
    });
  }, []);

  const counts = countActiveOptionsBySection(store.global);
  const totalGlobalActive = counts.salkim + counts.proton + counts.performance + counts.gamescope;
  const globalApps = getGlobalBoundAppIds(store);
  const customAppsCount = Object.values(store.apps).filter((a) => a.mode === 'custom').length;
  const disabledAppsCount = Object.values(store.apps).filter((a) => a.mode === 'disabled').length;
  const globalPreview = buildLaunchCommand(store.global);
  const fallbackActive = isUsingLocalFallback();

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
        ids.length === 0
          ? 'Nenhum jogo está marcado no modo Padrão Global ainda.'
          : `Perfil Global reaplicado em ${okCount} jogo(s) na Steam.`,
      );
    } catch (err) {
      setSyncError(true);
      setSyncMessage(`Erro ao sincronizar: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setSyncing(false);
    }
  };

  return (
    <div className="plm-side">
      <style>{SIDEBAR_STYLES}</style>

      <div className="plm-side-card">
        <div className="plm-side-head">
          <h4 className="plm-side-title">Perfil Global</h4>
          <span className="plm-side-pill">
            {totalGlobalActive === 1 ? '1 ativa' : `${totalGlobalActive} ativas`}
          </span>
        </div>

        <div className={`plm-side-code ${globalPreview ? '' : 'plm-side-code--muted'}`}>
          {globalPreview || '(nenhuma opção global ativa)'}
        </div>

        <button
          type="button"
          className="plm-side-btn plm-side-btn--primary"
          onClick={onOpenGlobalEditor}
        >
          Abrir Editor de Perfil Global
        </button>
      </div>

      <div className="plm-side-card">
        <div className="plm-side-head">
          <h4 className="plm-side-title">Jogos Gerenciados</h4>
        </div>

        <div className="plm-side-stats">
          <div className="plm-side-stat">
            <strong>{globalApps.length}</strong>
            <span>Global</span>
          </div>
          <div className="plm-side-stat">
            <strong>{customAppsCount}</strong>
            <span>Custom</span>
          </div>
          <div className="plm-side-stat">
            <strong>{disabledAppsCount}</strong>
            <span>Desativ.</span>
          </div>
        </div>

        <button
          type="button"
          className="plm-side-btn"
          disabled={syncing}
          onClick={handleSyncAll}
        >
          {syncing ? 'Sincronizando...' : 'Sincronizar Jogos Globais'}
        </button>

        {syncMessage && (
          <p className={`plm-side-msg ${syncError ? 'plm-side-msg--error' : ''}`}>
            {syncMessage}
          </p>
        )}
      </div>

      <div className="plm-side-card">
        <div className="plm-side-head">
          <h4 className="plm-side-title">Arquivo de Perfis</h4>
          <span className={`plm-side-pill ${fallbackActive ? 'plm-side-pill--warn' : 'plm-side-pill--ok'}`}>
            {fallbackActive ? 'Cache Local' : 'Lua OK'}
          </span>
        </div>

        <div className="plm-side-code plm-side-code--muted">{storagePath}</div>
      </div>
    </div>
  );
}
