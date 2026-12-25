import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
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
  assert.match(source, /function\s+get_faugus_game\s*\(/);
  assert.match(source, /function\s+update_faugus_game\s*\(/);
  assert.match(source, /function\s+get_anr_status\s*\(/);
  assert.match(source, /function\s+install_anr\s*\(/);
  assert.match(source, /function\s+remove_anr\s*\(/);
  assert.match(source, /function\s+reconcile_anr\s*\(/);
  assert.match(source, /function\s+clean_anr_cache\s*\(/);
  assert.match(source, /function\s+purge_all_data\s*\(/);
  assert.match(source, /millennium\.ready\s*\(\s*\)/);
  assert.equal(
    /created\s*==\s*nil/.test(source),
    false,
    'fs.create_directories retorna boolean e não nil; não checar created == nil',
  );
  assert.equal(
    /\bpython3\b/.test(source),
    false,
    'backend/main.lua não deve depender de python3 (ausente no ambiente Steam/Millennium)',
  );
});

test('backend/main.lua instala, compartilha cache, preserva INI/nr_fg.ini e limpa tudo ao desinstalar via luajit', () => {
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'plm-anr-test-'));
  try {
    const homeDir = path.join(tmpRoot, 'home');
    const cacheRoot = path.join(tmpRoot, 'cache');
    const configRoot = path.join(tmpRoot, 'config');
    const steamLib = path.join(tmpRoot, 'SteamLib');
    const fakeZip = path.join(tmpRoot, 'anr-fg-V.B20-addon.zip');

    // Create a real zip matching the official anr-fg-*-addon.zip structure.
    execFileSync('python3', [
      '-c',
      `import sys, zipfile
with zipfile.ZipFile(sys.argv[1], 'w') as zf:
    zf.writestr('Apex Neural Rendering FG/dlssg/nvngx_dlssg.dll', b'FAKE_DLL_BYTES')
    zf.writestr('Apex Neural Rendering FG/dlssg/nr_fg.ini', b'path = auto\\nmax_generated = 5\\n')
`,
      fakeZip,
    ]);
    const zipSha = crypto.createHash('sha256').update(fs.readFileSync(fakeZip)).digest('hex');

    // Pre-create OptiScaler.ini with comments for App 100 (and no INI yet for App 200).
    const umu100 = path.join(steamLib, 'steamapps/compatdata/100/pfx/drive_c/windows/system32/umu');
    fs.mkdirSync(umu100, { recursive: true });
    const ini100 = path.join(umu100, 'OptiScaler.ini');
    fs.writeFileSync(
      ini100,
      '; top comment\n[FrameGen]\n; keep this\nFGInput=auto\nDisableHudless=true\n\n[Upscalers]\nDx12Upscaler=fsr31\n',
    );

    const luaHarness = `
local backend_path = ${JSON.stringify(BACKEND_PATH)}
local fake_zip = ${JSON.stringify(fakeZip)}
local zip_sha = ${JSON.stringify(zipSha)}
local steam_lib = ${JSON.stringify(steamLib)}
local bad_sha_mode = false
local http_downloads = 0

local function sh_q(s) return "'" .. tostring(s):gsub("'", "'\\\\''") .. "'" end

local utils_mod = {
  exec = function(cmd)
    local wrapped = "{ " .. cmd .. "; }; printf '\\n__RC__%d' $?"
    local p = io.popen(wrapped, "r")
    if not p then return nil, 1 end
    local raw = p:read("*a") or ""
    p:close()
    local out, rc = raw:match("^(.*)\\n__RC__(%d+)$")
    if not rc then return raw, 1 end
    return out, tonumber(rc)
  end
}

local fs_mod = {
  exists = function(p)
    local _, code = utils_mod.exec("test -e " .. sh_q(p))
    return code == 0
  end,
  is_directory = function(p)
    local _, code = utils_mod.exec("test -d " .. sh_q(p))
    return code == 0
  end,
  is_file = function(p)
    local _, code = utils_mod.exec("test -f " .. sh_q(p))
    return code == 0
  end,
  create_directories = function(p)
    local _, code = utils_mod.exec("mkdir -p " .. sh_q(p))
    return code == 0
  end,
  remove = function(p)
    local _, code = utils_mod.exec("rm -f " .. sh_q(p) .. " 2>/dev/null || rmdir " .. sh_q(p) .. " 2>/dev/null")
    return code == 0
  end,
  remove_all = function(p)
    local _, code = utils_mod.exec("rm -rf " .. sh_q(p))
    return code == 0
  end,
  rename = function(a, b)
    return os.rename(a, b)
  end,
  list = function(p)
    local out, code = utils_mod.exec("ls -A1 " .. sh_q(p) .. " 2>/dev/null")
    if code ~= 0 then return nil, "cannot list" end
    local items = {}
    for line in out:gmatch("[^\\n]+") do
      local full = p .. "/" .. line
      local _, fcode = utils_mod.exec("test -f " .. sh_q(full))
      table.insert(items, { path = full, is_file = (fcode == 0) })
    end
    return items
  end,
}

-- Delegate JSON encode/decode to python3 so the harness has zero extra Lua dependencies.
local json_mod = {
  encode = function(tbl)
    local ser
    ser = function(v)
      local t = type(v)
      if t == "string" then
        return '"' .. v:gsub("\\\\", "\\\\\\\\"):gsub('"', '\\\\"'):gsub("\\n", "\\\\n"):gsub("\\r", "\\\\r") .. '"'
      elseif t == "number" or t == "boolean" then
        return tostring(v)
      elseif t == "table" then
        local is_arr = (#v > 0)
        if is_arr then
          local parts = {}
          for i = 1, #v do table.insert(parts, ser(v[i])) end
          return "[" .. table.concat(parts, ",") .. "]"
        else
          local parts = {}
          for k, val in pairs(v) do
            table.insert(parts, ser(tostring(k)) .. ":" .. ser(val))
          end
          return "{" .. table.concat(parts, ",") .. "}"
        end
      end
      return "null"
    end
    return ser(tbl)
  end,
  decode = function(str)
    local cmd = "python3 -c " .. sh_q([[
import json, sys
def emit(v):
    if v is None: return "nil"
    if isinstance(v, bool): return "true" if v else "false"
    if isinstance(v, (int, float)): return repr(v)
    if isinstance(v, str):
        return '"' + v.replace('\\\\', '\\\\\\\\').replace('"', '\\\\"').replace('\\n', '\\\\n').replace('\\r', '\\\\r') + '"'
    if isinstance(v, list): return "{" + ",".join(emit(x) for x in v) + "}"
    if isinstance(v, dict): return "{" + ",".join("[" + emit(str(k)) + "]=" + emit(val) for k, val in v.items()) + "}"
    return "nil"
print("return " + emit(json.loads(sys.stdin.read())))
]])
    local tmp = os.tmpname()
    local f = assert(io.open(tmp, "wb"))
    f:write(str)
    f:close()
    local out, code = utils_mod.exec(cmd .. " < " .. sh_q(tmp))
    os.remove(tmp)
    assert(code == 0, "python json decode failed: " .. tostring(out))
    local fn = assert(loadstring(out))
    return fn()
  end,
}

local http_mod = {
  get = function(url)
    if url:find("releases/latest", 1, true) then
      local digest = bad_sha_mode and string.rep("0", 64) or zip_sha
      return {
        status = 200,
        body = json_mod.encode({
          tag_name = "FG-V.B20",
          assets = {
            {
              name = "anr-fg-V.B20-addon.zip",
              browser_download_url = "https://github.com/apex-compute/ANR/releases/download/FG-V.B20/anr-fg-V.B20-addon.zip",
              digest = "sha256:" .. digest,
            }
          }
        })
      }
    end
    return { status = 404, body = "" }
  end,
  download = function(url, dest)
    http_downloads = http_downloads + 1
    local _, code = utils_mod.exec("cp " .. sh_q(fake_zip) .. " " .. sh_q(dest))
    return { success = (code == 0), status = 200, bytes_written = 123 }
  end,
}

package.preload["millennium"] = function() return { version = function() return "3.0" end, ready = function() end } end
package.preload["fs"] = function() return fs_mod end
package.preload["http"] = function() return http_mod end
package.preload["json"] = function() return json_mod end
package.preload["logger"] = function() return { info = function() end, warn = function() end } end
package.preload["utils"] = function() return utils_mod end

local backend = dofile(backend_path)

-- 1) Reject bad SHA-256 and leave no cache behind
bad_sha_mode = true
local bad_res = backend.install_anr({ appId = 100, libraryPath = steam_lib, libraryPaths = { steam_lib } })
assert(bad_res.ok == false and tostring(bad_res.error):find("SHA%-256"), "expected sha256 error, got: " .. tostring(bad_res.error))
bad_sha_mode = false

-- 2) Install App 100 (downloads once, does NOT modify OptiScaler.ini)
http_downloads = 0
local res1 = backend.install_anr({ appId = 100, libraryPath = steam_lib, libraryPaths = { steam_lib } })
assert(res1.ok == true, "install 100 failed: " .. tostring(res1.error))
assert(res1.installedForApp == true and res1.cachedTag == "FG-V.B20" and res1.installedCount == 1)
assert(http_downloads == 1, "expected 1 download, got " .. tostring(http_downloads))

local ini_after = io.open(steam_lib .. "/steamapps/compatdata/100/pfx/drive_c/windows/system32/umu/OptiScaler.ini", "rb"):read("*a")
assert(ini_after:find("; keep this", 1, true), "comment lost")
assert(ini_after:find("FGInput=auto", 1, true), "FGInput should remain auto on install")
assert(ini_after:find("DisableHudless=true", 1, true), "DisableHudless should remain true on install")
assert(not ini_after:find("FGNvngxReplacement=", 1, true), "install_anr must not write FGNvngxReplacement into OptiScaler.ini")

-- Customize nr_fg.ini and reinstall -> must preserve user config
local cfg_path = res1.installedPath .. "/dlssg/nr_fg.ini"
local cf = assert(io.open(cfg_path, "wb")); cf:write("path = dp4a\\n"); cf:close()
local res1b = backend.install_anr({ appId = 100, libraryPath = steam_lib, libraryPaths = { steam_lib } })
assert(res1b.ok == true)
assert(io.open(cfg_path, "rb"):read("*a") == "path = dp4a\\n", "nr_fg.ini was overwritten")

-- 3) Install App 200 (must reuse shared cache without downloading again)
local res2 = backend.install_anr({ appId = 200, libraryPath = steam_lib, libraryPaths = { steam_lib } })
assert(res2.ok == true and res2.installedCount == 2)
assert(http_downloads == 1, "expected shared cache reuse (1 download), got " .. tostring(http_downloads))

-- 4) Guard: empty libraryPaths does not prune anything
local guard = backend.reconcile_anr({ libraryPaths = {}, installedAppIds = {} })
assert(guard.ok == true and guard.skipped == true and guard.remainingCount == 2)

-- 5) Simulate legacy v1.4.x install record with before snapshot -> remove_anr must restore OptiScaler.ini, keeping shared cache
local legacy_ini = steam_lib .. "/steamapps/compatdata/100/pfx/drive_c/windows/system32/umu/OptiScaler.ini"
local lf = assert(io.open(legacy_ini, "wb"))
lf:write("; top comment\\n[FrameGen]\\n; keep this\\nFGInput=nvngxfg\\nFGNvngxReplacement=Apex Neural Rendering FG\\nDisableHudless=false\\n\\n[Upscalers]\\nDx12Upscaler=fsr31\\n")
lf:close()
local rf = assert(io.open(res1.installedPath .. "/nr_fg_install.json", "wb"))
rf:write(json_mod.encode({
	optiscaler_ini = legacy_ini,
	ini_existed = true,
	before = { FGInput = "auto", FGNvngxReplacement = "", DisableHudless = "true" },
}))
rf:close()
local rem1 = backend.remove_anr({ appId = 100, libraryPaths = { steam_lib } })
assert(rem1.ok == true and rem1.prunedCache == false and rem1.installedCount == 1)
assert(not fs_mod.exists(res1.installedPath), "App 100 ANR folder should be deleted")
local ini_restored = io.open(legacy_ini, "rb"):read("*a")
assert(ini_restored:find("FGInput=auto", 1, true), "FGInput not restored")
assert(ini_restored:find("DisableHudless=true", 1, true), "DisableHudless not restored")
assert(not ini_restored:find("FGNvngxReplacement=", 1, true), "FGNvngxReplacement should be removed on restore")
assert(fs_mod.exists(res1.cacheDir), "shared cache must remain while App 200 uses it")

    -- 6) Uninstall App 200 via reconcile_anr -> deletes folder and prunes entire shared cache
    local rec = backend.reconcile_anr({ libraryPaths = { steam_lib }, installedAppIds = { "100" }, keepCacheIfEmpty = false })
    assert(rec.ok == true and rec.prunedCache == true and rec.remainingCount == 0)
    assert(not fs_mod.exists(res2.installedPath), "App 200 ANR folder should be deleted")
    assert(not fs_mod.exists(res1.cacheDir), "shared cache must be deleted when last game is uninstalled")
    `;

    execFileSync('luajit', ['-e', luaHarness], {
      env: {
        ...process.env,
        HOME: homeDir,
        XDG_CACHE_HOME: cacheRoot,
        XDG_CONFIG_HOME: configRoot,
      },
      stdio: 'pipe',
    });
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});

test('backend/main.lua trata remove_all com erro, extração atômica, BOM/INI tardio, forceUpdate offline, atalhos Non-Steam e clean_anr_cache', () => {
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'plm-anr-edge-'));
  try {
    const homeDir = path.join(tmpRoot, 'home');
    const cacheRoot = path.join(tmpRoot, 'cache');
    const configRoot = path.join(tmpRoot, 'config');
    const steamLib = path.join(tmpRoot, 'SteamLib');
    const fakeZip = path.join(tmpRoot, 'anr-fg-V.B20-addon.zip');
    const badZip = path.join(tmpRoot, 'anr-fg-V.B21-addon.zip');

    execFileSync('python3', [
      '-c',
      `import sys, zipfile
with zipfile.ZipFile(sys.argv[1], 'w') as zf:
    zf.writestr('Apex Neural Rendering FG/dlssg/nvngx_dlssg.dll', b'FAKE_DLL_BYTES')
    zf.writestr('Apex Neural Rendering FG/dlssg/nr_fg.ini', b'path = auto\\n')
with zipfile.ZipFile(sys.argv[2], 'w') as zf:
    zf.writestr('other/file.txt', b'wrong root')
`,
      fakeZip,
      badZip,
    ]);
    const zipSha = crypto.createHash('sha256').update(fs.readFileSync(fakeZip)).digest('hex');
    const badZipSha = crypto.createHash('sha256').update(fs.readFileSync(badZip)).digest('hex');

    const steamappsDir = path.join(steamLib, 'steamapps');
    fs.mkdirSync(steamappsDir, { recursive: true });
    fs.writeFileSync(path.join(steamappsDir, 'appmanifest_999.acf'), '"AppState" {}');

    const luaHarness = `
local backend_path = ${JSON.stringify(BACKEND_PATH)}
local fake_zip = ${JSON.stringify(fakeZip)}
local bad_zip = ${JSON.stringify(badZip)}
local zip_sha = ${JSON.stringify(zipSha)}
local bad_zip_sha = ${JSON.stringify(badZipSha)}
local steam_lib = ${JSON.stringify(steamLib)}
local active_zip = fake_zip
local active_sha = zip_sha
local active_tag = "FG-V.B20"
local active_asset = "anr-fg-V.B20-addon.zip"
local api_fail = false
local remove_all_fail = false

local function sh_q(s) return "'" .. tostring(s):gsub("'", "'\\\\''") .. "'" end

local utils_mod = {
  exec = function(cmd)
    local wrapped = "{ " .. cmd .. "; }; printf '\\n__RC__%d' $?"
    local p = io.popen(wrapped, "r")
    if not p then return nil, 1 end
    local raw = p:read("*a") or ""
    p:close()
    local out, rc = raw:match("^(.*)\\n__RC__(%d+)$")
    if not rc then return raw, 1 end
    return out, tonumber(rc)
  end
}

local fs_mod = {
  exists = function(p)
    local _, code = utils_mod.exec("test -e " .. sh_q(p))
    return code == 0
  end,
  is_directory = function(p)
    local _, code = utils_mod.exec("test -d " .. sh_q(p))
    return code == 0
  end,
  is_file = function(p)
    local _, code = utils_mod.exec("test -f " .. sh_q(p))
    return code == 0
  end,
  create_directories = function(p)
    local _, code = utils_mod.exec("mkdir -p " .. sh_q(p))
    return code == 0
  end,
  remove = function(p)
    local _, code = utils_mod.exec("rm -f " .. sh_q(p) .. " 2>/dev/null || rmdir " .. sh_q(p) .. " 2>/dev/null")
    return code == 0
  end,
  remove_all = function(p)
    if remove_all_fail then
      return 0, "permission denied"
    end
    local _, code = utils_mod.exec("rm -rf " .. sh_q(p))
    if code ~= 0 then return 0, "rm failed" end
    return 1
  end,
  rename = function(a, b, throw_error)
    local ok, err = os.rename(a, b)
    if not ok then
      if throw_error then error(err) end
      return nil, err
    end
    return true
  end,
  canonical = function(p)
    local out, code = utils_mod.exec("readlink -f " .. sh_q(p))
    if code == 0 and out and out ~= "" then return out end
    return nil, "canonical failed"
  end,
  list = function(p)
    local out, code = utils_mod.exec("ls -A1 " .. sh_q(p) .. " 2>/dev/null")
    if code ~= 0 then return nil, "cannot list" end
    local items = {}
    for line in out:gmatch("[^\\n]+") do
      local full = p .. "/" .. line
      local _, fcode = utils_mod.exec("test -f " .. sh_q(full))
      table.insert(items, { name = line, path = full, is_file = (fcode == 0) })
    end
    return items
  end,
}

local json_mod = {
  encode = function(tbl)
    local ser
    ser = function(v)
      local t = type(v)
      if t == "string" then
        return '"' .. v:gsub("\\\\", "\\\\\\\\"):gsub('"', '\\\\"'):gsub("\\n", "\\\\n"):gsub("\\r", "\\\\r") .. '"'
      elseif t == "number" or t == "boolean" then
        return tostring(v)
      elseif t == "table" then
        local is_arr = (#v > 0)
        if is_arr then
          local parts = {}
          for i = 1, #v do table.insert(parts, ser(v[i])) end
          return "[" .. table.concat(parts, ",") .. "]"
        else
          local parts = {}
          for k, val in pairs(v) do
            table.insert(parts, ser(tostring(k)) .. ":" .. ser(val))
          end
          return "{" .. table.concat(parts, ",") .. "}"
        end
      end
      return "null"
    end
    return ser(tbl)
  end,
  decode = function(str)
    local cmd = "python3 -c " .. sh_q([[
import json, sys
def emit(v):
    if v is None: return "nil"
    if isinstance(v, bool): return "true" if v else "false"
    if isinstance(v, (int, float)): return repr(v)
    if isinstance(v, str):
        return '"' + v.replace('\\\\', '\\\\\\\\').replace('"', '\\\\"').replace('\\n', '\\\\n').replace('\\r', '\\\\r') + '"'
    if isinstance(v, list): return "{" + ",".join(emit(x) for x in v) + "}"
    if isinstance(v, dict): return "{" + ",".join("[" + emit(str(k)) + "]=" + emit(val) for k, val in v.items()) + "}"
    return "nil"
print("return " + emit(json.loads(sys.stdin.read())))
]])
    local tmp = os.tmpname()
    local f = assert(io.open(tmp, "wb"))
    f:write(str)
    f:close()
    local out, code = utils_mod.exec(cmd .. " < " .. sh_q(tmp))
    os.remove(tmp)
    assert(code == 0, "python json decode failed: " .. tostring(out))
    return assert(loadstring(out))()
  end,
}

local http_mod = {
  get = function(url)
    if api_fail then
      return nil, "offline"
    end
    if url:find("releases/latest", 1, true) then
      return {
        status = 200,
        body = json_mod.encode({
          tag_name = active_tag,
          assets = {
            {
              name = active_asset,
              browser_download_url = "https://github.com/apex-compute/ANR/releases/download/" .. active_tag .. "/" .. active_asset,
              digest = "sha256:" .. active_sha,
            }
          }
        })
      }
    end
    return { status = 404, body = "" }
  end,
  download = function(url, dest)
    local _, code = utils_mod.exec("cp " .. sh_q(active_zip) .. " " .. sh_q(dest))
    return { success = (code == 0), status = 200, bytes_written = 123 }
  end,
}

package.preload["millennium"] = function() return { version = function() return "3.0" end, ready = function() end } end
package.preload["fs"] = function() return fs_mod end
package.preload["http"] = function() return http_mod end
package.preload["json"] = function() return json_mod end
package.preload["logger"] = function() return { info = function() end, warn = function() end } end
package.preload["utils"] = function() return utils_mod end

local backend = dofile(backend_path)

-- 1) Failed extraction must NOT leave an unmanaged destDir behind
active_zip = bad_zip
active_sha = bad_zip_sha
active_tag = "FG-V.B21"
active_asset = "anr-fg-V.B21-addon.zip"
local fail_ext = backend.install_anr({ appId = 300, libraryPath = steam_lib, libraryPaths = { steam_lib } })
assert(fail_ext.ok == false, "expected extraction failure")
local dest_300 = steam_lib .. "/steamapps/compatdata/300/pfx/drive_c/windows/system32/umu/OptiScaler/custom/Apex Neural Rendering FG"
assert(not fs_mod.exists(dest_300), "failed extraction must not leave orphan destDir")

-- 2) Subsequent valid install must succeed (not blocked as unmanaged)
active_zip = fake_zip
active_sha = zip_sha
active_tag = "FG-V.B20"
active_asset = "anr-fg-V.B20-addon.zip"
local ok_300 = backend.install_anr({ appId = 300, libraryPath = steam_lib, libraryPaths = { steam_lib }, forceUpdate = true })
assert(ok_300.ok == true, "retry install failed: " .. tostring(ok_300.error))

-- 3) forceUpdate=true when API fails must return ok=false (no silent cache reuse)
api_fail = true
local upd_fail = backend.install_anr({ appId = 300, libraryPath = steam_lib, libraryPaths = { steam_lib }, forceUpdate = true })
assert(upd_fail.ok == false, "expected forceUpdate failure when offline")
api_fail = false

-- 4) fs.remove_all returning (0, "permission denied") must fail remove_anr and keep manifest entry
remove_all_fail = true
local rem_fail = backend.remove_anr({ appId = 300, libraryPaths = { steam_lib } })
assert(rem_fail.ok == false, "expected remove_anr failure when remove_all returns (0, err)")
local st_after_fail = backend.get_anr_status({ appId = 300 })
assert(st_after_fail.installedCount == 1, "manifest entry must remain after failed remove")
remove_all_fail = false

-- 5) Late-created OptiScaler.ini with UTF-8 BOM + ANR values must be cleaned on remove while preserving BOM
local ini_300 = steam_lib .. "/steamapps/compatdata/300/pfx/drive_c/windows/system32/umu/OptiScaler.ini"
local bom = "\\xef\\xbb\\xbf"
local f = assert(io.open(ini_300, "wb"))
f:write(bom .. "[framegen]\\nFGInput=nvngxfg\\nFGNvngxReplacement=Apex Neural Rendering FG\\nDisableHudless=false\\nOtherKey=1\\n")
f:close()
local rem_ok = backend.remove_anr({ appId = 300, libraryPaths = { steam_lib } })
assert(rem_ok.ok == true and rem_ok.installedCount == 0, "expected remove_anr success")
local restored_300 = io.open(ini_300, "rb"):read("*a")
assert(restored_300:sub(1, 3) == bom, "UTF-8 BOM must be preserved on restore")
assert(not restored_300:find("FGNvngxReplacement=", 1, true), "FGNvngxReplacement should be removed")
assert(not restored_300:find("FGInput=", 1, true), "FGInput=nvngxfg should be removed")
assert(not restored_300:find("DisableHudless=", 1, true), "DisableHudless=false should be removed")
assert(restored_300:find("OtherKey=1", 1, true), "unrelated key must be preserved")

-- 6) Reconcile protects Non-Steam shortcut and guards empty installedAppIds when appmanifest_*.acf exists
local sc_id = 4263274102
local sc_ok = backend.install_anr({ appId = sc_id, libraryPath = steam_lib, libraryPaths = { steam_lib } })
assert(sc_ok.ok == true and sc_ok.installedCount == 1)
local rec_empty = backend.reconcile_anr({ libraryPaths = { steam_lib }, installedAppIds = {}, keepCacheIfEmpty = false })
assert(rec_empty.ok == true and rec_empty.skipped == true and rec_empty.remainingCount == 1, "must skip when appmanifest exists and installedAppIds is empty")
local rec_sc = backend.reconcile_anr({ libraryPaths = { steam_lib }, installedAppIds = { "999" }, keepCacheIfEmpty = false })
assert(rec_sc.ok == true and rec_sc.remainingCount == 1, "must keep Non-Steam shortcut while destDir exists")

-- 7) clean_anr_cache must clear manifest.tag too
local cleaned = backend.clean_anr_cache()
assert(cleaned.ok == true and cleaned.removedZip == true)
local st_clean = backend.get_anr_status({ appId = sc_id })
assert(st_clean.hasCache == false and st_clean.cachedTag == "", "clean_anr_cache must clear cachedTag")
`;

    execFileSync('luajit', ['-e', luaHarness], {
      env: {
        ...process.env,
        HOME: homeDir,
        XDG_CACHE_HOME: cacheRoot,
        XDG_CONFIG_HOME: configRoot,
      },
      stdio: 'pipe',
    });
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});

test('backend/main.lua integra jogos Faugus (nativo/Flatpak), prefixos compartilhados e limpeza via reconcile_anr', () => {
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'plm-faugus-test-'));
  try {
    const homeDir = path.join(tmpRoot, 'home');
    const cacheRoot = path.join(tmpRoot, 'cache');
    const configRoot = path.join(tmpRoot, 'config');
    const dataRoot = path.join(tmpRoot, 'data');
    const steamLib = path.join(tmpRoot, 'SteamLib');
    const fakeZip = path.join(tmpRoot, 'anr-fg-V.B20-addon.zip');

    execFileSync('python3', [
      '-c',
      `import sys, zipfile
with zipfile.ZipFile(sys.argv[1], 'w') as zf:
    zf.writestr('Apex Neural Rendering FG/dlssg/nvngx_dlssg.dll', b'FAKE_DLL_BYTES')
    zf.writestr('Apex Neural Rendering FG/dlssg/nr_fg.ini', b'path = auto\\n')
`,
      fakeZip,
    ]);
    const zipSha = crypto.createHash('sha256').update(fs.readFileSync(fakeZip)).digest('hex');

    const nativeDir = path.join(dataRoot, 'faugus-launcher');
    const nativeCfgDir = path.join(configRoot, 'faugus-launcher');
    const flatpakDir = path.join(homeDir, '.var/app/io.github.Faugus.faugus-launcher/data/faugus-launcher');
    fs.mkdirSync(nativeDir, { recursive: true });
    fs.mkdirSync(nativeCfgDir, { recursive: true });
    fs.mkdirSync(flatpakDir, { recursive: true });
    fs.mkdirSync(path.join(steamLib, 'steamapps'), { recursive: true });

    const defaultPfxRoot = path.join(homeDir, 'CustomFaugusPfx');
    fs.writeFileSync(
      path.join(nativeCfgDir, 'config.json'),
      JSON.stringify({ 'default-prefix': defaultPfxRoot }, null, 4),
    );
    fs.writeFileSync(
      path.join(nativeDir, 'games.json'),
      JSON.stringify(
        [
          {
            gameid: 'cyber',
            title: 'Cyberpunk 2077',
            path: '/games/Cyberpunk/bin/x64/Cyberpunk2077.exe',
            prefix: '~/Faugus/cyberpunk',
            runner: 'Proton-Wineland Latest',
            launch_arguments: 'OLD=1',
            game_arguments: '',
            gamemode: true,
            mangohud: true,
            wayland: true,
            wow64: true,
            tags: [],
            note: 'ação RPG',
          },
          {
            gameid: 'native-game',
            title: 'Native Game',
            path: '/games/native',
            prefix: '',
            runner: 'Linux-Native',
            launch_arguments: '',
            game_arguments: '',
          },
        ],
        null,
        4,
      ),
    );
    fs.writeFileSync(
      path.join(flatpakDir, 'games.json'),
      JSON.stringify(
        [
          {
            gameid: 'shared-1',
            title: 'Shared One',
            path: '/games/one.exe',
            prefix: `${defaultPfxRoot}/default`,
            runner: 'Proton-Wineland Latest',
            launch_arguments: '',
            game_arguments: '',
          },
          {
            gameid: 'shared-2',
            title: 'Shared Two',
            path: '/games/two.exe',
            prefix: '',
            runner: 'Proton-Wineland Latest',
            launch_arguments: '',
            game_arguments: '',
          },
        ],
        null,
        4,
      ),
    );
    // Copy config.json to Flatpak too so empty prefix resolves to defaultPfxRoot/default
    const flatpakCfgDir = path.join(homeDir, '.var/app/io.github.Faugus.faugus-launcher/config/faugus-launcher');
    fs.mkdirSync(flatpakCfgDir, { recursive: true });
    fs.writeFileSync(
      path.join(flatpakCfgDir, 'config.json'),
      JSON.stringify({ 'default-prefix': defaultPfxRoot }, null, 4),
    );

    const luaHarness = `
local backend_path = ${JSON.stringify(BACKEND_PATH)}
local fake_zip = ${JSON.stringify(fakeZip)}
local zip_sha = ${JSON.stringify(zipSha)}
local steam_lib = ${JSON.stringify(steamLib)}
local home_dir = ${JSON.stringify(homeDir)}
local data_root = ${JSON.stringify(dataRoot)}
local default_pfx_root = ${JSON.stringify(defaultPfxRoot)}

local function sh_q(s) return "'" .. tostring(s):gsub("'", "'\\\\''") .. "'" end

local utils_mod = {
  exec = function(cmd)
    local wrapped = "{ " .. cmd .. "; }; printf '\\n__RC__%d' $?"
    local p = io.popen(wrapped, "r")
    if not p then return nil, 1 end
    local raw = p:read("*a") or ""
    p:close()
    local out, rc = raw:match("^(.*)\\n__RC__(%d+)$")
    if not rc then return raw, 1 end
    return out, tonumber(rc)
  end
}

local fs_mod = {
  exists = function(p) local _, c = utils_mod.exec("test -e " .. sh_q(p)); return c == 0 end,
  is_directory = function(p) local _, c = utils_mod.exec("test -d " .. sh_q(p)); return c == 0 end,
  is_file = function(p) local _, c = utils_mod.exec("test -f " .. sh_q(p)); return c == 0 end,
  create_directories = function(p) local _, c = utils_mod.exec("mkdir -p " .. sh_q(p)); return c == 0 end,
  remove = function(p) local _, c = utils_mod.exec("rm -f " .. sh_q(p) .. " 2>/dev/null || rmdir " .. sh_q(p) .. " 2>/dev/null"); return c == 0 end,
  remove_all = function(p) local _, c = utils_mod.exec("rm -rf " .. sh_q(p)); return (c == 0 and 1 or 0), (c ~= 0 and "rm failed" or nil) end,
  rename = function(a, b, throw_error)
    local ok, err = os.rename(a, b)
    if not ok then
      if throw_error then error(err) end
      return nil, err
    end
    return true
  end,
  canonical = function(p)
    local out, c = utils_mod.exec("readlink -f " .. sh_q(p))
    if c == 0 and out and out ~= "" then return out end
    return nil, "fail"
  end,
  list = function(p)
    local out, c = utils_mod.exec("ls -A1 " .. sh_q(p) .. " 2>/dev/null")
    if c ~= 0 then return nil, "cannot list" end
    local items = {}
    for line in out:gmatch("[^\\n]+") do
      local full = p .. "/" .. line
      local _, fc = utils_mod.exec("test -f " .. sh_q(full))
      table.insert(items, { name = line, path = full, is_file = (fc == 0) })
    end
    return items
  end,
}

local json_mod = {
  encode = function(tbl)
    local ser
    ser = function(v)
      local t = type(v)
      if t == "string" then
        return '"' .. v:gsub("\\\\", "\\\\\\\\"):gsub('"', '\\\\"'):gsub("\\n", "\\\\n"):gsub("\\r", "\\\\r") .. '"'
      elseif t == "number" or t == "boolean" then return tostring(v)
      elseif t == "table" then
        local is_arr = (#v > 0)
        if is_arr then
          local parts = {}
          for i = 1, #v do table.insert(parts, ser(v[i])) end
          return "[" .. table.concat(parts, ",") .. "]"
        else
          local parts = {}
          for k, val in pairs(v) do table.insert(parts, ser(tostring(k)) .. ":" .. ser(val)) end
          return "{" .. table.concat(parts, ",") .. "}"
        end
      end
      return "null"
    end
    return ser(tbl)
  end,
  decode = function(str)
    local cmd = "python3 -c " .. sh_q([[
import json, sys
def emit(v):
    if v is None: return "nil"
    if isinstance(v, bool): return "true" if v else "false"
    if isinstance(v, (int, float)): return repr(v)
    if isinstance(v, str):
        return '"' + v.replace('\\\\', '\\\\\\\\').replace('"', '\\\\"').replace('\\n', '\\\\n').replace('\\r', '\\\\r') + '"'
    if isinstance(v, list): return "{" + ",".join(emit(x) for x in v) + "}"
    if isinstance(v, dict): return "{" + ",".join("[" + emit(str(k)) + "]=" + emit(val) for k, val in v.items()) + "}"
    return "nil"
print("return " + emit(json.loads(sys.stdin.read())))
]])
    local tmp = os.tmpname()
    local f = assert(io.open(tmp, "wb"))
    f:write(str)
    f:close()
    local out, c = utils_mod.exec(cmd .. " < " .. sh_q(tmp))
    os.remove(tmp)
    assert(c == 0, "decode failed: " .. tostring(out))
    return assert(loadstring(out))()
  end,
}

local http_mod = {
  get = function(url)
    if url:find("releases/latest", 1, true) then
      return {
        status = 200,
        body = json_mod.encode({
          tag_name = "FG-V.B20",
          assets = {
            {
              name = "anr-fg-V.B20-addon.zip",
              browser_download_url = "https://github.com/apex-compute/ANR/releases/download/FG-V.B20/anr-fg-V.B20-addon.zip",
              digest = "sha256:" .. zip_sha,
            }
          }
        })
      }
    end
    return { status = 404, body = "" }
  end,
  download = function(_, dest)
    local _, c = utils_mod.exec("cp " .. sh_q(fake_zip) .. " " .. sh_q(dest))
    return { success = (c == 0), status = 200, bytes_written = 123 }
  end,
}

package.preload["millennium"] = function() return { version = function() return "3.0" end, ready = function() end } end
package.preload["fs"] = function() return fs_mod end
package.preload["http"] = function() return http_mod end
package.preload["json"] = function() return json_mod end
package.preload["logger"] = function() return { info = function() end, warn = function() end } end
package.preload["utils"] = function() return utils_mod end

local backend = dofile(backend_path)

-- 1) Read and update native Faugus game preserving empty arrays and Unicode
local g = backend.get_faugus_game({ gameId = "cyber", isFlatpak = false })
assert(g.ok == true and g.found == true and g.game.isFlatpak == false)
assert(g.game.resolvedPrefix == home_dir .. "/Faugus/cyberpunk", "bad resolvedPrefix: " .. tostring(g.game.resolvedPrefix))

local upd = backend.update_faugus_game({
  gameId = "cyber",
  isFlatpak = false,
  launchArguments = "PROTON_HUD=2 gamemoderun gamescope -W 1920 -H 1080 --",
  gameArguments = "-dx12 -novid",
})
assert(upd.ok == true, "update failed: " .. tostring(upd.error))

local raw_games = io.open(data_root .. "/faugus-launcher/games.json", "rb"):read("*a")
assert(raw_games:find('"tags": []', 1, true), "empty tags array must stay []")
assert(raw_games:find("ação RPG", 1, true), "Unicode must be preserved")
assert(raw_games:find('"gamemode": false', 1, true), "gamemode must be cleared")
assert(raw_games:find('"mangohud": false', 1, true), "mangohud must be cleared")
assert(raw_games:find('"wayland": false', 1, true), "wayland must be cleared")
assert(raw_games:find('"wow64": false', 1, true), "wow64 must be cleared")
assert(raw_games:find('"game_arguments": "-dx12 -novid"', 1, true), "game_arguments not updated")

-- 2) Install ANR for native Faugus game -> uses drive_c/ directly without creating real pfx/
local anr_cyber = backend.install_anr({ appId = 3100000001, faugusGameId = "cyber", faugusFlatpak = false })
assert(anr_cyber.ok == true, "install_anr cyber failed: " .. tostring(anr_cyber.error))
assert(anr_cyber.installedPath == home_dir .. "/Faugus/cyberpunk/drive_c/windows/system32/umu/OptiScaler/custom/Apex Neural Rendering FG")
assert(not fs_mod.exists(home_dir .. "/Faugus/cyberpunk/pfx"), "must not create real pfx/ directory")

-- 3) Refuse Linux-Native runner for ANR
local anr_native = backend.install_anr({ appId = 3100000002, faugusGameId = "native-game", faugusFlatpak = false })
assert(anr_native.ok == false and tostring(anr_native.error):find("Linux%-Native"), "expected Linux-Native refusal")

-- 4) Shared prefix between 2 Flatpak Faugus games (explicit vs empty prefix -> default-prefix/default)
local anr_s1 = backend.install_anr({ appId = 3100000011, faugusGameId = "shared-1", faugusFlatpak = true })
local anr_s2 = backend.install_anr({ appId = 3100000012, faugusGameId = "shared-2", faugusFlatpak = true })
assert(anr_s1.ok == true and anr_s2.ok == true)
assert(anr_s1.installedPath == default_pfx_root .. "/default/drive_c/windows/system32/umu/OptiScaler/custom/Apex Neural Rendering FG")
assert(anr_s2.installedPath == anr_s1.installedPath, "both must resolve to shared default prefix")

-- Create OptiScaler.ini after install with ANR values so reconcile removes them
local shared_ini = default_pfx_root .. "/default/drive_c/windows/system32/umu/OptiScaler.ini"
local sf = assert(io.open(shared_ini, "wb"))
sf:write("[FrameGen]\\nFGInput=nvngxfg\\nFGNvngxReplacement=Apex Neural Rendering FG\\nDisableHudless=false\\nKeepMe=yes\\n")
sf:close()

-- Remove shared-1 -> shared files MUST remain for shared-2
local rem_s1 = backend.remove_anr({ appId = 3100000011, faugusGameId = "shared-1", faugusFlatpak = true })
assert(rem_s1.ok == true)
assert(fs_mod.is_directory(anr_s2.installedPath), "shared ANR files must remain while shared-2 uses them")

-- Remove cyber from native, delete shared-2 from flatpak games.json, run reconcile_anr
assert(backend.remove_anr({ appId = 3100000001, faugusGameId = "cyber", faugusFlatpak = false }).ok == true)
local fp_json_path = home_dir .. "/.var/app/io.github.Faugus.faugus-launcher/data/faugus-launcher/games.json"
local fpf = assert(io.open(fp_json_path, "wb")); fpf:write("[]"); fpf:close()
local rec = backend.reconcile_anr({ libraryPaths = { steam_lib }, installedAppIds = {}, keepCacheIfEmpty = false })
assert(rec.ok == true and rec.remainingCount == 0 and rec.prunedCache == true, "expected full cleanup on reconcile")
assert(not fs_mod.exists(anr_s2.installedPath), "shared ANR folder must be deleted when last Faugus game removed")
assert(not fs_mod.exists(anr_s2.cacheDir), "shared ANR cache must be pruned")
local ini_after = io.open(shared_ini, "rb"):read("*a")
assert(not ini_after:find("FGNvngxReplacement=", 1, true), "FGNvngxReplacement must be removed")
assert(ini_after:find("KeepMe=yes", 1, true), "unrelated key must stay")
`;

    execFileSync('luajit', ['-e', luaHarness], {
      env: {
        ...process.env,
        HOME: homeDir,
        XDG_CACHE_HOME: cacheRoot,
        XDG_CONFIG_HOME: configRoot,
        XDG_DATA_HOME: dataRoot,
      },
      stdio: 'pipe',
    });
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});

test('backend/main.lua funciona 100% em LuaJIT (-joff) sem python3, sha256sum ou unzip', () => {
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'plm-pure-lua-'));
  try {
    const homeDir = path.join(tmpRoot, 'home');
    const cacheRoot = path.join(tmpRoot, 'cache');
    const configRoot = path.join(tmpRoot, 'config');
    const dataRoot = path.join(tmpRoot, 'data');
    const faugusDataDir = path.join(dataRoot, 'faugus-launcher');
    const faugusCfgDir = path.join(configRoot, 'faugus-launcher');
    fs.mkdirSync(faugusDataDir, { recursive: true });
    fs.mkdirSync(faugusCfgDir, { recursive: true });

    const gamesPath = path.join(faugusDataDir, 'games.json');
    const originalGames = [
      {
        gameid: 'death-stranding',
        title: 'Death Stranding',
        path: '/games/DS/ds.exe',
        prefix: path.join(homeDir, 'Faugus/death-stranding'),
        runner: 'Proton-Wineland Latest',
        launch_arguments: 'OLD=1',
        game_arguments: '',
        gamemode: true,
        mangohud: true,
        wayland: true,
        wow64: true,
        ratio: 1.5,
        playtime: 42,
        nullable: null,
        emptyObj: {},
        emptyArr: [],
        note: 'ação RPG "quoted" \\ slash\nline2',
      },
      {
        gameid: 'other-game',
        title: 'Other Game',
        path: '/games/other.exe',
        prefix: '',
        runner: 'Proton-Wineland Latest',
        launch_arguments: 'KEEP=1',
        game_arguments: '-foo',
      },
    ];
    fs.writeFileSync(gamesPath, JSON.stringify(originalGames, null, 4));

    // Create ~128 KiB binary with repeating/overlapping patterns (dynamic Huffman + LZ77 overlap),
    // a tiny deflated file (fixed Huffman), a stored file, and nr_fg.ini.
    const bigDll = Buffer.alloc(131072);
    for (let i = 0; i < bigDll.length; i++) {
      if (i < 16384) bigDll[i] = 0x41; // long RLE overlap
      else if (i < 65536) bigDll[i] = (i % 3) + 0x30; // short repeating dist=3
      else if (i < 98304) bigDll[i] = (i * 37 + (i >> 3)) & 0xff; // pseudo-random
      else bigDll[i] = bigDll[i - 32768] ^ ((i & 7) === 0 ? 0xff : 0);
    }
    const bigDllPath = path.join(tmpRoot, 'big.dll');
    fs.writeFileSync(bigDllPath, bigDll);

    const validZip = path.join(tmpRoot, 'anr-fg-V.B20-addon.zip');
    const traversalZip = path.join(tmpRoot, 'traversal.zip');
    const symlinkZip = path.join(tmpRoot, 'symlink.zip');

    execFileSync('python3', [
      '-c',
      `import sys, zipfile
big = open(sys.argv[1], 'rb').read()
with zipfile.ZipFile(sys.argv[2], 'w') as zf:
    zi_big = zipfile.ZipInfo('Apex Neural Rendering FG/dlssg/nvngx_dlssg.dll')
    zi_big.compress_type = zipfile.ZIP_DEFLATED
    zf.writestr(zi_big, big)
    zi_small = zipfile.ZipInfo('Apex Neural Rendering FG/dlssg/small.txt')
    zi_small.compress_type = zipfile.ZIP_DEFLATED
    zf.writestr(zi_small, b'hello deflate')
    zi_stored = zipfile.ZipInfo('Apex Neural Rendering FG/dlssg/stored.bin')
    zi_stored.compress_type = zipfile.ZIP_STORED
    zf.writestr(zi_stored, b'RAW_STORED_BYTES_0123456789')
    zi_ini = zipfile.ZipInfo('Apex Neural Rendering FG/dlssg/nr_fg.ini')
    zi_ini.compress_type = zipfile.ZIP_DEFLATED
    zf.writestr(zi_ini, b'path = auto\\nmax_generated = 5\\n')

with zipfile.ZipFile(sys.argv[3], 'w') as zf:
    zf.writestr('Apex Neural Rendering FG/../escape.dll', b'BAD')

with zipfile.ZipFile(sys.argv[4], 'w') as zf:
    zi = zipfile.ZipInfo('Apex Neural Rendering FG/dlssg/evil.dll')
    zi.create_system = 3
    zi.external_attr = 0o120777 << 16
    zf.writestr(zi, b'/etc/passwd')
`,
      bigDllPath,
      validZip,
      traversalZip,
      symlinkZip,
    ]);

    const expectedSha = crypto.createHash('sha256').update(fs.readFileSync(validZip)).digest('hex');
    const badTraversalSha = crypto
      .createHash('sha256')
      .update(fs.readFileSync(traversalZip))
      .digest('hex');
    const badSymlinkSha = crypto
      .createHash('sha256')
      .update(fs.readFileSync(symlinkZip))
      .digest('hex');

    const luaHarness = `
local backend_path = ${JSON.stringify(BACKEND_PATH)}
local valid_zip = ${JSON.stringify(validZip)}
local traversal_zip = ${JSON.stringify(traversalZip)}
local symlink_zip = ${JSON.stringify(symlinkZip)}
local valid_sha = ${JSON.stringify(expectedSha)}
local traversal_sha = ${JSON.stringify(badTraversalSha)}
local symlink_sha = ${JSON.stringify(badSymlinkSha)}
local games_path = ${JSON.stringify(gamesPath)}
local home_dir = ${JSON.stringify(homeDir)}
local big_dll_path = ${JSON.stringify(bigDllPath)}

local active_zip = valid_zip
local active_sha = valid_sha
local active_asset = "anr-fg-V.B20-addon.zip"
local active_tag = "FG-V.B20"

local function sh_q(s) return "'" .. tostring(s):gsub("'", "'\\\\''") .. "'" end

local function real_exec(cmd)
  local wrapped = "{ " .. cmd .. "; }; printf '\\n__RC__%d' $?"
  local p = io.popen(wrapped, "r")
  if not p then return nil, 1 end
  local raw = p:read("*a") or ""
  p:close()
  local out, rc = raw:match("^(.*)\\n__RC__(%d+)$")
  if not rc then return raw, 1 end
  return out, tonumber(rc)
end

-- Block python3, sha256sum, and unzip just like a minimal Steam Flatpak/SLR environment.
local utils_mod = {
  exec = function(cmd)
    if cmd:match("^%s*python3%s") or cmd:find("python3 -c", 1, true) then
      return "sh: 1: python3: not found", 127
    end
    if cmd:match("^%s*sha256sum%s") then
      return "sh: 1: sha256sum: not found", 127
    end
    if cmd:match("^%s*unzip%s") then
      return "sh: 1: unzip: not found", 127
    end
    return real_exec(cmd)
  end
}

local fs_mod = {
  exists = function(p) local _, c = real_exec("test -e " .. sh_q(p)); return c == 0 end,
  is_directory = function(p) local _, c = real_exec("test -d " .. sh_q(p)); return c == 0 end,
  is_file = function(p) local _, c = real_exec("test -f " .. sh_q(p)); return c == 0 end,
  create_directories = function(p) local _, c = real_exec("mkdir -p " .. sh_q(p)); return c == 0 end,
  remove = function(p) local _, c = real_exec("rm -f " .. sh_q(p) .. " 2>/dev/null || rmdir " .. sh_q(p) .. " 2>/dev/null"); return c == 0 end,
  remove_all = function(p) local _, c = real_exec("rm -rf " .. sh_q(p)); return (c == 0 and 1 or 0), (c ~= 0 and "rm failed" or nil) end,
  rename = function(a, b, throw_error)
    local ok, err = os.rename(a, b)
    if not ok then
      if throw_error then error(err) end
      return nil, err
    end
    return true
  end,
  canonical = function(p)
    local out, c = real_exec("readlink -f " .. sh_q(p))
    if c == 0 and out and out ~= "" then return out end
    return nil, "fail"
  end,
  list = function(p)
    local out, c = real_exec("ls -A1 " .. sh_q(p) .. " 2>/dev/null")
    if c ~= 0 then return nil, "cannot list" end
    local items = {}
    for line in out:gmatch("[^\\n]+") do
      local full = p .. "/" .. line
      local _, fc = real_exec("test -f " .. sh_q(full))
      table.insert(items, { name = line, path = full, is_file = (fc == 0) })
    end
    return items
  end,
}

-- Delegate JSON mock only inside test harness for RPC manifest encoding/decoding; backend must not call python3.
local json_mod = {
  encode = function(tbl)
    local ser
    ser = function(v)
      local t = type(v)
      if t == "string" then
        return '"' .. v:gsub("\\\\", "\\\\\\\\"):gsub('"', '\\\\"'):gsub("\\n", "\\\\n"):gsub("\\r", "\\\\r") .. '"'
      elseif t == "number" or t == "boolean" then return tostring(v)
      elseif t == "table" then
        local is_arr = (#v > 0)
        if is_arr then
          local parts = {}
          for i = 1, #v do table.insert(parts, ser(v[i])) end
          return "[" .. table.concat(parts, ",") .. "]"
        else
          local parts = {}
          for k, val in pairs(v) do table.insert(parts, ser(tostring(k)) .. ":" .. ser(val)) end
          return "{" .. table.concat(parts, ",") .. "}"
        end
      end
      return "null"
    end
    return ser(tbl)
  end,
  decode = function(str)
    local cmd = "python3 -c " .. sh_q([[
import json, sys
def emit(v):
    if v is None: return "nil"
    if isinstance(v, bool): return "true" if v else "false"
    if isinstance(v, (int, float)): return repr(v)
    if isinstance(v, str):
        return '"' + v.replace('\\\\', '\\\\\\\\').replace('"', '\\\\"').replace('\\n', '\\\\n').replace('\\r', '\\\\r') + '"'
    if isinstance(v, list): return "{" + ",".join(emit(x) for x in v) + "}"
    if isinstance(v, dict): return "{" + ",".join("[" + emit(str(k)) + "]=" + emit(val) for k, val in v.items()) + "}"
    return "nil"
print("return " + emit(json.loads(sys.stdin.read())))
]])
    local tmp = os.tmpname()
    local f = assert(io.open(tmp, "wb"))
    f:write(str)
    f:close()
    local out, c = real_exec(cmd .. " < " .. sh_q(tmp))
    os.remove(tmp)
    assert(c == 0, "harness decode failed: " .. tostring(out))
    return assert(loadstring(out))()
  end,
}

local http_mod = {
  get = function(url)
    if url:find("releases/latest", 1, true) then
      return {
        status = 200,
        body = json_mod.encode({
          tag_name = active_tag,
          assets = {
            {
              name = active_asset,
              browser_download_url = "https://github.com/apex-compute/ANR/releases/download/" .. active_tag .. "/" .. active_asset,
              digest = "sha256:" .. active_sha,
            }
          }
        })
      }
    end
    return { status = 404, body = "" }
  end,
  download = function(_, dest)
    local _, c = real_exec("cp " .. sh_q(active_zip) .. " " .. sh_q(dest))
    return { success = (c == 0), status = 200, bytes_written = 123 }
  end,
}

package.preload["millennium"] = function() return { version = function() return "3.0" end, ready = function() end } end
package.preload["fs"] = function() return fs_mod end
package.preload["http"] = function() return http_mod end
package.preload["json"] = function() return json_mod end
package.preload["logger"] = function() return { info = function() end, warn = function() end } end
package.preload["utils"] = function() return utils_mod end

local backend = dofile(backend_path)

-- 1) update_faugus_game without python3
local upd = backend.update_faugus_game({
  gameId = "death-stranding",
  isFlatpak = false,
  launchArguments = "PROTON_UPSCALER_UPGRADE=1 PROTON_HUD=3,hide",
  gameArguments = "-dx12",
})
assert(upd.ok == true, "update_faugus_game failed without python3: " .. tostring(upd.error))

-- 2) install_anr (pure Lua SHA-256 + pure Lua ZIP/DEFLATE/CRC-32)
local inst = backend.install_anr({ appId = 2888641881, faugusGameId = "death-stranding", faugusFlatpak = false })
assert(inst.ok == true, "install_anr failed without python3/sha256sum: " .. tostring(inst.error))

local expected_big = io.open(big_dll_path, "rb"):read("*a")
local actual_big = io.open(inst.installedPath .. "/dlssg/nvngx_dlssg.dll", "rb"):read("*a")
assert(#actual_big == #expected_big and actual_big == expected_big, "deflated big.dll mismatch")
assert(io.open(inst.installedPath .. "/dlssg/small.txt", "rb"):read("*a") == "hello deflate", "small.txt mismatch")
assert(io.open(inst.installedPath .. "/dlssg/stored.bin", "rb"):read("*a") == "RAW_STORED_BYTES_0123456789", "stored.bin mismatch")

-- Reinstall must preserve customized nr_fg.ini
local ini_path = inst.installedPath .. "/dlssg/nr_fg.ini"
local f = assert(io.open(ini_path, "wb")); f:write("path = dp4a\\n"); f:close()
local reinst = backend.install_anr({ appId = 2888641881, faugusGameId = "death-stranding", faugusFlatpak = false })
assert(reinst.ok == true)
assert(io.open(ini_path, "rb"):read("*a") == "path = dp4a\\n", "nr_fg.ini was overwritten")

-- 3) Reject malicious traversal zip
active_zip = traversal_zip
active_sha = traversal_sha
active_asset = "anr-fg-V.B21-addon.zip"
active_tag = "FG-V.B21"
local bad1 = backend.install_anr({ appId = 2888641881, faugusGameId = "death-stranding", faugusFlatpak = false, forceUpdate = true })
assert(bad1.ok == false, "traversal zip must be rejected")

-- 4) Reject malicious symlink zip
active_zip = symlink_zip
active_sha = symlink_sha
active_asset = "anr-fg-V.B22-addon.zip"
active_tag = "FG-V.B22"
local bad2 = backend.install_anr({ appId = 2888641881, faugusGameId = "death-stranding", faugusFlatpak = false, forceUpdate = true })
assert(bad2.ok == false, "symlink zip must be rejected")
`;

    execFileSync('luajit', ['-joff', '-e', luaHarness], {
      env: {
        ...process.env,
        HOME: homeDir,
        XDG_CACHE_HOME: cacheRoot,
        XDG_CONFIG_HOME: configRoot,
        XDG_DATA_HOME: dataRoot,
      },
      stdio: 'pipe',
    });

    const updatedRaw = fs.readFileSync(gamesPath, 'utf8');
    assert.ok(updatedRaw.includes('"emptyObj": {}'), 'emptyObj must stay {}');
    assert.ok(updatedRaw.includes('"emptyArr": []'), 'emptyArr must stay []');
    assert.ok(updatedRaw.includes('"nullable": null'), 'nullable must stay null');
    assert.ok(updatedRaw.includes('"ratio": 1.5'), 'float 1.5 must be preserved');
    assert.ok(updatedRaw.includes('"playtime": 42'), 'int 42 must be preserved');
    assert.ok(updatedRaw.includes('ação RPG \\"quoted\\" \\\\ slash\\nline2'), 'Unicode/escapes preserved');
    const parsedGames = JSON.parse(updatedRaw);
    assert.equal(Object.keys(parsedGames[0])[0], 'gameid', 'key order must be preserved');
    assert.equal(parsedGames[0].launch_arguments, 'PROTON_UPSCALER_UPGRADE=1 PROTON_HUD=3,hide');
    assert.equal(parsedGames[0].game_arguments, '-dx12');
    assert.equal(parsedGames[0].gamemode, false);
    assert.equal(parsedGames[0].mangohud, false);
    assert.equal(parsedGames[0].wayland, false);
    assert.equal(parsedGames[0].wow64, false);
    assert.equal(parsedGames[1].launch_arguments, 'KEEP=1');
    assert.equal(parsedGames[1].game_arguments, '-foo');
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});

test('backend/main.lua purge_all_data remove ANR de prefixos compartilhados, cache e profiles.json e restaura OptiScaler.ini', () => {
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'plm-purge-test-'));
  try {
    const homeDir = path.join(tmpRoot, 'home');
    const cacheRoot = path.join(tmpRoot, 'cache');
    const configRoot = path.join(tmpRoot, 'config');
    const sharedCustomDir = path.join(tmpRoot, 'shared-pfx/drive_c/windows/system32/umu/OptiScaler/custom');
    const sharedDest = path.join(sharedCustomDir, 'Apex Neural Rendering FG');
    const sharedIni = path.join(tmpRoot, 'shared-pfx/drive_c/windows/system32/umu/OptiScaler.ini');
    const separateCustomDir = path.join(tmpRoot, 'sep-pfx/drive_c/windows/system32/umu/OptiScaler/custom');
    const separateDest = path.join(separateCustomDir, 'Apex Neural Rendering FG');
    const anrCacheDir = path.join(cacheRoot, 'proton-launch-manager/anr');
    const cfgDir = path.join(configRoot, 'millennium/plugins/launch-manager');
    const profilesPath = path.join(cfgDir, 'profiles.json');

    fs.mkdirSync(path.join(sharedDest, 'dlssg'), { recursive: true });
    fs.writeFileSync(path.join(sharedDest, 'dlssg/nvngx_dlssg.dll'), 'DLL');
    fs.writeFileSync(
      path.join(sharedDest, 'nr_fg_install.json'),
      JSON.stringify({
        optiscaler_ini: sharedIni,
        ini_existed: true,
        before: { FGInput: 'auto', FGNvngxReplacement: '', DisableHudless: 'true' },
      }),
    );
    fs.writeFileSync(
      sharedIni,
      '[FrameGen]\nFGInput=nvngxfg\nFGNvngxReplacement=Apex Neural Rendering FG\nDisableHudless=false\n',
    );

    fs.mkdirSync(path.join(separateDest, 'dlssg'), { recursive: true });
    fs.writeFileSync(path.join(separateDest, 'dlssg/nvngx_dlssg.dll'), 'DLL2');
    fs.writeFileSync(
      path.join(separateDest, 'nr_fg_install.json'),
      JSON.stringify({ optiscaler_ini: path.join(tmpRoot, 'sep-missing.ini'), ini_existed: false, before: {} }),
    );

    fs.mkdirSync(anrCacheDir, { recursive: true });
    fs.writeFileSync(path.join(anrCacheDir, 'anr-fg-V.B20-addon.zip'), 'ZIP');
    fs.writeFileSync(
      path.join(anrCacheDir, 'manifest.json'),
      JSON.stringify({
        tag: 'FG-V.B20',
        asset: 'anr-fg-V.B20-addon.zip',
        installed_apps: {
          '100': { destDir: sharedDest, umuDir: path.dirname(sharedIni), tag: 'FG-V.B20' },
          '200': { destDir: sharedDest, umuDir: path.dirname(sharedIni), tag: 'FG-V.B20' },
          '300': { destDir: separateDest, umuDir: path.dirname(path.dirname(separateCustomDir)), tag: 'FG-V.B20' },
        },
      }),
    );

    fs.mkdirSync(cfgDir, { recursive: true });
    fs.writeFileSync(profilesPath, JSON.stringify({ version: 1, global: {}, apps: {} }));

    const luaHarness = `
local backend_path = ${JSON.stringify(BACKEND_PATH)}
local function exists(p)
	local f = io.open(p, "rb")
	if f then f:close(); return true end
	return os.execute("test -e " .. string.format("%q", p)) == 0
end
local function is_dir(p) return os.execute("test -d " .. string.format("%q", p)) == 0 end
local function is_file(p) return os.execute("test -f " .. string.format("%q", p)) == 0 end
local fs_mod = {
	exists = exists,
	is_directory = is_dir,
	is_file = is_file,
	create_directories = function(p) return os.execute("mkdir -p " .. string.format("%q", p)) == 0 end,
	remove = function(p) return os.remove(p) ~= nil end,
	remove_all = function(p)
		if os.execute("rm -rf " .. string.format("%q", p)) == 0 then return 1 end
		return 0, "rm failed"
	end,
	list = function(p)
		local out = {}
		local h = io.popen("ls -A1 " .. string.format("%q", p) .. " 2>/dev/null")
		if h then
			for name in h:lines() do
				local full = p .. "/" .. name
				table.insert(out, { path = full, is_file = is_file(full), is_directory = is_dir(full) })
			end
			h:close()
		end
		return out
	end,
}
local function json_decode_simple(s)
	-- Use node? No, pure tiny stub: backend loads manifest via json.decode!
	-- Better: parse via helper injected from JS below.
	return _G.__TEST_JSON_DECODE(s)
end
local json_mod = {
	decode = json_decode_simple,
	encode = function(v)
		if type(v) == "table" then return "{}" end
		return tostring(v)
	end,
}
package.preload["millennium"] = function() return { version = function() return "3.0.0" end, ready = function() end } end
package.preload["fs"] = function() return fs_mod end
package.preload["http"] = function() return {} end
package.preload["json"] = function() return json_mod end
package.preload["logger"] = function() return { info = function() end, warn = function() end, error = function() end } end
package.preload["utils"] = function() return {
	get_env = function(k) return os.getenv(k) end,
	exec = function(cmd)
		local h = io.popen(cmd)
		local out = h and h:read("*a") or ""
		local ok = h and h:close()
		return out, ok and 0 or 1
	end,
} end

_G.__TEST_JSON_DECODE = function(s)
	if s:find("installed_apps") then
		return {
			tag = "FG-V.B20",
			asset = "anr-fg-V.B20-addon.zip",
			installed_apps = {
				["100"] = { destDir = ${JSON.stringify(sharedDest)}, umuDir = ${JSON.stringify(path.dirname(sharedIni))}, tag = "FG-V.B20" },
				["200"] = { destDir = ${JSON.stringify(sharedDest)}, umuDir = ${JSON.stringify(path.dirname(sharedIni))}, tag = "FG-V.B20" },
				["300"] = { destDir = ${JSON.stringify(separateDest)}, umuDir = ${JSON.stringify(path.dirname(path.dirname(separateCustomDir)))}, tag = "FG-V.B20" },
			},
		}
	end
	if s:find("optiscaler_ini") and s:find("auto") then
		return {
			optiscaler_ini = ${JSON.stringify(sharedIni)},
			ini_existed = true,
			before = { FGInput = "auto", FGNvngxReplacement = "", DisableHudless = "true" },
		}
	end
	return { optiscaler_ini = "", ini_existed = false, before = {} }
end

local backend = dofile(backend_path)
local res = backend.purge_all_data()
assert(res.ok == true, "purge_all_data failed")
assert(res.removedAnrApps == 3, "expected 3 removed apps, got " .. tostring(res.removedAnrApps))
assert(res.removedCache == true, "expected removedCache=true")
assert(res.removedProfilesFile == true, "expected removedProfilesFile=true")
assert(not exists(${JSON.stringify(sharedDest)}), "shared ANR dir should be gone")
assert(not exists(${JSON.stringify(separateDest)}), "separate ANR dir should be gone")
assert(not exists(${JSON.stringify(anrCacheDir)}), "ANR cache dir should be gone")
assert(not exists(${JSON.stringify(profilesPath)}), "profiles.json should be gone")
`;

    execFileSync('luajit', ['-e', luaHarness], {
      env: {
        ...process.env,
        HOME: homeDir,
        XDG_CACHE_HOME: cacheRoot,
        XDG_CONFIG_HOME: configRoot,
      },
      stdio: 'pipe',
    });

    const restoredIni = fs.readFileSync(sharedIni, 'utf8');
    assert.ok(restoredIni.includes('FGInput=auto'), 'FGInput should be restored to auto');
    assert.ok(restoredIni.includes('DisableHudless=true'), 'DisableHudless should be restored to true');
    assert.equal(restoredIni.includes('FGNvngxReplacement='), false, 'FGNvngxReplacement should be removed');
    assert.equal(fs.existsSync(cfgDir), false, 'empty config dir should be removed');
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});
