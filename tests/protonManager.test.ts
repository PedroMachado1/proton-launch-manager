import assert from 'node:assert/strict';
import test from 'node:test';
import { getUiStrings } from '../frontend/domain/i18n';
import {
  asList,
  countManagedProtons,
  formatProtonBytes,
  getProtonOperationStatus,
  hasAnyProtonUpdate,
  sortInstalledTools,
  type ProtonManagerState,
} from '../frontend/domain/protonManager';

function makeState(overrides?: Partial<ProtonManagerState>): ProtonManagerState {
  return {
    ok: true,
    compatDir: '/home/u/.local/share/Steam/compatibilitytools.d',
    detectedArch: 'x86_64',
    settings: {
      autoUpdateGeLatest: true,
      autoUpdateSalkimLatest: true,
      geArch: 'auto',
      salkimVariant: 'x86_64_v3',
    },
    families: {
      salkim: {
        family: 'salkim',
        variant: 'x86_64_v3',
        latestName: 'Proton-Wineland-latest',
        previousName: 'Proton-Wineland-previous',
        latest: {
          tag: 'wineland-11.0-20261222',
          publishedAt: '2026-12-22T00:00:00Z',
          size: 412_000_000,
          verified: true,
          prerelease: false,
        },
        latestInstalled: 'wineland-11.0-20261217',
        latestInstalledVariant: 'x86_64_v3',
        latestUpdateAvailable: true,
        previousInstalled: 'wineland-11.0-20261211',
        previousInstalledVariant: 'x86_64_v3',
        installed: [
          {
            name: 'proton-wineland-11.0-20261124-x86_64_v3',
            toolName: 'proton-wineland-11.0-20261124-x86_64_v3-proton',
            family: 'salkim',
            tag: 'wineland-11.0-20261124',
            variant: 'x86_64_v3',
            role: 'versioned',
          },
        ],
        releasesRevision: 1,
        releasesLoading: false,
        releasesError: null,
      },
      ge: {
        family: 'ge',
        variant: 'x86_64',
        latestName: 'GE-Proton-latest',
        previousName: 'GE-Proton-previous',
        latest: null,
        latestInstalled: null,
        latestInstalledVariant: null,
        latestUpdateAvailable: false,
        previousInstalled: null,
        previousInstalledVariant: null,
        installed: [],
        releasesRevision: 0,
        releasesLoading: false,
        releasesError: null,
      },
    },
    job: {
      kind: 'install',
      family: 'salkim',
      target: 'Proton-Wineland-latest',
      tag: 'wineland-11.0-20261222',
      stage: 'download',
      downloaded: 100_000_000,
      total: 412_000_000,
    },
    queue: [
      {
        kind: 'remove',
        family: 'ge',
        target: 'GE-Proton11-10-x86_64',
        tag: null,
      },
    ],
    lastResult: null,
    restartRequired: false,
    ...overrides,
  };
}

test('asList converte objetos vazios {} do Lua cjson em []', () => {
  assert.deepEqual(asList({}), []);
  assert.deepEqual(asList(null), []);
  assert.deepEqual(asList(undefined), []);
  assert.deepEqual(asList([1, 2]), [1, 2]);
});

test('formatProtonBytes formata MB e GB corretamente', () => {
  assert.equal(formatProtonBytes(0), '0 MB');
  assert.equal(formatProtonBytes(412_000_000), '412 MB');
  assert.equal(formatProtonBytes(1_450_000_000), '1.4 GB');
});

test('getProtonOperationStatus distingue running, queued e undefined', () => {
  const state = makeState();
  assert.equal(getProtonOperationStatus(state, 'install', 'Proton-Wineland-latest'), 'running');
  assert.equal(getProtonOperationStatus(state, 'remove', 'GE-Proton11-10-x86_64'), 'queued');
  assert.equal(getProtonOperationStatus(state, 'install', 'GE-Proton11-19'), undefined);
});

test('sortInstalledTools ordena numericamente em ordem decrescente', () => {
  const sorted = sortInstalledTools([
    { name: 'GE-Proton11-2-x86_64', toolName: 'GE-Proton11-2-x86_64', family: 'ge', tag: 'GE-Proton11-2', variant: 'x86_64', role: 'versioned' },
    { name: 'GE-Proton11-19-x86_64', toolName: 'GE-Proton11-19-x86_64', family: 'ge', tag: 'GE-Proton11-19', variant: 'x86_64', role: 'versioned' },
    { name: 'GE-Proton11-10-x86_64', toolName: 'GE-Proton11-10-x86_64', family: 'ge', tag: 'GE-Proton11-10', variant: 'x86_64', role: 'versioned' },
  ]);
  assert.deepEqual(
    sorted.map((t) => t.name),
    ['GE-Proton11-19-x86_64', 'GE-Proton11-10-x86_64', 'GE-Proton11-2-x86_64'],
  );
});

test('hasAnyProtonUpdate e countManagedProtons refletem latest, previous e versionados', () => {
  const state = makeState();
  assert.equal(hasAnyProtonUpdate(state), true);
  assert.deepEqual(countManagedProtons(state), { salkim: 3, ge: 0, total: 3 });

  const noUpdate = makeState({
    families: {
      ...state.families,
      salkim: { ...state.families.salkim, latestUpdateAvailable: false },
    },
  });
  assert.equal(hasAnyProtonUpdate(noUpdate), false);
});

test('i18n protonManager possui mesmas chaves em EN e PT-BR', () => {
  const enKeys = Object.keys(getUiStrings('en').protonManager).sort();
  const ptKeys = Object.keys(getUiStrings('pt-BR').protonManager).sort();
  assert.deepEqual(enKeys, ptKeys);
  assert.deepEqual(
    Object.keys(getUiStrings('en').protonManager.stages).sort(),
    Object.keys(getUiStrings('pt-BR').protonManager.stages).sort(),
  );
  assert.deepEqual(
    Object.keys(getUiStrings('en').protonManager.salkimVariants).sort(),
    Object.keys(getUiStrings('pt-BR').protonManager.salkimVariants).sort(),
  );
});
