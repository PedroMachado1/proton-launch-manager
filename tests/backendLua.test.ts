import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

const BACKEND_PATH = path.resolve(process.cwd(), 'backend/main.lua');

const MILLENNIUM_PRELOADED_MODULES = new Set([
  'json',
  'millennium',
  'http',
  'utils',
  'logger',
  'fs',
  'regex',
  'datetime',
]);

test('backend/main.lua usa apenas módulos pré-carregados válidos do Millennium v3', () => {
  const source = fs.readFileSync(BACKEND_PATH, 'utf8');
  const requires = Array.from(source.matchAll(/require\(\s*["']([^"']+)["']\s*\)/g)).map(
    (m) => m[1],
  );

  assert.ok(requires.length > 0, 'Nenhum require() encontrado em backend/main.lua');
  assert.equal(requires.includes('cjson'), false, 'Não deve importar cjson diretamente (usar "json")');

  for (const mod of requires) {
    assert.ok(
      MILLENNIUM_PRELOADED_MODULES.has(mod),
      `Módulo Lua não pré-carregado pelo Millennium: "${mod}"`,
    );
  }
});

test('backend/main.lua expõe funções RPC globais, chama millennium.ready() e checa criação de diretório corretamente', () => {
  const source = fs.readFileSync(BACKEND_PATH, 'utf8');

  assert.match(source, /function\s+get_storage_path\s*\(/);
  assert.match(source, /function\s+load_profiles\s*\(/);
  assert.match(source, /function\s+save_profiles\s*\(/);
  assert.match(source, /millennium\.ready\s*\(\s*\)/);
  assert.equal(
    /created\s*==\s*nil/.test(source),
    false,
    'fs.create_directories retorna boolean e não nil; não checar created == nil',
  );
});
