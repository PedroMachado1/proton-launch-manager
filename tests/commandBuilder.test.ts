import assert from 'node:assert/strict';
import test from 'node:test';
import {
  detectOptiscalerQuickPreset,
  getOptiscalerQuickPresets,
} from '../frontend/domain/catalog';
import {
  buildLaunchCommand,
  countActiveOptionsBySection,
  hasAnyActiveOption,
  hasDllOverridePreset,
  sumSectionCounts,
  toggleDllOverridePreset,
} from '../frontend/domain/commandBuilder';
import { createDefaultLaunchOptions } from '../frontend/domain/types';

test('gera exatamente o caso de uso real da Seção 5.2', () => {
  const opts = createDefaultLaunchOptions();
  opts.protonUpscalerUpgrade = true;
  opts.protonHudLevel = '3';
  opts.gamemode = true;
  opts.gamescopeEnabled = true;
  opts.gamescopeInternalWidth = '2560';
  opts.gamescopeInternalHeight = '1440';
  opts.gamescopeOutputWidth = '1920';
  opts.gamescopeOutputHeight = '1080';
  opts.gamescopeRefreshRate = '180';
  opts.gamescopeDisplayMode = 'fullscreen';
  opts.gamescopeAdaptiveSync = true;
  opts.gamescopeImmediateFlips = true;

  const actual = buildLaunchCommand(opts);
  const expected =
    'PROTON_UPSCALER_UPGRADE=1 PROTON_HUD=3 gamemoderun gamescope -w 2560 -h 1440 -W 1920 -H 1080 -r 180 -f --adaptive-sync --immediate-flips -- %command%';

  assert.equal(actual, expected);
});

test('gera todas as opções da Seção A (Proton Wineland / Salkim)', () => {
  const opts = createDefaultLaunchOptions();
  opts.protonUpscalerUpgrade = true;
  opts.protonUpscalerInfo = true;
  opts.protonRadv = true;
  opts.protonHudLevel = '4';
  opts.protonHudHide = true;
  opts.protonHudGraphs = true;
  opts.protonUseOptiscaler = 'nightly';
  opts.protonDxvkLowLatency = true;
  opts.waylandPrimaryMonitor = 'DP-1';
  opts.disableWayland = true;
  opts.disablePipewire = true;

  const cmd = buildLaunchCommand(opts);
  assert.equal(
    cmd,
    'PROTON_UPSCALER_UPGRADE=1 PROTON_UPSCALER_INFO=1 PROTON_RADV=1 PROTON_HUD=4,hide,fps.graph,latency.queue.graph,latency.display.graph PROTON_USE_OPTISCALER=nightly PROTON_DXVK_LOWLATENCY=1 WAYLANDDRV_PRIMARY_MONITOR=DP-1 PROTON_ENABLE_WAYLAND=0 PROTON_USE_PIPEWIRE=0 %command%',
  );
});

test('não emite PROTON_HUD se apenas hide/graphs estiverem marcados sem nível', () => {
  const opts = createDefaultLaunchOptions();
  opts.protonHudLevel = '';
  opts.protonHudHide = true;
  opts.protonHudGraphs = true;

  assert.equal(buildLaunchCommand(opts), '');
  assert.equal(hasAnyActiveOption(opts), false);
});

test('gera todas as opções da Seção B (GE-Proton / Oficial)', () => {
  const opts = createDefaultLaunchOptions();
  opts.protonFsr4Upgrade = true;
  opts.protonMlfgUpgrade = true;
  opts.enableWayland = true;
  opts.enableHdr = true;
  opts.useNtsync = true;
  opts.noEsync = true;
  opts.noFsync = true;
  opts.protonLog = true;

  const cmd = buildLaunchCommand(opts);
  assert.equal(
    cmd,
    'PROTON_ENABLE_WAYLAND=1 PROTON_FSR4_UPGRADE=1 PROTON_MLFG_UPGRADE=1 PROTON_ENABLE_HDR=1 PROTON_USE_NTSYNC=1 PROTON_NO_ESYNC=1 PROTON_NO_FSYNC=1 PROTON_LOG=1 %command%',
  );
});

test('gera opções da Seção C (Performance e Wrappers) respeitando ordem', () => {
  const opts = createDefaultLaunchOptions();
  opts.gamemode = true;
  opts.mangohud = true;
  opts.obsVkCapture = true;
  opts.dxvkFrameRate = '175';
  opts.vkd3dFrameRate = '120';
  opts.unlimitedShaderCache = true;

  const cmd = buildLaunchCommand(opts, {
    customPrefixArgs: 'MANGOHUD_CONFIG=fps_limit=60',
    extraArgs: '-dx12 +fps_max 0',
  });

  assert.equal(
    cmd,
    'DXVK_FRAME_RATE=175 VKD3D_FRAME_RATE=120 OBS_VKCAPTURE=1 __GL_SHADER_DISK_CACHE_SKIP_CLEANUP=1 MESA_SHADER_CACHE_MAX_SIZE=12G MANGOHUD_CONFIG=fps_limit=60 gamemoderun mangohud %command% -dx12 +fps_max 0',
  );
});

test('gera todas as flags do Gamescope e ignora-as quando gamescopeEnabled=false', () => {
  const opts = createDefaultLaunchOptions();
  opts.gamescopeEnabled = true;
  opts.gamescopeInternalWidth = '1920';
  opts.gamescopeInternalHeight = '1080';
  opts.gamescopeOutputWidth = '3840';
  opts.gamescopeOutputHeight = '2160';
  opts.gamescopeRefreshRate = '144';
  opts.gamescopeDisplayMode = 'borderless';
  opts.gamescopeAdaptiveSync = true;
  opts.gamescopeImmediateFlips = true;
  opts.gamescopeHdrEnabled = true;
  opts.gamescopeFilter = 'fsr';
  opts.gamescopeForceGrabCursor = true;

  assert.equal(
    buildLaunchCommand(opts, { extraArgs: '-fullscreen' }),
    'gamescope -w 1920 -h 1080 -W 3840 -H 2160 -r 144 -b --adaptive-sync --immediate-flips --hdr-enabled -F fsr --force-grab-cursor -- %command% -fullscreen',
  );

  opts.gamescopeEnabled = false;
  assert.equal(buildLaunchCommand(opts, { extraArgs: '-fullscreen' }), '-fullscreen');
});

test('casos de borda: vazio, apenas extraArgs, prioridade disableWayland e sanitização', () => {
  const opts = createDefaultLaunchOptions();
  assert.equal(buildLaunchCommand(opts), '');
  assert.equal(buildLaunchCommand(opts, { extraArgs: '  -dx11  ' }), '-dx11');

  opts.enableWayland = true;
  opts.disableWayland = true;
  opts.waylandPrimaryMonitor = 'DP 1\nHDMI';
  opts.dxvkFrameRate = '0';

  const cmd = buildLaunchCommand(opts);
  assert.equal(cmd, 'WAYLANDDRV_PRIMARY_MONITOR="DP 1 HDMI" PROTON_ENABLE_WAYLAND=0 %command%');

  const counts = countActiveOptionsBySection(opts);
  assert.equal(counts.salkim, 2);
  assert.equal(counts.performance, 0);
});

test('gera novas opções da Seção B (NVIDIA, RDNA 3, XeSS, HDR, WOW64, WINEDLLOVERRIDES, Fallbacks)', () => {
  const opts = createDefaultLaunchOptions();
  opts.protonFsr4Upgrade = true;
  opts.protonFsr4Rdna3Upgrade = true;
  opts.protonXessUpgrade = true;
  opts.protonEnableNvapi = true;
  opts.protonDlssUpgrade = true;
  opts.protonEnableNgxUpdater = true;
  opts.protonDlssIndicator = true;
  opts.protonHideNvidiaGpu = true;
  opts.dxvkHdr = true;
  opts.enableHdrWsi = true;
  opts.protonUseWow64 = true;
  opts.protonLocalShaderCache = true;
  opts.wineDllOverrides = 'dinput8=n,b;version=n,b';
  opts.protonUseWined3d = true;
  opts.protonNoD3d11 = true;

  const cmd = buildLaunchCommand(opts);
  assert.equal(
    cmd,
    'PROTON_FSR4_RDNA3_UPGRADE=1 PROTON_XESS_UPGRADE=1 PROTON_ENABLE_NVAPI=1 PROTON_DLSS_UPGRADE=1 PROTON_ENABLE_NGX_UPDATER=1 PROTON_DLSS_INDICATOR=1 PROTON_HIDE_NVIDIA_GPU=1 DXVK_HDR=1 ENABLE_HDR_WSI=1 PROTON_USE_WOW64=1 PROTON_LOCAL_SHADER_CACHE=1 WINEDLLOVERRIDES="dinput8=n,b;version=n,b" PROTON_USE_WINED3D=1 PROTON_NO_D3D11=1 %command%',
  );

  const counts = countActiveOptionsBySection(opts);
  assert.equal(counts.optiscaler, 0);
  assert.equal(counts.proton, 13);
  assert.equal(counts.mods, 1);
  assert.equal(sumSectionCounts(counts), 14);
});

test('countActiveOptionsBySection conta wineDllOverrides na seção mods e reflete em sumSectionCounts/hasAnyActiveOption', () => {
  const opts = createDefaultLaunchOptions();
  opts.wineDllOverrides = '   ';

  let counts = countActiveOptionsBySection(opts);
  assert.equal(counts.mods, 0);
  assert.equal(sumSectionCounts(counts), 0);
  assert.equal(hasAnyActiveOption(opts), false);

  opts.wineDllOverrides = 'dinput8=n,b;dxgi=n,b';
  counts = countActiveOptionsBySection(opts);
  assert.equal(counts.mods, 1);
  assert.equal(counts.proton, 0);
  assert.equal(sumSectionCounts(counts), 1);
  assert.equal(hasAnyActiveOption(opts), true);
});

test('helpers hasDllOverridePreset e toggleDllOverridePreset manipulam presets sem destruir overrides customizados', () => {
  let value = toggleDllOverridePreset('', 'dinput8=n,b');
  assert.equal(value, 'dinput8=n,b');
  assert.equal(hasDllOverridePreset(value, 'dinput8=n,b'), true);

  value = toggleDllOverridePreset('custom=n;' + value, 'version=n,b');
  assert.equal(value, 'custom=n;dinput8=n,b;version=n,b');
  assert.equal(hasDllOverridePreset(value, 'DINPUT8=N,B'), true);

  value = toggleDllOverridePreset(value, 'dinput8=n,b');
  assert.equal(value, 'custom=n;version=n,b');
  assert.equal(hasDllOverridePreset(value, 'dinput8=n,b'), false);
});

test('gera novas flags do Gamescope incluindo sharpness 0..20, -o, Wayland, MangoApp e --rt', () => {
  const opts = createDefaultLaunchOptions();
  opts.gamescopeEnabled = true;
  opts.gamescopeUnfocusedRefreshRate = '30';
  opts.gamescopeForceWindowsFullscreen = true;
  opts.gamescopeHdrEnabled = true;
  opts.gamescopeHdrItmEnable = true;
  opts.gamescopeFilter = 'fsr';
  opts.gamescopeSharpness = '0';
  opts.gamescopeExposeWayland = true;
  opts.gamescopeMangoApp = true;
  opts.gamescopeRt = true;

  assert.equal(
    buildLaunchCommand(opts),
    'gamescope -o 30 --force-windows-fullscreen --hdr-enabled --hdr-itm-enable -F fsr --sharpness 0 --expose-wayland --mangoapp --rt -- %command%',
  );

  opts.gamescopeSharpness = '20';
  assert.equal(
    buildLaunchCommand(opts),
    'gamescope -o 30 --force-windows-fullscreen --hdr-enabled --hdr-itm-enable -F fsr --sharpness 20 --expose-wayland --mangoapp --rt -- %command%',
  );

  opts.gamescopeSharpness = '25';
  assert.equal(
    buildLaunchCommand(opts),
    'gamescope -o 30 --force-windows-fullscreen --hdr-enabled --hdr-itm-enable -F fsr --expose-wayland --mangoapp --rt -- %command%',
  );
});

test('ANR FG força PROTON_USE_OPTISCALER=nightly e emite PROTON_OPTISCALER_CONFIG correto', () => {
  const opts = createDefaultLaunchOptions();
  opts.protonUseAnrFg = true;

  assert.equal(
    buildLaunchCommand(opts),
    'PROTON_USE_OPTISCALER=nightly PROTON_OPTISCALER_CONFIG="FrameGen.FGInput=NvngxFG;FrameGen.FGNvngxReplacement=Apex Neural Rendering FG;FrameGen.DisableHudless=false" %command%',
  );

  // Mesmo se protonUseOptiscaler estiver como '1', ANR força nightly
  opts.protonUseOptiscaler = '1';
  assert.equal(
    buildLaunchCommand(opts),
    'PROTON_USE_OPTISCALER=nightly PROTON_OPTISCALER_CONFIG="FrameGen.FGInput=NvngxFG;FrameGen.FGNvngxReplacement=Apex Neural Rendering FG;FrameGen.DisableHudless=false" %command%',
  );

  const counts = countActiveOptionsBySection(opts);
  assert.equal(counts.optiscaler, 2);
  assert.equal(counts.salkim, 0);
});

test('ANR FG mescla PROTON_OPTISCALER_CONFIG extra sem duplicar variável e escapa $ e crase', () => {
  const opts = createDefaultLaunchOptions();
  opts.protonUseAnrFg = true;

  const merged = buildLaunchCommand(opts, {
    customPrefixArgs:
      'FOO=1 PROTON_OPTISCALER_CONFIG="Upscalers.Dx12Upscaler=fsr31;FrameGen.FGInput=old"',
  });
  assert.equal(
    merged,
    'PROTON_USE_OPTISCALER=nightly PROTON_OPTISCALER_CONFIG="FrameGen.FGInput=NvngxFG;FrameGen.FGNvngxReplacement=Apex Neural Rendering FG;FrameGen.DisableHudless=false;Upscalers.Dx12Upscaler=fsr31" FOO=1 %command%',
  );

  opts.protonUseAnrFg = false;
  opts.waylandPrimaryMonitor = 'DP-$1`id`';
  assert.equal(
    buildLaunchCommand(opts),
    'WAYLANDDRV_PRIMARY_MONITOR="DP-\\$1\\`id\\`" %command%',
  );
});

test('cenário Death Stranding (OptiFG + FSRFG + Enabled + HUDfix + fsr31 + ShowFps) e ANR + OptiFG + DLSSG', () => {
  const ds = createDefaultLaunchOptions();
  ds.protonUseOptiscaler = '1';
  ds.optiscalerUpscaler = 'fsr31';
  ds.optiscalerFgInput = 'Upscaler';
  ds.optiscalerFgOutput = 'FSRFG';
  ds.optiscalerFgEnabled = true;
  ds.optiscalerHudFix = true;
  ds.optiscalerShowFps = true;

  assert.equal(
    buildLaunchCommand(ds),
    'PROTON_USE_OPTISCALER=1 PROTON_OPTISCALER_CONFIG="Upscalers.Dx12Upscaler=fsr31;Upscalers.VulkanUpscaler=fsr31;Upscalers.Dx11Upscaler=fsr31;FrameGen.FGInput=Upscaler;FrameGen.FGOutput=FSRFG;FrameGen.Enabled=true;OptiFG.HUDFix=true;Menu.ShowFps=true" %command%',
  );

  const counts = countActiveOptionsBySection(ds);
  assert.equal(counts.optiscaler, 7);

  // ANR FG combinado com Upscaler + DLSSG + Enabled
  ds.protonUseAnrFg = true;
  ds.optiscalerFgOutput = 'DLSSG';
  assert.equal(
    buildLaunchCommand(ds),
    'PROTON_USE_OPTISCALER=nightly PROTON_OPTISCALER_CONFIG="Upscalers.Dx12Upscaler=fsr31;Upscalers.VulkanUpscaler=fsr31;Upscalers.Dx11Upscaler=fsr31;FrameGen.FGInput=Upscaler;FrameGen.FGOutput=DLSSG;FrameGen.FGNvngxReplacement=Apex Neural Rendering FG;FrameGen.Enabled=true;OptiFG.HUDFix=true;Menu.ShowFps=true" %command%',
  );
});

test('auto-promoção para nightly, sub-opções ignoradas quando desligado e deduplicação de optiscalerExtraConfig', () => {
  const opts = createDefaultLaunchOptions();
  opts.optiscalerUpscaler = 'fsr31';
  opts.optiscalerFgInput = 'Upscaler';
  opts.optiscalerFgOutput = 'FSRFG';
  opts.optiscalerShowFps = true;
  opts.optiscalerExtraConfig = 'Spoofing.Dxgi=true';
  assert.equal(buildLaunchCommand(opts), '');
  assert.equal(countActiveOptionsBySection(opts).optiscaler, 0);

  // NvngxFG / XeFG input / DLSSG output promovem protonUseOptiscaler='1' para nightly
  opts.protonUseOptiscaler = '1';
  opts.optiscalerFgInput = 'NvngxFG';
  assert.ok(buildLaunchCommand(opts).startsWith('PROTON_USE_OPTISCALER=nightly '));

  opts.optiscalerFgInput = 'XeFG';
  assert.ok(buildLaunchCommand(opts).startsWith('PROTON_USE_OPTISCALER=nightly '));

  opts.optiscalerFgInput = 'Upscaler';
  opts.optiscalerFgOutput = 'DLSSG';
  assert.ok(buildLaunchCommand(opts).startsWith('PROTON_USE_OPTISCALER=nightly '));

  // optiscalerExtraConfig deduplica chaves já emitidas e mescla com customPrefixArgs
  opts.optiscalerFgOutput = 'FSRFG';
  opts.optiscalerExtraConfig = 'Menu.ShowFps=false;Spoofing.Dxgi=true';
  const merged = buildLaunchCommand(opts, {
    customPrefixArgs: 'PROTON_OPTISCALER_CONFIG="Spoofing.Dxgi=false;Framerate.FramerateLimit=120"',
  });
  assert.equal(
    merged,
    'PROTON_USE_OPTISCALER=1 PROTON_OPTISCALER_CONFIG="Upscalers.Dx12Upscaler=fsr31;Upscalers.VulkanUpscaler=fsr31;Upscalers.Dx11Upscaler=fsr31;FrameGen.FGInput=Upscaler;FrameGen.FGOutput=FSRFG;Menu.ShowFps=true;Spoofing.Dxgi=true;Framerate.FramerateLimit=120" %command%',
  );
});

test('presets rápidos do OptiScaler aplicam e detectam os 5 cenários e custom', () => {
  const presetsPt = getOptiscalerQuickPresets('pt-BR');
  assert.deepEqual(
    presetsPt.map((p) => p.id),
    ['off', 'fsr-only', 'optifg-fsr', 'optifg-xefg', 'anr-dlssg'],
  );

  for (const preset of presetsPt) {
    const opts = { ...createDefaultLaunchOptions(), ...preset.patch };
    assert.equal(detectOptiscalerQuickPreset(opts), preset.id, `Preset mismatch: ${preset.id}`);
  }

  const customOpts = {
    ...createDefaultLaunchOptions(),
    protonUseOptiscaler: 'nightly' as const,
    optiscalerUpscaler: 'xess' as const,
    optiscalerFgInput: 'Upscaler' as const,
    optiscalerFgOutput: 'FSRFG' as const,
    optiscalerFgEnabled: true,
    optiscalerHudFix: false,
  };
  assert.equal(detectOptiscalerQuickPreset(customOpts), 'custom');
});
