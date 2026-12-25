import assert from 'node:assert/strict';
import test from 'node:test';
import {
  OPTION_HELP,
  OPTION_HELP_BY_LANG,
  SECTIONS_META_BY_LANG,
} from '../frontend/domain/catalog';
import { getUiStrings } from '../frontend/domain/i18n';
import {
  getGlobalBoundAppIds,
  isAppIndicatorActive,
  normalizeLanguage,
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

  store.apps['777'] = {
    mode: 'custom',
    options: createDefaultLaunchOptions(),
    extraArgs: '',
  };
  store.apps['777'].options.wineDllOverrides = 'dinput8=n,b';
  assert.equal(isAppIndicatorActive(store, 777), true);
});

test('normalizeProfilesStore trata apps vazio serializado como array pelo Lua cjson e define en como padrão', () => {
  const normalized = normalizeProfilesStore({
    version: 1,
    global: {
      protonUpscalerUpgrade: true,
      disableWayland: true,
      enableWayland: true,
      protonFsr4Rdna3Upgrade: true,
      protonFsr4Upgrade: true,
      protonUseAnrFg: true,
      protonUseOptiscaler: '1',
    },
    apps: [],
  });

  assert.equal(normalized.version, 1);
  assert.equal(normalized.language, 'en');
  assert.equal(normalized.global.protonUpscalerUpgrade, true);
  assert.equal(normalized.global.disableWayland, true);
  assert.equal(normalized.global.enableWayland, false);
  assert.equal(normalized.global.protonFsr4Rdna3Upgrade, true);
  assert.equal(normalized.global.protonFsr4Upgrade, false);
  assert.equal(normalized.global.protonUseAnrFg, true);
  assert.equal(normalized.global.protonUseOptiscaler, 'nightly');
  assert.equal(normalized.global.optiscalerFgInput, 'NvngxFG');
  assert.equal(normalized.global.optiscalerDisableHudless, 'false');
  assert.equal(normalized.global.wineDllOverrides, '');
  assert.equal(normalized.global.obsVkCapture, false);
  assert.equal(normalized.global.gamescopeSharpness, '');
  assert.deepEqual(normalized.apps, {});

  assert.equal(normalizeLanguage(undefined), 'en');
  assert.equal(normalizeLanguage('fr'), 'en');
  assert.equal(normalizeLanguage('pt-BR'), 'pt-BR');

  const ptStore = normalizeProfilesStore({
    version: 1,
    language: 'pt-BR',
    global: {},
    apps: {},
  });
  assert.equal(ptStore.language, 'pt-BR');
});

test('todas as entradas do catálogo de ajuda ? possuem explicação completa em Inglês e Português', () => {
  const enKeys = Object.keys(OPTION_HELP_BY_LANG.en) as Array<keyof typeof OPTION_HELP>;
  const ptKeys = Object.keys(OPTION_HELP_BY_LANG['pt-BR']) as Array<keyof typeof OPTION_HELP>;

  assert.ok(enKeys.length >= 58);
  assert.deepEqual(enKeys, ptKeys);

  for (const lang of ['en', 'pt-BR'] as const) {
    const entries = OPTION_HELP_BY_LANG[lang];
    for (const key of enKeys) {
      const entry = entries[key];
      assert.ok(entry.title.trim().length > 0, `Missing title in ${lang}.${key}`);
      assert.ok(entry.whatItDoes.trim().length > 15, `Missing whatItDoes in ${lang}.${key}`);
      assert.ok(entry.flag.trim().length > 0, `Missing flag in ${lang}.${key}`);
      assert.ok(entry.whenToUse.trim().length > 10, `Missing whenToUse in ${lang}.${key}`);
    }

    assert.equal(SECTIONS_META_BY_LANG[lang].length, 6);
    const optiscalerSection = SECTIONS_META_BY_LANG[lang].find((sec) => sec.id === 'optiscaler');
    assert.ok(optiscalerSection, `Missing optiscaler section in ${lang}`);
    assert.ok(optiscalerSection.title.trim().length > 0);
    assert.ok(optiscalerSection.shortTitle.trim().length > 0);
    assert.ok(optiscalerSection.subtitle.trim().length > 0);
    const modsSection = SECTIONS_META_BY_LANG[lang].find((sec) => sec.id === 'mods');
    assert.ok(modsSection, `Missing mods section in ${lang}`);
    assert.ok(modsSection.title.trim().length > 0);
    assert.ok(modsSection.shortTitle.trim().length > 0);
    assert.ok(modsSection.subtitle.trim().length > 0);
    const ui = getUiStrings(lang);
    assert.ok(ui.modal.footer.saveSteam.trim().length > 0);
    assert.ok(ui.settingsPanel.openGlobalEditor.trim().length > 0);
  }
});
