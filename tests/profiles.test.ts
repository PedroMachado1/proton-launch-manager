import assert from 'node:assert/strict';
import test from 'node:test';
import { OPTION_HELP } from '../frontend/domain/catalog';
import {
  getGlobalBoundAppIds,
  isAppIndicatorActive,
  normalizeProfilesStore,
  resolveEffectiveCommandForApp,
} from '../frontend/domain/profiles';
import {
  createDefaultLaunchOptions,
  createDefaultProfilesStore,
} from '../frontend/domain/types';

test('resolveEffectiveCommandForApp respeita os modos global, custom e disabled', () => {
  const store = createDefaultProfilesStore();
  store.global.protonUpscalerUpgrade = true;
  store.global.gamemode = true;

  const customOpts = createDefaultLaunchOptions();
  customOpts.protonFsr4Upgrade = true;

  store.apps['100'] = {
    mode: 'global',
    options: createDefaultLaunchOptions(),
    extraArgs: '-dx11',
  };
  store.apps['200'] = {
    mode: 'custom',
    options: customOpts,
    extraArgs: '-dx12',
  };
  store.apps['300'] = {
    mode: 'disabled',
    options: customOpts,
    extraArgs: '-novid',
  };

  assert.equal(
    resolveEffectiveCommandForApp(store, 100),
    'PROTON_UPSCALER_UPGRADE=1 gamemoderun %command% -dx11',
  );
  assert.equal(
    resolveEffectiveCommandForApp(store, 200),
    'PROTON_FSR4_UPGRADE=1 %command% -dx12',
  );
  assert.equal(resolveEffectiveCommandForApp(store, 300), '-novid');
  assert.deepEqual(getGlobalBoundAppIds(store), ['100']);
});

test('isAppIndicatorActive reflete estado global, custom e disabled corretamente', () => {
  const store = createDefaultProfilesStore();
  assert.equal(isAppIndicatorActive(store, 999), false);

  store.global.gamemode = true;
  assert.equal(isAppIndicatorActive(store, 999), true);

  store.apps['999'] = {
    mode: 'disabled',
    options: createDefaultLaunchOptions(),
    extraArgs: '-dx11',
  };
  assert.equal(isAppIndicatorActive(store, 999), false);

  store.apps['555'] = {
    mode: 'custom',
    options: createDefaultLaunchOptions(),
    extraArgs: '',
  };
  assert.equal(isAppIndicatorActive(store, 555), false);

  store.apps['555'].options.protonRadv = true;
  assert.equal(isAppIndicatorActive(store, 555), true);
});

test('normalizeProfilesStore trata apps vazio serializado como array pelo Lua cjson', () => {
  const normalized = normalizeProfilesStore({
    version: 1,
    global: {
      protonUpscalerUpgrade: true,
      disableWayland: true,
      enableWayland: true,
    },
    apps: [],
  });

  assert.equal(normalized.version, 1);
  assert.equal(normalized.global.protonUpscalerUpgrade, true);
  assert.equal(normalized.global.disableWayland, true);
  assert.equal(normalized.global.enableWayland, false);
  assert.deepEqual(normalized.apps, {});
});

test('todas as entradas do catálogo de ajuda ? possuem explicação completa em Português', () => {
  const keys = Object.keys(OPTION_HELP) as Array<keyof typeof OPTION_HELP>;
  assert.ok(keys.length >= 34);

  for (const key of keys) {
    const entry = OPTION_HELP[key];
    assert.ok(entry.title.trim().length > 0, `Falta title em ${key}`);
    assert.ok(entry.whatItDoes.trim().length > 15, `Falta whatItDoes em ${key}`);
    assert.ok(entry.flag.trim().length > 0, `Falta flag em ${key}`);
    assert.ok(entry.whenToUse.trim().length > 10, `Falta whenToUse em ${key}`);
  }
});
