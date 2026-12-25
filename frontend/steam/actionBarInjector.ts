import { findClass, findClassModule, Router } from '@steambrew/client';
import { getUiStrings } from '../domain/i18n';
import { isAppIndicatorActive, normalizeLanguage } from '../domain/profiles';
import { getCachedStore, getCurrentLanguage, subscribeProfilesStore } from '../services/profileStorage';
import {
  extractAppIdFromAssetUrl,
  extractAppIdFromFiber,
  extractAppIdFromPath,
} from './appRoute';

const BUTTON_ATTR = 'data-plm-launch-button';
const STYLE_ID = 'plm-action-bar-styles';
const DESKTOP_POPUP_NAME = 'SP Desktop_uid0';

interface ButtonsClassModule {
  AppButtonsContainer: string;
}

interface MenuClassModule {
  MenuButtonContainer: string;
  MenuButton: string;
}

interface StatsClassModule {
  GameStat: string;
  GameStatsSection: string;
}

interface ResolvedPlayBarClasses {
  buttonsMod: ButtonsClassModule | null;
  menuMod: MenuClassModule | null;
  statsMod: StatsClassModule | null;
}

interface ContainerTarget {
  container: HTMLElement;
  order: string;
  level: 1 | 2 | 3;
}

const ACTION_BAR_CSS = `
.plm-launch-wrap {
  display: inline-flex;
  align-items: center;
  flex-shrink: 0;
  margin-right: 4px;
}

.plm-launch-btn {
  width: auto !important;
  min-width: 0 !important;
  height: 32px;
  padding: 0 11px !important;
  gap: 6px;
  display: inline-flex !important;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  position: relative;
  white-space: nowrap;
  user-select: none;
  border-radius: 6px;
  border: 1px solid rgba(255, 255, 255, 0.08);
  color: #e2e8f0;
  font-size: 13px;
  font-weight: 600;
  line-height: 1;
  transition: background-color 140ms ease, color 140ms ease, border-color 140ms ease, box-shadow 140ms ease;
}

.plm-launch-btn--standalone {
  background: rgba(28, 37, 49, 0.88);
  border: 1px solid rgba(255, 255, 255, 0.1);
}

.plm-launch-btn--standalone:hover {
  background: rgba(38, 50, 66, 0.96);
  border-color: rgba(102, 192, 244, 0.42);
  color: #ffffff;
}

.plm-launch-btn[data-active="true"] {
  border-color: rgba(26, 159, 255, 0.42);
  background: linear-gradient(135deg, rgba(26, 159, 255, 0.22), rgba(24, 34, 48, 0.92));
  color: #ffffff;
}

.plm-launch-btn[data-active="true"]:hover {
  border-color: rgba(102, 192, 244, 0.62);
  box-shadow: 0 0 12px rgba(26, 159, 255, 0.2);
}

.plm-launch-btn__inner {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 100%;
}

.plm-launch-btn__icon {
  width: 15px;
  height: 15px;
  flex-shrink: 0;
  opacity: 0.94;
}

.plm-launch-btn__label {
  letter-spacing: 0.01em;
}

.plm-launch-btn__badge {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #59bf40;
  box-shadow: 0 0 7px rgba(89, 191, 64, 0.85);
  display: none;
  flex-shrink: 0;
}

.plm-launch-btn[data-active="true"] .plm-launch-btn__badge {
  display: inline-block;
}
`;

export interface ActionBarInjectorHandle {
  stop: () => void;
  refreshAll: () => void;
}

let cachedButtonsMod: ButtonsClassModule | null = null;
let cachedMenuMod: MenuClassModule | null = null;
let cachedStatsMod: StatsClassModule | null = null;
const warnedMessages = new Set<string>();
let loggedTargetLevel: string | null = null;

function warnOnce(key: string, err: unknown): void {
  if (warnedMessages.has(key)) return;
  warnedMessages.add(key);
  console.warn(`[ProtonLaunchManager] ${key}:`, err);
}

function getPlayBarClasses(): ResolvedPlayBarClasses {
  try {
    if (!cachedButtonsMod) {
      const mod = findClassModule(
        (m: any) => m && typeof m === 'object' && typeof m.AppButtonsContainer === 'string',
      );
      if (mod) cachedButtonsMod = mod as unknown as ButtonsClassModule;
    }
    if (!cachedMenuMod) {
      const mod = findClassModule(
        (m: any) =>
          m &&
          typeof m === 'object' &&
          typeof m.MenuButtonContainer === 'string' &&
          typeof m.MenuButton === 'string',
      );
      if (mod) cachedMenuMod = mod as unknown as MenuClassModule;
    }
    if (!cachedStatsMod) {
      const mod = findClassModule(
        (m: any) =>
          m &&
          typeof m === 'object' &&
          typeof m.GameStat === 'string' &&
          typeof m.GameStatsSection === 'string',
      );
      if (mod) cachedStatsMod = mod as unknown as StatsClassModule;
    }
  } catch (err) {
    warnOnce('class-lookup', err);
  }
  return {
    buttonsMod: cachedButtonsMod,
    menuMod: cachedMenuMod,
    statsMod: cachedStatsMod,
  };
}

function isDesktopPopupWindow(win: Window): boolean {
  try {
    if (!win || win.closed) return false;
    const gamepadWin = Router?.WindowStore?.GamepadUIMainWindowInstance?.BrowserWindow;
    if (win === gamepadWin) return false;

    const name = win.name ?? '';
    if (name.startsWith('SP BPM_')) return false;

    const doc = win.document;
    if (!doc?.body) return false;

    if (name.startsWith('SP Desktop_')) {
      return true;
    }

    const loc = `${win.location?.pathname ?? ''}${win.location?.hash ?? ''}`;
    if (/bigpicture|gamepad/i.test(loc)) return false;
    if (doc.visibilityState === 'hidden') return false;
    if (typeof win.innerWidth === 'number' && win.innerWidth > 0 && win.innerWidth < 100) return false;

    return true;
  } catch {
    return false;
  }
}

function getGameListElement(doc: Document): Element | null {
  try {
    const gameListClass = findClass('GameList');
    if (gameListClass) {
      const el = doc.getElementsByClassName(gameListClass)[0];
      if (el) return el;
    }
    return doc.querySelector('[class*="gamelist_"], [class*="GameList"]');
  } catch {
    return null;
  }
}

function isElementNode(node: unknown): node is HTMLElement {
  return Boolean(node && typeof node === 'object' && (node as { nodeType?: unknown }).nodeType === 1);
}

function isInsideGameList(el: Element, gameList: Element | null): boolean {
  return Boolean(gameList && gameList.contains(el));
}

function findActionBarTargets(doc: Document, classes: ResolvedPlayBarClasses): ContainerTarget[] {
  const gameList = getGameListElement(doc);
  const targets: ContainerTarget[] = [];
  const seen = new Set<HTMLElement>();

  const pushTarget = (el: Element | null, order: string, level: 1 | 2 | 3) => {
    if (!isElementNode(el)) return;
    if (seen.has(el)) return;
    if (isInsideGameList(el, gameList)) return;
    seen.add(el);
    targets.push({ container: el, order, level });
  };

  // Nível 1: AppButtonsContainer (container direto dos botões [⚙] [ⓘ] [♥])
  if (classes.buttonsMod?.AppButtonsContainer) {
    for (const el of Array.from(doc.getElementsByClassName(classes.buttonsMod.AppButtonsContainer))) {
      pushTarget(el, '-1', 1);
    }
  }
  if (targets.length === 0) {
    for (const el of Array.from(doc.querySelectorAll('[class*="AppButtonsContainer"]'))) {
      pushTarget(el, '-1', 1);
    }
  }

  // Nível 2: Container pai de MenuButtonContainer fora da GameList
  if (targets.length === 0 && classes.menuMod?.MenuButtonContainer) {
    for (const btnWrap of Array.from(doc.getElementsByClassName(classes.menuMod.MenuButtonContainer))) {
      if (isInsideGameList(btnWrap, gameList)) continue;
      if (btnWrap.parentElement) {
        pushTarget(btnWrap.parentElement, '-1', 2);
      }
    }
  }
  if (targets.length === 0) {
    for (const btn of Array.from(doc.querySelectorAll('[class*="FavoriteButton"], [class*="GameInfoButton"]'))) {
      if (isInsideGameList(btn, gameList)) continue;
      let parent = btn.parentElement;
      if (parent && /MenuButtonContainer/i.test(parent.className)) {
        parent = parent.parentElement;
      }
      pushTarget(parent, '-1', 2);
    }
  }

  // Nível 3: Fallback via GameStatsSection (mesma âncora do size-on-disk) -> irmão dos ícones na PlayBar ou fim da GameStatsSection
  if (targets.length === 0 && classes.statsMod?.GameStatsSection) {
    for (const statsSection of Array.from(doc.getElementsByClassName(classes.statsMod.GameStatsSection))) {
      if (isInsideGameList(statsSection, gameList)) continue;
      const playBarRow = statsSection.parentElement;
      let rightGroup: Element | null = null;
      if (playBarRow) {
        const siblings = Array.from(playBarRow.children).filter(
          (ch) => ch !== statsSection && isElementNode(ch) && ch.querySelector('svg, button, [role="button"]'),
        );
        rightGroup = siblings[siblings.length - 1] ?? null;
      }
      if (rightGroup) {
        pushTarget(rightGroup, '-1', 3);
      } else {
        pushTarget(statsSection, '99', 3);
      }
    }
  }

  return targets;
}

function resolveAppIdForContainer(
  container: HTMLElement,
  win: Window,
  doc: Document,
): number | null {
  const globalMgr = Reflect.get(globalThis, 'MainWindowBrowserManager') as
    | { m_lastLocation?: { pathname?: string; hash?: string } }
    | undefined;
  const winMgr = (win as any).MainWindowBrowserManager;

  const fromMainWindow =
    extractAppIdFromPath(globalMgr?.m_lastLocation?.pathname) ??
    extractAppIdFromPath(globalMgr?.m_lastLocation?.hash) ??
    extractAppIdFromPath(winMgr?.m_lastLocation?.pathname) ??
    extractAppIdFromPath(winMgr?.m_lastLocation?.hash);
  if (fromMainWindow) return fromMainWindow;

  const fromFiber = extractAppIdFromFiber(container);
  if (fromFiber) return fromFiber;

  const fromWinLoc =
    extractAppIdFromPath(win.location?.pathname) ??
    extractAppIdFromPath(win.location?.hash);
  if (fromWinLoc) return fromWinLoc;

  const appDetailsRootClass = findClass('AppDetailsRoot') || findClass('TopCapsule');
  const detailsRoot = appDetailsRootClass
    ? doc.getElementsByClassName(appDetailsRootClass)[0]
    : doc.querySelector('[class*="AppDetailsRoot"], [class*="TopCapsule"], [class*="appdetails_"]');

  const searchRoot = detailsRoot ?? container.closest('[class*="AppDetails"], [class*="TopCapsule"]') ?? doc;
  const imgs = searchRoot.querySelectorAll('img');
  const heroIds = new Set<number>();
  const fallbackIds = new Set<number>();
  const gameList = getGameListElement(doc);

  for (const img of Array.from(imgs)) {
    if (isInsideGameList(img, gameList)) continue;
    const src = (img as HTMLImageElement).currentSrc || (img as HTMLImageElement).src || '';
    const parsed = extractAppIdFromAssetUrl(src);
    if (!parsed) continue;
    if (/library_hero|logo/i.test(src)) {
      heroIds.add(parsed);
    } else {
      fallbackIds.add(parsed);
    }
  }

  if (heroIds.size === 1) {
    return Array.from(heroIds)[0];
  }
  if (fallbackIds.size === 1) {
    return Array.from(fallbackIds)[0];
  }

  return null;
}

function ensureStyleInjected(doc: Document): void {
  if (!doc.head || doc.getElementById(STYLE_ID)) return;
  const style = doc.createElement('style');
  style.id = STYLE_ID;
  style.textContent = ACTION_BAR_CSS;
  doc.head.appendChild(style);
}

function createLaunchButton(
  doc: Document,
  appId: number,
  order: string,
  classes: ResolvedPlayBarClasses,
  onOpenModal: (appId: number, sourceWindow: Window) => void,
  sourceWindow: Window,
): HTMLDivElement {
  const wrap = doc.createElement('div');
  wrap.className = classes.menuMod?.MenuButtonContainer
    ? `${classes.menuMod.MenuButtonContainer} plm-launch-wrap`
    : 'plm-launch-wrap';
  wrap.style.order = order;
  wrap.setAttribute(BUTTON_ATTR, String(appId));

  const btn = doc.createElement('div');
  btn.className = classes.menuMod?.MenuButton
    ? `${classes.menuMod.MenuButton} plm-launch-btn`
    : 'plm-launch-btn plm-launch-btn--standalone';
  btn.setAttribute('role', 'button');
  btn.tabIndex = 0;
  const actionStrings = getUiStrings(getCurrentLanguage()).actionBar;
  btn.title = actionStrings.buttonTitle;
  btn.setAttribute('aria-label', actionStrings.buttonTitle);

  const inner = doc.createElement('div');
  inner.className = 'plm-launch-btn__inner';

  const iconSvg = doc.createElementNS('http://www.w3.org/2000/svg', 'svg');
  iconSvg.setAttribute('viewBox', '0 0 24 24');
  iconSvg.setAttribute('fill', 'none');
  iconSvg.setAttribute('stroke', 'currentColor');
  iconSvg.setAttribute('stroke-width', '2');
  iconSvg.setAttribute('stroke-linecap', 'round');
  iconSvg.setAttribute('stroke-linejoin', 'round');
  iconSvg.classList.add('plm-launch-btn__icon');

  const path1 = doc.createElementNS('http://www.w3.org/2000/svg', 'path');
  path1.setAttribute('d', 'M4 7h10M18 7h2M4 12h4M12 12h8M4 17h12M20 17h0');
  const c1 = doc.createElementNS('http://www.w3.org/2000/svg', 'circle');
  c1.setAttribute('cx', '16');
  c1.setAttribute('cy', '7');
  c1.setAttribute('r', '2');
  const c2 = doc.createElementNS('http://www.w3.org/2000/svg', 'circle');
  c2.setAttribute('cx', '10');
  c2.setAttribute('cy', '12');
  c2.setAttribute('r', '2');
  const c3 = doc.createElementNS('http://www.w3.org/2000/svg', 'circle');
  c3.setAttribute('cx', '18');
  c3.setAttribute('cy', '17');
  c3.setAttribute('r', '2');
  iconSvg.append(path1, c1, c2, c3);

  const labelSpan = doc.createElement('span');
  labelSpan.className = 'plm-launch-btn__label';
  labelSpan.textContent = 'Launch';

  const badgeSpan = doc.createElement('span');
  badgeSpan.className = 'plm-launch-btn__badge';
  badgeSpan.title = actionStrings.badgeActiveTitle;

  inner.append(iconSvg, labelSpan, badgeSpan);
  btn.append(inner);
  wrap.append(btn);

  const triggerOpen = (event: Event) => {
    event.preventDefault();
    event.stopPropagation();
    const currentAppId = Number(wrap.getAttribute(BUTTON_ATTR)) || appId;
    onOpenModal(currentAppId, sourceWindow);
  };

  btn.addEventListener('click', triggerOpen);
  btn.addEventListener('keydown', (event: KeyboardEvent) => {
    if (event.key === 'Enter' || event.key === ' ') {
      triggerOpen(event);
    }
  });

  return wrap;
}

export function startActionBarInjector(
  onOpenModal: (appId: number, sourceWindow: Window) => void,
): ActionBarInjectorHandle {
  const docCleanups = new Map<Document, () => void>();
  const globalCleanups: Array<() => void> = [];
  let disposed = false;

  const syncWindow = (win: Window) => {
    try {
      if (disposed || !isDesktopPopupWindow(win)) return;
      const doc = win.document;
      const classes = getPlayBarClasses();
      const targets = findActionBarTargets(doc, classes);

      if (targets.length === 0) {
        doc.querySelectorAll(`[${BUTTON_ATTR}]`).forEach((el) => el.remove());
        return;
      }

      ensureStyleInjected(doc);
      const store = getCachedStore();
      const actionStrings = getUiStrings(normalizeLanguage(store.language)).actionBar;
      const validContainers = new Set(targets.map((t) => t.container));

      doc.querySelectorAll(`[${BUTTON_ATTR}]`).forEach((existing) => {
        if (
          !isElementNode(existing.parentElement) ||
          !validContainers.has(existing.parentElement)
        ) {
          existing.remove();
        }
      });

      for (const target of targets) {
        const appId = resolveAppIdForContainer(target.container, win, doc);
        const existing = Array.from(target.container.children).find(
          (ch): ch is HTMLElement => isElementNode(ch) && ch.hasAttribute(BUTTON_ATTR),
        );

        if (!appId) {
          existing?.remove();
          continue;
        }

        const levelKey = `L${target.level}:${appId}`;
        if (loggedTargetLevel !== levelKey) {
          loggedTargetLevel = levelKey;
          console.info(`[ProtonLaunchManager] Launch button attached (${levelKey})`);
        }

        const active = isAppIndicatorActive(store, appId);

        if (existing) {
          if (existing.getAttribute(BUTTON_ATTR) !== String(appId)) {
            existing.setAttribute(BUTTON_ATTR, String(appId));
          }
          if (existing.style.order !== target.order) {
            existing.style.order = target.order;
          }
          const btn = existing.querySelector('.plm-launch-btn') as HTMLElement | null;
          const nextActive = active ? 'true' : 'false';
          if (btn) {
            if (btn.getAttribute('data-active') !== nextActive) {
              btn.setAttribute('data-active', nextActive);
            }
            if (btn.title !== actionStrings.buttonTitle) {
              btn.title = actionStrings.buttonTitle;
              btn.setAttribute('aria-label', actionStrings.buttonTitle);
            }
          }
          const badge = existing.querySelector('.plm-launch-btn__badge') as HTMLElement | null;
          if (badge && badge.title !== actionStrings.badgeActiveTitle) {
            badge.title = actionStrings.badgeActiveTitle;
          }
          continue;
        }

        const wrap = createLaunchButton(doc, appId, target.order, classes, onOpenModal, win);
        const btn = wrap.querySelector('.plm-launch-btn');
        btn?.setAttribute('data-active', active ? 'true' : 'false');
        target.container.appendChild(wrap);
      }
    } catch (err) {
      warnOnce('syncWindow', err);
    }
  };

  const attachToWindow = (win: Window, forceSync = false) => {
    try {
      if (disposed || !isDesktopPopupWindow(win)) return;
      const doc = win.document;
      if (docCleanups.has(doc)) {
        if (forceSync) syncWindow(win);
        return;
      }

      let scheduled = false;
      const scheduleSync = () => {
        if (disposed || scheduled) return;
        scheduled = true;
        setTimeout(() => {
          scheduled = false;
          syncWindow(win);
        }, 120);
      };

      const observer = new MutationObserver(scheduleSync);
      observer.observe(doc, { childList: true, subtree: true });

      const onHashOrPop = () => scheduleSync();
      win.addEventListener('popstate', onHashOrPop);
      win.addEventListener('hashchange', onHashOrPop);

      docCleanups.set(doc, () => {
        observer.disconnect();
        win.removeEventListener('popstate', onHashOrPop);
        win.removeEventListener('hashchange', onHashOrPop);
        doc.querySelectorAll(`[${BUTTON_ATTR}]`).forEach((el) => el.remove());
        doc.getElementById(STYLE_ID)?.remove();
        docCleanups.delete(doc);
      });

      syncWindow(win);
    } catch (err) {
      warnOnce('attachToWindow', err);
    }
  };

  const handlePopup = (popup: any, forceSync = false) => {
    const win: Window | undefined = popup?.window ?? popup?.m_popup ?? popup?.BrowserWindow;
    if (win) {
      attachToWindow(win, forceSync);
    }
  };

  const scanAllWindows = (forceSync = false) => {
    try {
      if (disposed) return;

      const popupMgr = Reflect.get(globalThis, 'g_PopupManager') as any;
      if (popupMgr) {
        const desktopPopup = popupMgr.GetExistingPopup?.(DESKTOP_POPUP_NAME);
        if (desktopPopup) handlePopup(desktopPopup, forceSync);

        const popups = popupMgr.GetPopups?.();
        if (popups) {
          for (const popup of Array.from(popups as Iterable<any>)) {
            if (popup?.window?.name?.startsWith('SP Desktop_')) {
              handlePopup(popup, forceSync);
            }
          }
        }
      }

      const steamWindows = Router?.WindowStore?.SteamUIWindows ?? [];
      for (const entry of steamWindows) {
        if (entry?.BrowserWindow) {
          attachToWindow(entry.BrowserWindow, forceSync);
        }
      }

      if (isDesktopPopupWindow(window)) {
        attachToWindow(window, forceSync);
      }
    } catch (err) {
      warnOnce('scanAllWindows', err);
    }
  };

  const registerPopupListeners = () => {
    try {
      const popupMgr = Reflect.get(globalThis, 'g_PopupManager') as any;
      if (!popupMgr) return;

      if (typeof popupMgr.AddPopupCreatedCallback === 'function') {
        const createdReg = popupMgr.AddPopupCreatedCallback((popup: any) => {
          if (popup?.window?.name?.startsWith('SP Desktop_')) {
            setTimeout(() => handlePopup(popup), 100);
          }
        });
        if (typeof createdReg?.Unregister === 'function') {
          globalCleanups.push(() => createdReg.Unregister());
        }
      }

      if (typeof popupMgr.AddPopupDestroyedCallback === 'function') {
        const destroyedReg = popupMgr.AddPopupDestroyedCallback((popup: any) => {
          const doc = popup?.window?.document as Document | undefined;
          if (doc && docCleanups.has(doc)) {
            docCleanups.get(doc)?.();
          }
        });
        if (typeof destroyedReg?.Unregister === 'function') {
          globalCleanups.push(() => destroyedReg.Unregister());
        }
      }
    } catch (err) {
      warnOnce('popupCallbacks', err);
    }
  };

  const initialTimer = setTimeout(() => {
    registerPopupListeners();
    scanAllWindows();
  }, 300);

  const pollTimer = setInterval(() => scanAllWindows(false), 1500);
  const unsubStore = subscribeProfilesStore(() => {
    scanAllWindows(true);
  });

  return {
    refreshAll: () => scanAllWindows(true),
    stop: () => {
      disposed = true;
      clearTimeout(initialTimer);
      clearInterval(pollTimer);
      unsubStore();
      for (const cleanup of globalCleanups) {
        try {
          cleanup();
        } catch {
          // Ignora erro de unregister no shutdown.
        }
      }
      globalCleanups.length = 0;
      for (const cleanup of Array.from(docCleanups.values())) {
        try {
          cleanup();
        } catch {
          // Ignora cleanup de janela ja fechada.
        }
      }
      docCleanups.clear();
    },
  };
}
