import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildFaugusLaunchFields,
  detectFaugusShortcut,
  isFaugusNonProtonRunner,
  parseFaugusGameToCommand,
} from '../frontend/domain/faugus';
import { createDefaultLaunchOptions } from '../frontend/domain/types';

test('detectFaugusShortcut reconhece os 6 formatos de atalho Faugus e ignora atalhos comuns', () => {
  const cases = [
    {
      name: 'Nativo + Steam Nativa',
      exe: '"/usr/bin/faugus-launcher"',
      opts: '--game cyberpunk-2077',
      expectedId: 'cyberpunk-2077',
      expectedFlatpak: false,
      expectedClean: '--game cyberpunk-2077',
    },
    {
      name: 'AppImage + Steam Nativa',
      exe: '"/home/user/Applications/Faugus-Launcher.AppImage"',
      opts: '--game elden-ring',
      expectedId: 'elden-ring',
      expectedFlatpak: false,
      expectedClean: '--game elden-ring',
    },
    {
      name: 'Python -m faugus.launcher',
      exe: '"/usr/bin/python3"',
      opts: '-m faugus.launcher --game=control',
      expectedId: 'control',
      expectedFlatpak: false,
      expectedClean: '-m faugus.launcher --game=control',
    },
    {
      name: 'Flatpak + Steam Nativa',
      exe: '"flatpak"',
      opts: 'run --command=/app/bin/faugus-launcher io.github.Faugus.faugus-launcher --game witcher-3',
      expectedId: 'witcher-3',
      expectedFlatpak: true,
      expectedClean: 'run --command=/app/bin/faugus-launcher io.github.Faugus.faugus-launcher --game witcher-3',
    },
    {
      name: 'Flatpak + Steam Flatpak',
      exe: '"flatpak-spawn"',
      opts: '--host flatpak run --command=/app/bin/faugus-launcher io.github.Faugus.faugus-launcher --game alan-wake-2',
      expectedId: 'alan-wake-2',
      expectedFlatpak: true,
      expectedClean:
        '--host flatpak run --command=/app/bin/faugus-launcher io.github.Faugus.faugus-launcher --game alan-wake-2',
    },
    {
      name: 'Nativo + Steam Flatpak',
      exe: '"flatpak-spawn"',
      opts: '--host /usr/bin/faugus-launcher --game bg3',
      expectedId: 'bg3',
      expectedFlatpak: false,
      expectedClean: '--host /usr/bin/faugus-launcher --game bg3',
    },
  ];

  for (const tc of cases) {
    const res = detectFaugusShortcut(tc.exe, tc.opts);
    assert.ok(res, `Falhou em: ${tc.name}`);
    assert.equal(res.gameId, tc.expectedId, tc.name);
    assert.equal(res.isFlatpak, tc.expectedFlatpak, tc.name);
    assert.equal(res.hadSteamWrapper, false, tc.name);
    assert.equal(res.legacySteamPrefix, '', tc.name);
    assert.equal(res.cleanSteamLaunchOptions, tc.expectedClean, tc.name);
  }

  // Atalho legado com wrapper %command% na Steam
  const legacy = detectFaugusShortcut(
    '"/usr/bin/faugus-launcher"',
    'PROTON_HUD=3 gamemoderun %command% --game cyber',
  );
  assert.ok(legacy);
  assert.equal(legacy.gameId, 'cyber');
  assert.equal(legacy.hadSteamWrapper, true);
  assert.equal(legacy.legacySteamPrefix, 'PROTON_HUD=3 gamemoderun');
  assert.equal(legacy.cleanSteamLaunchOptions, '--game cyber');

  // Atalhos não-Faugus retornam null
  assert.equal(detectFaugusShortcut('"/games/game.exe"', '-dx12'), null);
  assert.equal(detectFaugusShortcut('"/usr/bin/heroic"', '--game abc'), null);
  assert.equal(detectFaugusShortcut('"/usr/bin/faugus-launcher"', ''), null);
});

test('parseFaugusGameToCommand converte launch_arguments, game_arguments, toggles e legacySteamPrefix', () => {
  const parsed = parseFaugusGameToCommand({
    gameid: 'cyber',
    launch_arguments:
      'PROTON_USE_OPTISCALER=nightly\nPROTON_OPTISCALER_CONFIG="Upscalers.Dx12Upscaler=fsr31;FrameGen.FGInput=nvngxfg;FrameGen.FGNvngxReplacement=Apex Neural Rendering FG;FrameGen.DisableHudless=false"\ngamescope -w 2560 -h 1440 -W 1920 -H 1080 --',
    game_arguments: '-dx12 -novid',
    gamemode: true,
    mangohud: 'True',
    wayland: true,
    wow64: '1',
  });

  assert.equal(parsed.hasManagedFlags, true);
  assert.equal(parsed.options.protonUseOptiscaler, 'nightly');
  assert.equal(parsed.options.protonUseAnrFg, true);
  assert.equal(parsed.options.optiscalerFgInput, 'NvngxFG');
  assert.equal(parsed.options.optiscalerExtraConfig, 'Upscalers.Dx12Upscaler=fsr31');
  assert.equal(parsed.options.gamescopeEnabled, true);
  assert.equal(parsed.options.gamescopeInternalWidth, '2560');
  assert.equal(parsed.options.gamescopeOutputWidth, '1920');
  assert.equal(parsed.options.gamemode, true);
  assert.equal(parsed.options.mangohud, true);
  assert.equal(parsed.options.enableWayland, true);
  assert.equal(parsed.options.protonUseWow64, true);
  assert.equal(parsed.customPrefixArgs, '');
  assert.equal(parsed.extraArgs, '-dx12 -novid');

  // Migração de prefixo legado da Steam quando launch_arguments está vazio
  const migrated = parseFaugusGameToCommand(
    { gameid: 'cyber', launch_arguments: '', game_arguments: '-dx11', gamemode: 'false', mangohud: '' },
    'PROTON_HUD=2',
  );
  assert.equal(migrated.options.protonHudLevel, '2');
  assert.equal(migrated.options.gamemode, false);
  assert.equal(migrated.options.mangohud, false);
  assert.equal(migrated.extraArgs, '-dx11');
});

test('buildFaugusLaunchFields gera launchArguments e gameArguments sem %command%', () => {
  const opts = createDefaultLaunchOptions();
  opts.protonUseAnrFg = true;
  opts.wineDllOverrides = 'dinput8=n,b';
  opts.gamemode = true;
  opts.gamescopeEnabled = true;
  opts.gamescopeOutputWidth = '1920';
  opts.gamescopeOutputHeight = '1080';

  const active = buildFaugusLaunchFields(opts, {
    extraArgs: '-dx12\n-novid',
    customPrefixArgs: 'PROTON_OPTISCALER_CONFIG="Upscalers.Dx12Upscaler=fsr31"',
  });
  assert.equal(
    active.launchArguments,
    'PROTON_USE_OPTISCALER=nightly PROTON_OPTISCALER_CONFIG="FrameGen.FGInput=NvngxFG;FrameGen.FGNvngxReplacement=Apex Neural Rendering FG;FrameGen.DisableHudless=false;Upscalers.Dx12Upscaler=fsr31" WINEDLLOVERRIDES="dinput8=n,b" gamemoderun gamescope -W 1920 -H 1080 --',
  );
  assert.equal(active.gameArguments, '-dx12 -novid');
  assert.equal(active.launchArguments.includes('%command%'), false);

  const disabled = buildFaugusLaunchFields(opts, { extraArgs: '-dx11' }, true);
  assert.deepEqual(disabled, { launchArguments: '', gameArguments: '-dx11' });

  assert.equal(isFaugusNonProtonRunner('Linux-Native'), true);
  assert.equal(isFaugusNonProtonRunner('Steam'), true);
  assert.equal(isFaugusNonProtonRunner('Proton-Wineland Latest'), false);
});
