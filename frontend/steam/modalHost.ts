import { cloneElement, createElement, type ComponentType, type ReactElement, type ReactNode } from 'react';
import { Router, showModal as millenniumShowModal, type ShowModalProps } from '@steambrew/client';

type SteamShowModal = (modal: ReactElement, parent: EventTarget, props: ShowModalProps) => unknown;
type ConfigRoot = ComponentType<{ IN_DESKTOPUI?: boolean; IN_GAMEPADUI?: boolean; children?: ReactNode }>;

interface WebpackRequire {
  (id: string): unknown;
  m: Record<string, unknown>;
}

let cachedRequire: WebpackRequire | undefined;
let requireAttempted = false;
let steamShowModal: SteamShowModal | null | undefined;
let configRoot: ConfigRoot | null | undefined;

function getSteamRequire(): WebpackRequire | undefined {
  if (requireAttempted) return cachedRequire;
  requireAttempted = true;

  try {
    const chunks = (window as any).webpackChunksteamui;
    if (!Array.isArray(chunks)) return undefined;
    const chunkId = '__plm_probe_' + Math.random().toString(36).slice(2);
    chunks.push([
      [chunkId],
      {},
      (req: WebpackRequire) => {
        cachedRequire = req;
      },
    ]);
  } catch {
    cachedRequire = undefined;
  }
  return cachedRequire;
}

function findWebpackExports(
  sourceFilter: (src: string) => boolean,
  predicate: (value: unknown) => boolean,
): unknown[] {
  const req = getSteamRequire();
  if (!req?.m) return [];
  const matches: unknown[] = [];

  for (const id of Object.keys(req.m)) {
    let src: string;
    try {
      src = String(req.m[id]);
    } catch {
      continue;
    }
    if (!sourceFilter(src)) continue;

    let mod: unknown;
    try {
      mod = req(id);
    } catch {
      continue;
    }
    if (!mod || typeof mod !== 'object') continue;

    for (const value of Object.values(mod as Record<string, unknown>)) {
      try {
        if (predicate(value)) matches.push(value);
      } catch {
        // Ignora getters que lancam excecao ao inspecionar.
      }
    }
  }

  return matches;
}

function resolveSteamShowModal(): SteamShowModal | null {
  if (steamShowModal !== undefined) return steamShowModal;
  const hits = findWebpackExports(
    (src) => src.includes('RequestModalMeasure') && src.includes('bNeverPopOut'),
    (val) => typeof val === 'function' && val.toString().includes('bNeverPopOut') && val.toString().includes('popupWidth'),
  );
  steamShowModal = (hits[0] as SteamShowModal | undefined) ?? null;
  return steamShowModal;
}

function resolveConfigRoot(): ConfigRoot | null {
  if (configRoot !== undefined) return configRoot;
  const hits = findWebpackExports(
    (src) => src.includes('ConfigContext without a provider'),
    (val) => typeof val === 'function' && /IN_DESKTOPUI/.test(val.toString()) && /\.Provider/.test(val.toString()),
  );
  configRoot = hits.length === 1 ? (hits[0] as ConfigRoot) : null;
  return configRoot;
}

function wrapWithConfigContext(modal: ReactElement, root: ConfigRoot): ReactElement {
  const WrappedModal = ({ closeModal }: { closeModal?: () => void }) =>
    createElement(
      root,
      { IN_DESKTOPUI: true, IN_GAMEPADUI: false },
      closeModal ? cloneElement(modal, { closeModal } as Record<string, unknown>) : modal,
    );

  return createElement(WrappedModal, { ...(modal.props as Record<string, unknown>) });
}

export function resolveVisibleDesktopWindow(preferred?: Window): Window | undefined {
  const popupDesktopWin = (
    Reflect.get(globalThis, 'g_PopupManager') as
      | { GetExistingPopup?: (name: string) => { window?: Window } | undefined }
      | undefined
  )?.GetExistingPopup?.('SP Desktop_uid0')?.window;

  const candidates: Array<Window | undefined> = [preferred, popupDesktopWin];
  const steamWindows = Router?.WindowStore?.SteamUIWindows ?? [];
  const gamepadWin = Router?.WindowStore?.GamepadUIMainWindowInstance?.BrowserWindow;

  for (const entry of steamWindows) {
    const win = entry?.BrowserWindow;
    if (!win || win.closed || win === gamepadWin) continue;
    candidates.push(win);
  }
  candidates.push(window);

  for (const candidate of candidates) {
    if (!candidate || candidate.closed) continue;
    try {
      const path = `${candidate.location?.pathname ?? ''}${candidate.location?.hash ?? ''}`;
      if (/bigpicture|gamepad/i.test(path)) continue;
      if (candidate.document?.visibilityState !== 'hidden') {
        return candidate;
      }
    } catch {
      // Ignora janelas de origem diferente.
    }
  }

  return undefined;
}

export interface OpenLaunchModalOptions {
  title: string;
  width?: number;
  height?: number;
  parentWindow?: Window;
  onClose?: () => void;
}

export function openLaunchModal(modal: ReactElement, opts: OpenLaunchModalOptions): void {
  const parent = resolveVisibleDesktopWindow(opts.parentWindow);
  if (!parent) {
    console.warn('[ProtonLaunchManager] Nenhuma janela Steam visível encontrada para abrir o modal.');
    return;
  }

  const width = opts.width ?? 940;
  const height = opts.height ?? 760;

  const props: ShowModalProps = {
    strTitle: opts.title,
    popupWidth: width,
    popupHeight: height,
    bForcePopOut: true,
    fnOnClose: opts.onClose,
  };

  const root = resolveConfigRoot();
  const wrapped = root ? wrapWithConfigContext(modal, root) : modal;
  const steamModal = resolveSteamShowModal();

  if (steamModal) {
    steamModal(wrapped, parent, props);
    return;
  }

  millenniumShowModal(wrapped, parent, props);
}
