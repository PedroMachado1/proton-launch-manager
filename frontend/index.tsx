import { definePlugin } from '@steambrew/client';
import { LaunchManagerModal } from './components/LaunchManagerModal';
import { PluginSettingsPanel } from './components/PluginSettingsPanel';
import { getUiStrings } from './domain/i18n';
import { startAnrLifecycleWatcher } from './services/anrManager';
import { getCurrentLanguage, loadProfilesStore } from './services/profileStorage';
import { startProtonManagerWatcher } from './services/protonManager';
import { startActionBarInjector, type ActionBarInjectorHandle } from './steam/actionBarInjector';
import { openLaunchModal } from './steam/modalHost';

function PluginIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="18"
      height="18"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M4 7h10M18 7h2M4 12h4M12 12h8M4 17h12M20 17h0" />
      <circle cx="16" cy="7" r="2" />
      <circle cx="10" cy="12" r="2" />
      <circle cx="18" cy="17" r="2" />
    </svg>
  );
}

export default definePlugin(() => {
  const openForApp = (appId: number, sourceWindow: Window) => {
    openLaunchModal(
      <LaunchManagerModal appId={appId} initialView="app" parentWindow={sourceWindow} />,
      {
        title: 'Proton & Gamescope Launch Manager',
        width: 980,
        height: 700,
        parentWindow: sourceWindow,
      },
    );
  };

  const openGlobalEditor = () => {
    const title = getUiStrings(getCurrentLanguage()).plugin.globalWindowTitle;
    openLaunchModal(<LaunchManagerModal initialView="global" />, {
      title,
      width: 980,
      height: 700,
    });
  };

  const openProtonManager = () => {
    const title = getUiStrings(getCurrentLanguage()).plugin.protonManagerWindowTitle;
    openLaunchModal(<LaunchManagerModal initialView="global" initialCategory="protons" />, {
      title,
      width: 980,
      height: 700,
    });
  };

  let injector: ActionBarInjectorHandle = {
    refreshAll: () => {},
    stop: () => {},
  };

  let anrWatcher: { stop: () => void } = { stop: () => {} };
  let protonWatcher: { stop: () => void } = { stop: () => {} };

  try {
    injector = startActionBarInjector(openForApp);
  } catch (err) {
    console.warn('[ProtonLaunchManager] Failed to start action bar injector:', err);
  }

  try {
    anrWatcher = startAnrLifecycleWatcher();
  } catch (err) {
    console.warn('[ProtonLaunchManager] Failed to start ANR lifecycle watcher:', err);
  }

  try {
    protonWatcher = startProtonManagerWatcher();
  } catch (err) {
    console.warn('[ProtonLaunchManager] Failed to start Proton Manager watcher:', err);
  }

  loadProfilesStore()
    .then(() => {
      injector.refreshAll();
    })
    .catch((err) => {
      console.warn('[ProtonLaunchManager] Failed to load profiles on startup:', err);
    });

  return {
    title: 'Proton & Gamescope Launch Manager',
    icon: <PluginIcon />,
    content: (
      <PluginSettingsPanel
        onOpenGlobalEditor={openGlobalEditor}
        onOpenProtonManager={openProtonManager}
      />
    ),
    onDismount() {
      injector.stop();
      anrWatcher.stop();
      protonWatcher.stop();
    },
  };
});
