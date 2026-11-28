import assert from 'node:assert/strict';
import test from 'node:test';
import { buildLaunchCommand } from '../frontend/domain/commandBuilder';
import {
  detectResolutionPreset,
  parseLaunchCommand,
} from '../frontend/domain/commandParser';

test('faz parsing do exemplo da Seção 5.3 preservando -dx12', () => {
  const parsed = parseLaunchCommand('PROTON_FSR4_UPGRADE=1 gamemoderun %command% -dx12');

  assert.equal(parsed.hadCommandPlaceholder, true);
  assert.equal(parsed.hasManagedFlags, true);
  assert.equal(parsed.options.protonFsr4Upgrade, true);
  assert.equal(parsed.options.gamemode, true);
  assert.equal(parsed.extraArgs, '-dx12');
  assert.equal(parsed.customPrefixArgs, '');
});

test('round-trip completo do comando real da Seção 5.2', () => {
  const original =
    'PROTON_UPSCALER_UPGRADE=1 PROTON_HUD=3 gamemoderun gamescope -w 2560 -h 1440 -W 1920 -H 1080 -r 180 -f --adaptive-sync --immediate-flips -- %command%';

  const parsed = parseLaunchCommand(original);
  assert.equal(parsed.options.protonUpscalerUpgrade, true);
  assert.equal(parsed.options.protonHudLevel, '3');
  assert.equal(parsed.options.gamemode, true);
  assert.equal(parsed.options.gamescopeEnabled, true);
  assert.equal(parsed.options.gamescopeInternalWidth, '2560');
  assert.equal(parsed.options.gamescopeInternalHeight, '1440');
  assert.equal(parsed.options.gamescopeOutputWidth, '1920');
  assert.equal(parsed.options.gamescopeOutputHeight, '1080');
  assert.equal(parsed.options.gamescopeRefreshRate, '180');
  assert.equal(parsed.options.gamescopeDisplayMode, 'fullscreen');
  assert.equal(parsed.options.gamescopeAdaptiveSync, true);
  assert.equal(parsed.options.gamescopeImmediateFlips, true);

  const rebuilt = buildLaunchCommand(parsed.options, {
    extraArgs: parsed.extraArgs,
    customPrefixArgs: parsed.customPrefixArgs,
    customGamescopeArgs: parsed.customGamescopeArgs,
  });

  assert.equal(rebuilt, original);
});

test('preserva extraArgs com aspas, prefixos manuais e flags extras do Gamescope', () => {
  const input =
    'OBS_VKCAPTURE=1 PROTON_USE_OPTISCALER=nightly PROTON_HUD=2,fps.graph,latency.queue.graph,latency.display.graph,hide __GL_SHADER_DISK_CACHE_SKIP_CLEANUP=1 MESA_SHADER_CACHE_MAX_SIZE=12G mangohud gamescope --nested-width=1920 --nested-height=1080 -F nis --mangoapp --hdr-enabled --force-grab-cursor -- %command% -title "Crimson Desert" +fps_max 0';

  const parsed = parseLaunchCommand(input);
  assert.equal(parsed.hasManagedFlags, true);
  assert.equal(parsed.options.protonUseOptiscaler, 'nightly');
  assert.equal(parsed.options.protonHudLevel, '2');
  assert.equal(parsed.options.protonHudHide, true);
  assert.equal(parsed.options.protonHudGraphs, true);
  assert.equal(parsed.options.unlimitedShaderCache, true);
  assert.equal(parsed.options.mangohud, true);
  assert.equal(parsed.options.gamescopeEnabled, true);
  assert.equal(parsed.options.gamescopeInternalWidth, '1920');
  assert.equal(parsed.options.gamescopeInternalHeight, '1080');
  assert.equal(parsed.options.gamescopeFilter, 'nis');
  assert.equal(parsed.options.gamescopeHdrEnabled, true);
  assert.equal(parsed.options.gamescopeForceGrabCursor, true);
  assert.equal(parsed.customPrefixArgs, 'OBS_VKCAPTURE=1');
  assert.equal(parsed.customGamescopeArgs, '--mangoapp');
  assert.equal(parsed.extraArgs, '-title "Crimson Desert" +fps_max 0');
});

test('string sem %command% é preservada intacta em extraArgs', () => {
  const parsed = parseLaunchCommand('-dx11 -novid +exec autoexec.cfg');
  assert.equal(parsed.hadCommandPlaceholder, false);
  assert.equal(parsed.hasManagedFlags, false);
  assert.equal(parsed.extraArgs, '-dx11 -novid +exec autoexec.cfg');
});

test('cache parcial de shaders não ativa toggle de 12G e é preservado em customPrefixArgs', () => {
  const parsed = parseLaunchCommand('MESA_SHADER_CACHE_MAX_SIZE=4G %command% -vulkan');
  assert.equal(parsed.options.unlimitedShaderCache, false);
  assert.equal(parsed.customPrefixArgs, 'MESA_SHADER_CACHE_MAX_SIZE=4G');
  assert.equal(parsed.extraArgs, '-vulkan');
});

test('detectResolutionPreset identifica presets conhecidos e customizado', () => {
  assert.equal(detectResolutionPreset('', ''), '');
  assert.equal(detectResolutionPreset('1920', '1080'), '1920x1080');
  assert.equal(detectResolutionPreset('2560', '1440'), '2560x1440');
  assert.equal(detectResolutionPreset('3840', '2160'), '3840x2160');
  assert.equal(detectResolutionPreset('3440', '1440'), 'custom');
});
