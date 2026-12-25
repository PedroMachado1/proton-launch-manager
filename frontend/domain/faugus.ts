import { buildLaunchPrefix } from './commandBuilder';
import { parseLaunchCommand, tokenizeShellCommand, type ShellToken } from './commandParser';
import type { CommandExtras, LaunchOptionsConfig, ParsedLaunchCommand } from './types';

export interface FaugusShortcutDetection {
  gameId: string;
  isFlatpak: boolean;
  cleanSteamLaunchOptions: string;
  hadSteamWrapper: boolean;
  legacySteamPrefix: string;
}

export interface FaugusGameRecord {
  gameid: string;
  title?: string;
  path?: string;
  prefix?: string;
  resolvedPrefix?: string;
  runner?: string;
  launch_arguments?: string;
  game_arguments?: string;
  gamemode?: boolean | string;
  mangohud?: boolean | string;
  wayland?: boolean | string;
  wow64?: boolean | string;
  gamesJsonPath?: string;
  isFlatpak?: boolean;
}

const FAUGUS_SIGNATURES = [
  'io.github.faugus.faugus-launcher',
  'faugus-launcher',
  'faugus.launcher',
  'faugus.runner',
];

function extractGameIdFromTokens(tokens: ShellToken[]): string | null {
  for (let i = 0; i < tokens.length; i++) {
    const val = tokens[i].value;
    if (val === '--game' && i + 1 < tokens.length) {
      const next = tokens[i + 1].value.trim();
      return next || null;
    }
    if (val.startsWith('--game=')) {
      const inline = val.slice('--game='.length).trim();
      return inline || null;
    }
  }
  return null;
}

export function detectFaugusShortcut(
  exe: string,
  launchOptions: string,
): FaugusShortcutDetection | null {
  const trimmedOptions = launchOptions.trim();
  if (!trimmedOptions) return null;

  const tokens = tokenizeShellCommand(trimmedOptions);
  const cmdIdx = tokens.findIndex((t) => t.value.toLowerCase() === '%command%');

  const hadSteamWrapper = cmdIdx > 0;
  const legacySteamPrefix =
    cmdIdx > 0 ? tokens.slice(0, cmdIdx).map((t) => t.raw).join(' ') : '';
  const invocationTokens = cmdIdx >= 0 ? tokens.slice(cmdIdx + 1) : tokens;

  const gameId = extractGameIdFromTokens(invocationTokens);
  if (!gameId) return null;

  const exeLower = exe.toLowerCase();
  const invLower = invocationTokens.map((t) => t.value.toLowerCase());
  const matchesExe = exeLower.includes('faugus');
  const matchesInvocation = invLower.some((val) =>
    FAUGUS_SIGNATURES.some((sig) => val.includes(sig)),
  );
  if (!matchesExe && !matchesInvocation) return null;

  const isFlatpak = invLower.some((val) => val.includes('io.github.faugus.faugus-launcher'));

  return {
    gameId,
    isFlatpak,
    cleanSteamLaunchOptions: invocationTokens.map((t) => t.raw).join(' '),
    hadSteamWrapper,
    legacySteamPrefix,
  };
}

export function isFaugusTruthy(value: unknown): boolean {
  if (value === true) return true;
  if (typeof value === 'string') {
    const norm = value.trim().toLowerCase();
    return norm !== '' && norm !== 'false' && norm !== '0';
  }
  return false;
}

export function parseFaugusGameToCommand(
  game: FaugusGameRecord,
  legacySteamPrefix?: string,
): ParsedLaunchCommand {
  const rawLaunch = (game.launch_arguments ?? '').trim() || (legacySteamPrefix ?? '').trim();
  const rawGameArgs = (game.game_arguments ?? '').trim();

  const synthetic =
    rawLaunch || rawGameArgs
      ? [rawLaunch, '%command%', rawGameArgs].filter(Boolean).join(' ')
      : '';

  const parsed = parseLaunchCommand(synthetic);

  if (isFaugusTruthy(game.gamemode)) {
    parsed.options.gamemode = true;
    parsed.hasManagedFlags = true;
  }
  if (isFaugusTruthy(game.mangohud)) {
    parsed.options.mangohud = true;
    parsed.hasManagedFlags = true;
  }
  if (isFaugusTruthy(game.wayland) && !parsed.options.disableWayland) {
    parsed.options.enableWayland = true;
    parsed.hasManagedFlags = true;
  }
  if (isFaugusTruthy(game.wow64)) {
    parsed.options.protonUseWow64 = true;
    parsed.hasManagedFlags = true;
  }

  return parsed;
}

export function buildFaugusLaunchFields(
  options: LaunchOptionsConfig,
  extras?: CommandExtras,
  disabled = false,
): { launchArguments: string; gameArguments: string } {
  const gameArguments = (extras?.extraArgs ?? '').replace(/[\r\n]+/g, ' ').trim();
  if (disabled) {
    return { launchArguments: '', gameArguments };
  }
  return {
    launchArguments: buildLaunchPrefix(options, extras),
    gameArguments,
  };
}

export function isFaugusNonProtonRunner(runner?: string): boolean {
  return runner === 'Linux-Native' || runner === 'Steam';
}
