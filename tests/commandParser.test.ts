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
    'RADV_PERFTEST=gpl PROTON_USE_OPTISCALER=nightly PROTON_HUD=2,fps.graph,latency.queue.graph,latency.display.graph,hide __GL_SHADER_DISK_CACHE_SKIP_CLEANUP=1 MESA_SHADER_CACHE_MAX_SIZE=12G mangohud gamescope --nested-width=1920 --nested-height=1080 -F nis --steam --hdr-enabled --force-grab-cursor -- %command% -title "Crimson Desert" +fps_max 0';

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
  assert.equal(parsed.customPrefixArgs, 'RADV_PERFTEST=gpl');
  assert.equal(parsed.customGamescopeArgs, '--steam');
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

test('round-trip completo das novas opções de Proton, Performance, WINEDLLOVERRIDES e Gamescope', () => {
  const original =
    'PROTON_FSR4_RDNA3_UPGRADE=1 PROTON_XESS_UPGRADE=1 PROTON_ENABLE_NVAPI=1 PROTON_DLSS_UPGRADE=1 PROTON_ENABLE_NGX_UPDATER=1 PROTON_DLSS_INDICATOR=1 PROTON_HIDE_NVIDIA_GPU=1 DXVK_HDR=1 ENABLE_HDR_WSI=1 PROTON_USE_WOW64=1 PROTON_LOCAL_SHADER_CACHE=1 WINEDLLOVERRIDES="dinput8=n,b;version=n,b" PROTON_USE_WINED3D=1 PROTON_NO_D3D11=1 VKD3D_FRAME_RATE=144 OBS_VKCAPTURE=1 gamescope -o 30 --force-windows-fullscreen --hdr-enabled --hdr-itm-enable -F fsr --sharpness 0 --expose-wayland --mangoapp --rt -- %command% -dx12';

  const parsed = parseLaunchCommand(original);
  assert.equal(parsed.hasManagedFlags, true);
  assert.equal(parsed.options.protonFsr4Rdna3Upgrade, true);
  assert.equal(parsed.options.protonFsr4Upgrade, false);
  assert.equal(parsed.options.protonXessUpgrade, true);
  assert.equal(parsed.options.protonEnableNvapi, true);
  assert.equal(parsed.options.protonDlssUpgrade, true);
  assert.equal(parsed.options.protonEnableNgxUpdater, true);
  assert.equal(parsed.options.protonDlssIndicator, true);
  assert.equal(parsed.options.protonHideNvidiaGpu, true);
  assert.equal(parsed.options.dxvkHdr, true);
  assert.equal(parsed.options.enableHdrWsi, true);
  assert.equal(parsed.options.protonUseWow64, true);
  assert.equal(parsed.options.protonLocalShaderCache, true);
  assert.equal(parsed.options.wineDllOverrides, 'dinput8=n,b;version=n,b');
  assert.equal(parsed.options.protonUseWined3d, true);
  assert.equal(parsed.options.protonNoD3d11, true);
  assert.equal(parsed.options.vkd3dFrameRate, '144');
  assert.equal(parsed.options.obsVkCapture, true);
  assert.equal(parsed.options.gamescopeEnabled, true);
  assert.equal(parsed.options.gamescopeUnfocusedRefreshRate, '30');
  assert.equal(parsed.options.gamescopeForceWindowsFullscreen, true);
  assert.equal(parsed.options.gamescopeHdrEnabled, true);
  assert.equal(parsed.options.gamescopeHdrItmEnable, true);
  assert.equal(parsed.options.gamescopeFilter, 'fsr');
  assert.equal(parsed.options.gamescopeSharpness, '0');
  assert.equal(parsed.options.gamescopeExposeWayland, true);
  assert.equal(parsed.options.gamescopeMangoApp, true);
  assert.equal(parsed.options.gamescopeRt, true);
  assert.equal(parsed.extraArgs, '-dx12');

  const rebuilt = buildLaunchCommand(parsed.options, {
    extraArgs: parsed.extraArgs,
    customPrefixArgs: parsed.customPrefixArgs,
    customGamescopeArgs: parsed.customGamescopeArgs,
  });
  assert.equal(rebuilt, original);
});

test('aliases do Gamescope e valores inválidos são tratados com preservação segura', () => {
  const parsed = parseLaunchCommand(
    'VKD3D_FRAME_RATE=0 gamescope --nested-unfocused-refresh=20 --fsr-sharpness=5 --sharpness 25 -- %command%',
  );
  assert.equal(parsed.options.vkd3dFrameRate, '');
  assert.equal(parsed.customPrefixArgs, 'VKD3D_FRAME_RATE=0');
  assert.equal(parsed.options.gamescopeUnfocusedRefreshRate, '20');
  assert.equal(parsed.options.gamescopeSharpness, '5');
  assert.equal(parsed.customGamescopeArgs, '--sharpness 25');
});

test('round-trip e preservação de chaves extras em PROTON_OPTISCALER_CONFIG com ANR FG', () => {
  const original =
    'PROTON_USE_OPTISCALER=nightly PROTON_OPTISCALER_CONFIG="FrameGen.FGInput=NvngxFG;FrameGen.FGNvngxReplacement=Apex Neural Rendering FG;FrameGen.DisableHudless=false" %command% -dx12';

  const parsed = parseLaunchCommand(original);
  assert.equal(parsed.hasManagedFlags, true);
  assert.equal(parsed.options.protonUseOptiscaler, 'nightly');
  assert.equal(parsed.options.protonUseAnrFg, true);
  assert.equal(parsed.options.optiscalerFgInput, 'NvngxFG');
  assert.equal(parsed.options.optiscalerDisableHudless, 'false');
  assert.equal(parsed.customPrefixArgs, '');
  assert.equal(parsed.extraArgs, '-dx12');

  assert.equal(
    buildLaunchCommand(parsed.options, {
      extraArgs: parsed.extraArgs,
      customPrefixArgs: parsed.customPrefixArgs,
    }),
    original,
  );

  // Chaves extras em PROTON_OPTISCALER_CONFIG vão para optiscalerExtraConfig
  const mixed = parseLaunchCommand(
    'PROTON_USE_OPTISCALER=nightly PROTON_OPTISCALER_CONFIG="Upscalers.Dx12Upscaler=fsr31;FrameGen.DisableHudless=false;FrameGen.FGNvngxReplacement=Apex Neural Rendering FG;FrameGen.FGInput=nvngxfg" %command%',
  );
  assert.equal(mixed.options.protonUseAnrFg, true);
  assert.equal(mixed.options.optiscalerFgInput, 'NvngxFG');
  assert.equal(mixed.options.optiscalerExtraConfig, 'Upscalers.Dx12Upscaler=fsr31');
  assert.equal(mixed.customPrefixArgs, '');

  // Upscaler de apenas 1 API com PROTON_USE_OPTISCALER=1 fica preservado em optiscalerExtraConfig
  const singleApi = parseLaunchCommand(
    'PROTON_USE_OPTISCALER=1 PROTON_OPTISCALER_CONFIG="Upscalers.Dx12Upscaler=fsr31" %command%',
  );
  assert.equal(singleApi.options.protonUseAnrFg, false);
  assert.equal(singleApi.options.protonUseOptiscaler, '1');
  assert.equal(singleApi.options.optiscalerUpscaler, '');
  assert.equal(singleApi.options.optiscalerExtraConfig, 'Upscalers.Dx12Upscaler=fsr31');
  assert.equal(singleApi.customPrefixArgs, '');
});

test('round-trip completo de OptiFG e preservação de PROTON_OPTISCALER_CONFIG órfão', () => {
  const optiFgCmd =
    'PROTON_USE_OPTISCALER=1 PROTON_OPTISCALER_CONFIG="Upscalers.Dx12Upscaler=fsr31;Upscalers.VulkanUpscaler=fsr31;Upscalers.Dx11Upscaler=fsr31;FrameGen.FGInput=Upscaler;FrameGen.FGOutput=FSRFG;FrameGen.Enabled=true;OptiFG.HUDFix=true;Menu.ShowFps=true;Menu.OverlayMenu=false;Spoofing.Dxgi=true" %command% -dx12';
  const parsed = parseLaunchCommand(optiFgCmd);
  assert.equal(parsed.hasManagedFlags, true);
  assert.equal(parsed.options.protonUseOptiscaler, '1');
  assert.equal(parsed.options.optiscalerUpscaler, 'fsr31');
  assert.equal(parsed.options.optiscalerFgInput, 'Upscaler');
  assert.equal(parsed.options.optiscalerFgOutput, 'FSRFG');
  assert.equal(parsed.options.optiscalerFgEnabled, true);
  assert.equal(parsed.options.optiscalerHudFix, true);
  assert.equal(parsed.options.optiscalerShowFps, true);
  assert.equal(parsed.options.optiscalerDisableOverlay, true);
  assert.equal(parsed.options.optiscalerExtraConfig, 'Spoofing.Dxgi=true');
  assert.equal(buildLaunchCommand(parsed.options, { extraArgs: parsed.extraArgs }), optiFgCmd);

  // Sem PROTON_USE_OPTISCALER e sem ANR, não ativa OptiScaler e preserva o token inteiro em customPrefixArgs
  const orphan = parseLaunchCommand(
    'PROTON_OPTISCALER_CONFIG="FrameGen.FGInput=Upscaler;FrameGen.FGOutput=FSRFG" %command%',
  );
  assert.equal(orphan.hasManagedFlags, false);
  assert.equal(orphan.options.protonUseOptiscaler, '');
  assert.equal(orphan.options.optiscalerFgInput, '');
  assert.equal(
    orphan.customPrefixArgs,
    'PROTON_OPTISCALER_CONFIG="FrameGen.FGInput=Upscaler;FrameGen.FGOutput=FSRFG"',
  );
});

test('parseProtonHudToken rejeita tokens desconhecidos sem mutar options e parseGamescopeBlock preserva args inválidos', () => {
  const hudNoLevel = parseLaunchCommand('PROTON_HUD=hide %command%');
  assert.equal(hudNoLevel.options.protonHudLevel, '');
  assert.equal(hudNoLevel.options.protonHudHide, false);
  assert.equal(hudNoLevel.customPrefixArgs, 'PROTON_HUD=hide');

  const hudUnknown = parseLaunchCommand('PROTON_HUD=3,opacity=0.8 %command%');
  assert.equal(hudUnknown.options.protonHudLevel, '');
  assert.equal(hudUnknown.customPrefixArgs, 'PROTON_HUD=3,opacity=0.8');

  const gsInvalid = parseLaunchCommand(
    'gamescope -w 0 -h abc -W 1920 -H 1080 -r bad -- %command%',
  );
  assert.equal(gsInvalid.options.gamescopeInternalWidth, '');
  assert.equal(gsInvalid.options.gamescopeInternalHeight, '');
  assert.equal(gsInvalid.options.gamescopeOutputWidth, '1920');
  assert.equal(gsInvalid.options.gamescopeOutputHeight, '1080');
  assert.equal(gsInvalid.options.gamescopeRefreshRate, '');
  assert.equal(gsInvalid.customGamescopeArgs, '-w 0 -h abc -r bad');

  const invertedOrder = parseLaunchCommand(
    'PROTON_OPTISCALER_CONFIG="FrameGen.FGInput=nvngxfg;FrameGen.FGNvngxReplacement=Apex Neural Rendering FG;FrameGen.DisableHudless=false" PROTON_USE_OPTISCALER=1 %command%',
  );
  assert.equal(invertedOrder.options.protonUseAnrFg, true);
  assert.equal(invertedOrder.options.optiscalerFgInput, 'NvngxFG');
  assert.equal(invertedOrder.options.protonUseOptiscaler, 'nightly');

  const mergedAnr = parseLaunchCommand(
    'PROTON_USE_OPTISCALER=nightly PROTON_OPTISCALER_CONFIG="Upscalers.Dx12Upscaler=fsr31;FrameGen.FGInput=nvngxfg;FrameGen.FGNvngxReplacement=Apex Neural Rendering FG;FrameGen.DisableHudless=false" %command%',
  );
  assert.equal(
    buildLaunchCommand(mergedAnr.options, { customPrefixArgs: mergedAnr.customPrefixArgs }),
    'PROTON_USE_OPTISCALER=nightly PROTON_OPTISCALER_CONFIG="FrameGen.FGInput=NvngxFG;FrameGen.FGNvngxReplacement=Apex Neural Rendering FG;FrameGen.DisableHudless=false;Upscalers.Dx12Upscaler=fsr31" %command%',
  );

  const escapedExtra = parseLaunchCommand(
    'PROTON_OPTISCALER_CONFIG="Upscalers.Dx12Upscaler=$foo;FrameGen.FGInput=nvngxfg;FrameGen.FGNvngxReplacement=Apex Neural Rendering FG;FrameGen.DisableHudless=false" %command%',
  );
  assert.equal(escapedExtra.options.optiscalerExtraConfig, 'Upscalers.Dx12Upscaler=$foo');
  assert.equal(escapedExtra.customPrefixArgs, '');
});
