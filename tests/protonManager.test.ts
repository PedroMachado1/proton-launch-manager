import assert from 'node:assert/strict';
import test from 'node:test';
import { getUiStrings } from '../frontend/domain/i18n';
import {
  asList,
  countManagedProtons,
  formatProtonBytes,
  getProtonOperationStatus,
  hasAnyProtonUpdate,
  requestSteamRestart,
  sortInstalledTools,
  type ProtonManagerState,
  type SteamRestartHost,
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

const FAST_RESTART_OPTS = { gracefulWaitMs: 30, forceWaitMs: 30, pollIntervalMs: 10 };

test('requestSteamRestart preserva this === SteamClient.User e desregistra listeners', async () => {
  let onStart: (() => void) | undefined;
  let startUnreg = 0;
  let failedUnreg = 0;
  const user: NonNullable<NonNullable<SteamRestartHost['SteamClient']>['User']> = {
    RegisterForShutdownStart(cb) {
      if (this !== user) throw new TypeError('Illegal invocation');
      onStart = cb;
      return { unregister: () => { startUnreg += 1; } };
    },
    RegisterForShutdownFailed() {
      if (this !== user) throw new TypeError('Illegal invocation');
      return { unregister: () => { failedUnreg += 1; } };
    },
    StartRestart(force: boolean) {
      if (this !== user) throw new TypeError('Illegal invocation');
      assert.equal(force, false);
      onStart?.();
    },
  };

  const res = await requestSteamRestart([{ SteamClient: { User: user } }], FAST_RESTART_OPTS);
  assert.deepEqual(res, { ok: true, method: 'StartRestart(false)' });
  assert.equal(startUnreg, 1);
  assert.equal(failedUnreg, 1);
});

test('requestSteamRestart faz fallback para StartRestart(true) quando não há resposta e nenhum jogo rodando', async () => {
  let onStart: (() => void) | undefined;
  const calls: boolean[] = [];
  let startUnreg = 0;
  let failedUnreg = 0;
  const user: NonNullable<NonNullable<SteamRestartHost['SteamClient']>['User']> = {
    RegisterForShutdownStart(cb) {
      onStart = cb;
      return { unregister: () => { startUnreg += 1; } };
    },
    RegisterForShutdownFailed() {
      return { Unregister: () => { failedUnreg += 1; } };
    },
    StartRestart(force: boolean) {
      if (this !== user) throw new TypeError('Illegal invocation');
      calls.push(force);
      if (force) onStart?.();
    },
  };

  const res = await requestSteamRestart(
    [{ SteamClient: { User: user }, SteamUIStore: { RunningApps: [] } }],
    FAST_RESTART_OPTS,
  );
  assert.deepEqual(calls, [false, true]);
  assert.deepEqual(res, { ok: true, method: 'StartRestart(true)' });
  assert.equal(startUnreg, 1);
  assert.equal(failedUnreg, 1);
});

test('requestSteamRestart não escala para StartRestart(true) quando RegisterForShutdownFailed dispara', async () => {
  let onFailed: ((state: number, appid: number, success: boolean) => void) | undefined;
  const calls: boolean[] = [];
  let startUnreg = 0;
  let failedUnreg = 0;
  const user: NonNullable<NonNullable<SteamRestartHost['SteamClient']>['User']> = {
    RegisterForShutdownStart() {
      return { unregister: () => { startUnreg += 1; } };
    },
    RegisterForShutdownFailed(cb) {
      onFailed = cb;
      return { unregister: () => { failedUnreg += 1; } };
    },
    StartRestart(force: boolean) {
      calls.push(force);
      onFailed?.(2, 12345, false);
    },
  };

  const res = await requestSteamRestart([{ SteamClient: { User: user } }], FAST_RESTART_OPTS);
  assert.deepEqual(calls, [false]);
  assert.deepEqual(res, { ok: false, reason: 'blocked', appId: 12345 });
  assert.equal(startUnreg, 1);
  assert.equal(failedUnreg, 1);
});

test('requestSteamRestart não escala para StartRestart(true) quando há jogo em execução', async () => {
  const calls: boolean[] = [];
  const user: NonNullable<NonNullable<SteamRestartHost['SteamClient']>['User']> = {
    RegisterForShutdownStart() {
      return { unregister: () => {} };
    },
    RegisterForShutdownFailed() {
      return { unregister: () => {} };
    },
    StartRestart(force: boolean) {
      calls.push(force);
    },
  };

  const res = await requestSteamRestart(
    [{ SteamClient: { User: user }, SteamUIStore: { RunningApps: [{ appid: 730 }] } }],
    FAST_RESTART_OPTS,
  );
  assert.deepEqual(calls, [false]);
  assert.deepEqual(res, { ok: false, reason: 'blocked' });
});

test('requestSteamRestart retorna no_response quando nem false nem true iniciam desligamento', async () => {
  const calls: boolean[] = [];
  let startUnreg = 0;
  let failedUnreg = 0;
  const user: NonNullable<NonNullable<SteamRestartHost['SteamClient']>['User']> = {
    RegisterForShutdownStart() {
      return { unregister: () => { startUnreg += 1; } };
    },
    RegisterForShutdownFailed() {
      return { unregister: () => { failedUnreg += 1; } };
    },
    StartRestart(force: boolean) {
      calls.push(force);
    },
  };

  const res = await requestSteamRestart([{ SteamClient: { User: user } }], FAST_RESTART_OPTS);
  assert.deepEqual(calls, [false, true]);
  assert.deepEqual(res, { ok: false, reason: 'no_response' });
  assert.equal(startUnreg, 1);
  assert.equal(failedUnreg, 1);
});

test('requestSteamRestart captura exceção síncrona e rejeição assíncrona e limpa listeners', async () => {
  let unregSync = 0;
  const syncRes = await requestSteamRestart(
    [{
      SteamClient: {
        User: {
          RegisterForShutdownStart: () => ({ unregister: () => { unregSync += 1; } }),
          RegisterForShutdownFailed: () => ({ unregister: () => { unregSync += 1; } }),
          StartRestart: () => { throw new Error('sync boom'); },
        },
      },
    }],
    FAST_RESTART_OPTS,
  );
  assert.deepEqual(syncRes, { ok: false, reason: 'threw', error: 'sync boom' });
  assert.equal(unregSync, 2);

  let unregAsync = 0;
  const asyncRes = await requestSteamRestart(
    [{
      SteamClient: {
        User: {
          RegisterForShutdownStart: () => ({ unregister: () => { unregAsync += 1; } }),
          RegisterForShutdownFailed: () => ({ unregister: () => { unregAsync += 1; } }),
          StartRestart: () => Promise.reject(new Error('async boom')),
        },
      },
    }],
    FAST_RESTART_OPTS,
  );
  assert.deepEqual(asyncRes, { ok: false, reason: 'threw', error: 'async boom' });
  assert.equal(unregAsync, 2);
});

test('requestSteamRestart retorna unavailable quando nenhuma janela expõe StartRestart', async () => {
  const res = await requestSteamRestart([null, undefined, {}], FAST_RESTART_OPTS);
  assert.equal(res.ok, false);
  if (!res.ok) {
    assert.equal(res.reason, 'unavailable');
  }
});

test('requestSteamRestart usa janela alternativa quando a primeira não possui SteamClient', async () => {
  let onStart: (() => void) | undefined;
  const user: NonNullable<NonNullable<SteamRestartHost['SteamClient']>['User']> = {
    RegisterForShutdownStart(cb) {
      onStart = cb;
      return { unregister: () => {} };
    },
    StartRestart(force: boolean) {
      if (this !== user) throw new TypeError('Illegal invocation');
      assert.equal(force, false);
      onStart?.();
    },
  };

  const res = await requestSteamRestart([{}, { SteamClient: { User: user } }], FAST_RESTART_OPTS);
  assert.deepEqual(res, { ok: true, method: 'StartRestart(false)' });
});

test('requestSteamRestart resolve imediatamente quando o cliente não expõe observadores de shutdown', async () => {
  let calledWith: boolean | undefined;
  const user: NonNullable<NonNullable<SteamRestartHost['SteamClient']>['User']> = {
    StartRestart(force: boolean) {
      if (this !== user) throw new TypeError('Illegal invocation');
      calledWith = force;
    },
  };

  const res = await requestSteamRestart([{ SteamClient: { User: user } }], FAST_RESTART_OPTS);
  assert.equal(calledWith, false);
  assert.deepEqual(res, { ok: true, method: 'StartRestart(false)' });
});
