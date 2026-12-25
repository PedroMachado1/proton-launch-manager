import assert from 'node:assert/strict';
import test from 'node:test';
import {
  extractAppIdFromAssetUrl,
  extractAppIdFromFiber,
  extractAppIdFromPath,
} from '../frontend/steam/appRoute';

test('extractAppIdFromPath reconhece /routes/library/app, /library/app, /app e /library/details', () => {
  assert.equal(extractAppIdFromPath('/routes/library/app/3321460'), 3321460);
  assert.equal(extractAppIdFromPath('/routes/app/3321460'), 3321460);
  assert.equal(extractAppIdFromPath('/library/app/3321460'), 3321460);
  assert.equal(extractAppIdFromPath('/app/3321460'), 3321460);
  assert.equal(extractAppIdFromPath('/app/3321460/details'), 3321460);
  assert.equal(extractAppIdFromPath('/library/details/730'), 730);
  assert.equal(extractAppIdFromPath('#/library/app/4263274102'), 4263274102);
  assert.equal(extractAppIdFromPath('/library/home'), null);
  assert.equal(extractAppIdFromPath(''), null);
});

test('extractAppIdFromAssetUrl reconhece URLs de assets do Steam desktop com / ou _', () => {
  assert.equal(
    extractAppIdFromAssetUrl('https://steamloopback.host/assets/3321460_library_hero.jpg'),
    3321460,
  );
  assert.equal(
    extractAppIdFromAssetUrl('https://steamloopback.host/assets/3321460/library_hero.jpg?v=2'),
    3321460,
  );
  assert.equal(
    extractAppIdFromAssetUrl('https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/3321460/library_hero.jpg'),
    3321460,
  );
  assert.equal(
    extractAppIdFromAssetUrl('https://steamloopback.host/customimages/4263274102_hero.png'),
    4263274102,
  );
  assert.equal(
    extractAppIdFromAssetUrl('https://steamloopback.host/grid/4263274102p.png'),
    4263274102,
  );
  assert.equal(extractAppIdFromAssetUrl('https://steamloopback.host/images/default.png'), null);
});

test('extractAppIdFromFiber lê overview.appid e details.unAppID na árvore Fiber', () => {
  const withOverview = {
    __reactFiber$test: {
      memoizedProps: {},
      return: {
        memoizedProps: {
          overview: { appid: 3321460 },
        },
      },
    },
  };
  assert.equal(extractAppIdFromFiber(withOverview), 3321460);

  const withStateNodeDetails = {
    __reactInternalInstance$abc: {
      memoizedProps: {},
      return: {
        stateNode: {
          props: {
            details: { unAppID: 1245620 },
          },
        },
      },
    },
  };
  assert.equal(extractAppIdFromFiber(withStateNodeDetails), 1245620);

  assert.equal(extractAppIdFromFiber({}), null);
  assert.equal(extractAppIdFromFiber(null), null);
});

test('extractAppIdFromFiber retorna null sem lançar exceção quando getter dispara erro', () => {
  const hostWithThrowingGetter = {
    __reactFiber$boom: {
      get memoizedProps() {
        throw new Error('Proxy getter failure');
      },
      get return() {
        throw new Error('Return getter failure');
      },
    },
  };

  assert.equal(extractAppIdFromFiber(hostWithThrowingGetter), null);
});
