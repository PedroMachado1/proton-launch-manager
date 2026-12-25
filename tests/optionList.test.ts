import assert from 'node:assert/strict';
import test from 'node:test';
import { OPTION_HELP_BY_LANG, type HelpKey } from '../frontend/domain/catalog';
import {
  countActiveBySection,
  countActiveDescriptors,
  filterOptionDescriptors,
  OPTION_DESCRIPTORS,
} from '../frontend/domain/optionList';
import { createDefaultLaunchOptions } from '../frontend/domain/types';

test('OPTION_DESCRIPTORS cobre todas as 68 chaves de OPTION_HELP_BY_LANG sem duplicatas ou faltas', () => {
  const helpKeys = Object.keys(OPTION_HELP_BY_LANG.en) as HelpKey[];
  const descriptorKeys = OPTION_DESCRIPTORS.map((d) => d.key);

  assert.equal(helpKeys.length, 68);
  assert.equal(descriptorKeys.length, helpKeys.length);
  assert.equal(new Set(descriptorKeys).size, helpKeys.length);

  for (const key of helpKeys) {
    assert.ok(descriptorKeys.includes(key), `Chave ausente em OPTION_DESCRIPTORS: ${key}`);
  }
});

test('filterOptionDescriptors oculta extras na visão global e exibe na visão de jogo', () => {
  const options = createDefaultLaunchOptions();

  const globalAll = filterOptionDescriptors({
    options,
    extraArgs: '-dx11',
    customPrefixArgs: 'FOO=1',
    category: 'all',
    query: '',
    lang: 'en',
    isGlobalView: true,
  });
  assert.equal(
    globalAll.some((item) => item.descriptor.section === 'extras'),
    false,
  );

  const globalExtras = filterOptionDescriptors({
    options,
    extraArgs: '-dx11',
    customPrefixArgs: 'FOO=1',
    category: 'extras',
    query: '',
    lang: 'en',
    isGlobalView: true,
  });
  assert.equal(globalExtras.length, 0);

  const appExtras = filterOptionDescriptors({
    options,
    extraArgs: '-dx11',
    customPrefixArgs: 'FOO=1',
    category: 'extras',
    query: '',
    lang: 'en',
    isGlobalView: false,
  });
  assert.deepEqual(
    appExtras.map((item) => item.descriptor.key),
    ['extraArgs', 'customPrefixArgs'],
  );
  assert.equal(appExtras[0]?.active, true);
  assert.equal(appExtras[1]?.active, true);
});

test('filtragem por categoria retorna os subconjuntos exatos esperados', () => {
  const options = createDefaultLaunchOptions();
  options.protonHudLevel = '3';
  options.gamescopeEnabled = true;
  options.gamescopeFilter = 'fsr';
  options.gamescopeHdrEnabled = true;

  const byCategory = (category: Parameters<typeof filterOptionDescriptors>[0]['category']) =>
    filterOptionDescriptors({
      options,
      category,
      query: '',
      lang: 'en',
      isGlobalView: false,
    }).map((item) => item.descriptor.key);

  const salkim = byCategory('salkim');
  assert.equal(salkim.length, 10);
  assert.ok(salkim.includes('protonUpscalerUpgrade'));
  assert.ok(salkim.includes('protonUpscalerInfo'));
  assert.ok(salkim.includes('protonRadv'));
  assert.ok(salkim.includes('protonHudHide'));
  assert.ok(salkim.includes('protonHudGraphs'));
  assert.ok(salkim.includes('disablePipewire'));

  // Sem OptiScaler ativo: apenas 2 itens visíveis em optiscaler (OptiScaler + ANR FG)
  const optiOff = byCategory('optiscaler');
  assert.equal(optiOff.length, 2);
  assert.ok(optiOff.includes('protonUseOptiscaler'));
  assert.ok(optiOff.includes('protonUseAnrFg'));

  // Com OptiScaler nightly + OptiFG (Upscaler): todos os 11 itens visíveis
  options.protonUseOptiscaler = 'nightly';
  options.optiscalerFgInput = 'Upscaler';
  const optiOn = byCategory('optiscaler');
  assert.equal(optiOn.length, 11);
  assert.ok(optiOn.includes('optiscalerUpscaler'));
  assert.ok(optiOn.includes('optiscalerFgInput'));
  assert.ok(optiOn.includes('optiscalerFgOutput'));
  assert.ok(optiOn.includes('optiscalerFgEnabled'));
  assert.ok(optiOn.includes('optiscalerHudFix'));
  assert.ok(optiOn.includes('optiscalerDisableHudless'));
  assert.ok(optiOn.includes('optiscalerShowFps'));
  assert.ok(optiOn.includes('optiscalerDisableOverlay'));
  assert.ok(optiOn.includes('optiscalerExtraConfig'));

  const proton = byCategory('proton');
  assert.equal(proton.length, 21);
  assert.ok(proton.includes('protonFsr4Upgrade'));
  assert.ok(proton.includes('protonDlssUpgrade'));
  assert.ok(proton.includes('protonHideNvidiaGpu'));
  assert.ok(proton.includes('protonLog'));

  const performance = byCategory('performance');
  assert.equal(performance.length, 6);
  assert.deepEqual(performance, [
    'gamemode',
    'mangohud',
    'obsVkCapture',
    'unlimitedShaderCache',
    'dxvkFrameRate',
    'vkd3dFrameRate',
  ]);

  const gamescope = byCategory('gamescope');
  assert.equal(gamescope.length, 17);

  const mods = byCategory('mods');
  assert.deepEqual(mods, ['wineDllOverrides']);

  const extras = byCategory('extras');
  assert.deepEqual(extras, ['extraArgs', 'customPrefixArgs']);

  const all = byCategory('all');
  assert.equal(all.length, 68);
});

test('busca multi-termo funciona sem diferenciar maiúsculas em título, flag, descrição e seção (en e pt-BR)', () => {
  const options = createDefaultLaunchOptions();
  options.gamescopeEnabled = true;

  const byFlag = filterOptionDescriptors({
    options,
    category: 'all',
    query: 'PROTON_HUD',
    lang: 'en',
    isGlobalView: false,
  });
  assert.equal(byFlag[0]?.descriptor.key, 'protonHudLevel');

  const byGamemode = filterOptionDescriptors({
    options,
    category: 'all',
    query: 'gamemoderun',
    lang: 'en',
    isGlobalView: false,
  });
  assert.deepEqual(
    byGamemode.map((i) => i.descriptor.key),
    ['gamemode'],
  );

  const byAdaptiveSync = filterOptionDescriptors({
    options,
    category: 'all',
    query: '--adaptive-sync',
    lang: 'en',
    isGlobalView: false,
  });
  assert.deepEqual(
    byAdaptiveSync.map((i) => i.descriptor.key),
    ['gamescopeAdaptiveSync'],
  );

  const byDll = filterOptionDescriptors({
    options,
    category: 'all',
    query: 'winedlloverrides',
    lang: 'pt-BR',
    isGlobalView: false,
  });
  assert.deepEqual(
    byDll.map((i) => i.descriptor.key),
    ['wineDllOverrides'],
  );

  const multiTokenPt = filterOptionDescriptors({
    options,
    category: 'all',
    query: 'latência dxvk',
    lang: 'pt-BR',
    isGlobalView: false,
  });
  assert.ok(multiTokenPt.some((i) => i.descriptor.key === 'protonDxvkLowLatency'));

  const bySectionName = filterOptionDescriptors({
    options,
    category: 'all',
    query: 'performance',
    lang: 'en',
    isGlobalView: false,
  });
  assert.ok(bySectionName.some((i) => i.descriptor.key === 'gamemode'));
  assert.ok(bySectionName.some((i) => i.descriptor.key === 'dxvkFrameRate'));
});

test('visibilidade condicional para sub-opções de HUD, Sharpness, HDR ITM e Gamescope desativado', () => {
  const options = createDefaultLaunchOptions();

  // HUD fechado oculta sub-opções
  let salkimKeys = filterOptionDescriptors({
    options,
    category: 'salkim',
    query: '',
    lang: 'en',
    isGlobalView: false,
  }).map((i) => i.descriptor.key);
  assert.equal(salkimKeys.includes('protonHudHide'), false);
  assert.equal(salkimKeys.includes('protonHudGraphs'), false);

  // HUD aberto mostra sub-opções
  options.protonHudLevel = '2';
  salkimKeys = filterOptionDescriptors({
    options,
    category: 'salkim',
    query: '',
    lang: 'en',
    isGlobalView: false,
  }).map((i) => i.descriptor.key);
  assert.ok(salkimKeys.includes('protonHudHide'));
  assert.ok(salkimKeys.includes('protonHudGraphs'));

  // Gamescope desativado e busca vazia -> mostra apenas gamescopeEnabled
  let gs = filterOptionDescriptors({
    options,
    category: 'gamescope',
    query: '',
    lang: 'en',
    isGlobalView: false,
  });
  assert.deepEqual(
    gs.map((i) => i.descriptor.key),
    ['gamescopeEnabled'],
  );

  // Gamescope desativado e busca por sub-opção -> inclui gamescopeEnabled primeiro + sub-opção travada
  gs = filterOptionDescriptors({
    options,
    category: 'all',
    query: '--adaptive-sync',
    lang: 'en',
    isGlobalView: false,
  });
  assert.deepEqual(
    gs.map((i) => ({ key: i.descriptor.key, locked: i.lockedByGamescope })),
    [
      { key: 'gamescopeEnabled', locked: false },
      { key: 'gamescopeAdaptiveSync', locked: true },
    ],
  );

  // Sharpness e HDR ITM condicionais quando Gamescope está ativo
  options.gamescopeEnabled = true;
  let gsKeys = filterOptionDescriptors({
    options,
    category: 'gamescope',
    query: '',
    lang: 'en',
    isGlobalView: false,
  }).map((i) => i.descriptor.key);
  assert.equal(gsKeys.includes('gamescopeSharpness'), false);
  assert.equal(gsKeys.includes('gamescopeHdrItmEnable'), false);

  options.gamescopeFilter = 'fsr';
  options.gamescopeHdrEnabled = true;
  gsKeys = filterOptionDescriptors({
    options,
    category: 'gamescope',
    query: '',
    lang: 'en',
    isGlobalView: false,
  }).map((i) => i.descriptor.key);
  assert.ok(gsKeys.includes('gamescopeSharpness'));
  assert.ok(gsKeys.includes('gamescopeHdrItmEnable'));

  // Sharpness preenchida manualmente continua visível mesmo sem filtro fsr/nis
  options.gamescopeFilter = '';
  options.gamescopeSharpness = '0';
  gsKeys = filterOptionDescriptors({
    options,
    category: 'gamescope',
    query: '',
    lang: 'en',
    isGlobalView: false,
  }).map((i) => i.descriptor.key);
  assert.ok(gsKeys.includes('gamescopeSharpness'));
});

test('categoria active e countActiveDescriptors detectam corretamente todos os tipos de controle', () => {
  const options = createDefaultLaunchOptions();
  options.protonRadv = true; // boolean
  options.protonUseOptiscaler = 'nightly'; // dropdown
  options.waylandPrimaryMonitor = 'DP-1'; // text
  options.dxvkFrameRate = '144'; // numeric fps
  options.gamescopeEnabled = true; // gamescope root
  options.gamescopeInternalWidth = '2560'; // resolution
  options.gamescopeInternalHeight = '1440';
  options.gamescopeRefreshRate = '165'; // numeric Hz
  options.gamescopeSharpness = '0'; // bounded 0..20 (0 é ativo!)
  options.wineDllOverrides = 'dinput8=n,b'; // text + presets

  const activeItems = filterOptionDescriptors({
    options,
    extraArgs: '-dx12',
    customPrefixArgs: 'RADV_PERFTEST=gpl',
    category: 'active',
    query: '',
    lang: 'en',
    isGlobalView: false,
  });

  const activeKeys = activeItems.map((i) => i.descriptor.key);
  assert.deepEqual(activeKeys, [
    'protonRadv',
    'waylandPrimaryMonitor',
    'protonUseOptiscaler',
    'dxvkFrameRate',
    'gamescopeEnabled',
    'gamescopeInternalResolution',
    'gamescopeRefreshRate',
    'gamescopeSharpness',
    'wineDllOverrides',
    'extraArgs',
    'customPrefixArgs',
  ]);

  assert.equal(countActiveDescriptors(options, '-dx12', 'RADV_PERFTEST=gpl', false), 11);
  assert.equal(countActiveDescriptors(options, '-dx12', 'RADV_PERFTEST=gpl', true), 9);

  // Se gamescopeEnabled for desligado, sub-opções não devem contar como ativas
  options.gamescopeEnabled = false;
  const activeNoGs = filterOptionDescriptors({
    options,
    extraArgs: '',
    customPrefixArgs: '',
    category: 'active',
    query: '',
    lang: 'en',
    isGlobalView: false,
  });
  assert.deepEqual(
    activeNoGs.map((i) => i.descriptor.key),
    [
      'protonRadv',
      'waylandPrimaryMonitor',
      'protonUseOptiscaler',
      'dxvkFrameRate',
      'wineDllOverrides',
    ],
  );
  assert.equal(countActiveDescriptors(options, '', '', false), 5);
});

test('countActiveBySection calcula contagens por seção compatíveis com countActiveDescriptors', () => {
  const options = createDefaultLaunchOptions();
  options.protonUpscalerUpgrade = true;
  options.protonHudLevel = '2';
  options.protonHudHide = true; // sub-opção ativa quando HUD está ativo
  options.protonFsr4Upgrade = true;
  options.gamemode = true;
  options.dxvkFrameRate = '120';
  options.gamescopeEnabled = true;
  options.gamescopeAdaptiveSync = true;
  options.gamescopeRefreshRate = '144';
  options.wineDllOverrides = 'dinput8=n,b';

  const appCounts = countActiveBySection(options, '-dx11', 'FOO=1', false);
  assert.deepEqual(appCounts, {
    salkim: 3,
    optiscaler: 0,
    proton: 1,
    performance: 2,
    gamescope: 3,
    mods: 1,
    extras: 2,
  });
  const appSum = Object.values(appCounts).reduce((sum, n) => sum + n, 0);
  assert.equal(appSum, countActiveDescriptors(options, '-dx11', 'FOO=1', false));

  const globalCounts = countActiveBySection(options, '-dx11', 'FOO=1', true);
  assert.deepEqual(globalCounts, {
    salkim: 3,
    optiscaler: 0,
    proton: 1,
    performance: 2,
    gamescope: 3,
    mods: 1,
    extras: 0,
  });
  const globalSum = Object.values(globalCounts).reduce((sum, n) => sum + n, 0);
  assert.equal(globalSum, countActiveDescriptors(options, '-dx11', 'FOO=1', true));

  // Quando gamescopeEnabled é false, gamescope deve zerar mesmo com sub-campos preenchidos
  options.gamescopeEnabled = false;
  const noGsCounts = countActiveBySection(options, '', '', false);
  assert.equal(noGsCounts.gamescope, 0);
});

test('visibilidade condicional e busca travada para sub-opções do OptiScaler', () => {
  const options = createDefaultLaunchOptions();

  // OptiScaler desligado: busca por ShowFps exibe protonUseOptiscaler acima da sub-opção travada
  const searchLocked = filterOptionDescriptors({
    options,
    category: 'all',
    query: 'ShowFps',
    lang: 'en',
    isGlobalView: false,
  });
  assert.deepEqual(
    searchLocked.map((i) => ({ key: i.descriptor.key, locked: i.lockedByOptiscaler })),
    [
      { key: 'protonUseOptiscaler', locked: false },
      { key: 'optiscalerShowFps', locked: true },
    ],
  );

  // Busca por OptiFG também traz o root antes de optiscalerHudFix / optiscalerFgInput
  const searchOptiFg = filterOptionDescriptors({
    options,
    category: 'all',
    query: 'OptiFG',
    lang: 'en',
    isGlobalView: false,
  });
  assert.equal(searchOptiFg[0]?.descriptor.key, 'protonUseOptiscaler');
  assert.equal(searchOptiFg[0]?.lockedByOptiscaler, false);
  assert.ok(searchOptiFg.some((i) => i.descriptor.key === 'optiscalerFgInput' && i.lockedByOptiscaler));

  // Com OptiScaler ativo e FGInput=NvngxFG: esconde Output, Enabled e HUDfix; mantém DisableHudless
  options.protonUseOptiscaler = 'nightly';
  options.optiscalerFgInput = 'NvngxFG';
  let optiKeys = filterOptionDescriptors({
    options,
    category: 'optiscaler',
    query: '',
    lang: 'en',
    isGlobalView: false,
  }).map((i) => i.descriptor.key);
  assert.equal(optiKeys.includes('optiscalerFgOutput'), false);
  assert.equal(optiKeys.includes('optiscalerFgEnabled'), false);
  assert.equal(optiKeys.includes('optiscalerHudFix'), false);
  assert.equal(optiKeys.includes('optiscalerDisableHudless'), true);

  // Com FGInput=DLSSG: mostra Output e Enabled; esconde HUDfix
  options.optiscalerFgInput = 'DLSSG';
  optiKeys = filterOptionDescriptors({
    options,
    category: 'optiscaler',
    query: '',
    lang: 'en',
    isGlobalView: false,
  }).map((i) => i.descriptor.key);
  assert.equal(optiKeys.includes('optiscalerFgOutput'), true);
  assert.equal(optiKeys.includes('optiscalerFgEnabled'), true);
  assert.equal(optiKeys.includes('optiscalerHudFix'), false);
  assert.equal(optiKeys.includes('optiscalerDisableHudless'), true);

  // Sub-opções não contam como ativas quando OptiScaler está desligado
  options.protonUseOptiscaler = '';
  options.optiscalerShowFps = true;
  options.optiscalerFgInput = 'Upscaler';
  options.optiscalerHudFix = true;
  const countsOff = countActiveBySection(options, '', '', false);
  assert.equal(countsOff.optiscaler, 0);
});
