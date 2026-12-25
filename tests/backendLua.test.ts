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
  'ffi',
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
  assert.match(source, /function\s+get_proton_manager_state\s*\(/);
  assert.match(source, /function\s+get_proton_releases\s*\(/);
  assert.match(source, /function\s+refresh_proton_releases\s*\(/);
  assert.match(source, /function\s+update_proton_settings\s*\(/);
  assert.match(source, /function\s+install_proton_release\s*\(/);
  assert.match(source, /function\s+install_proton_latest\s*\(/);
  assert.match(source, /function\s+remove_proton_tool\s*\(/);
  assert.match(source, /function\s+cancel_proton_job\s*\(/);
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

function createFakeProtonArchive(
  tmpRoot: string,
  folderName: string,
  internalVdfName: string,
  displayName: string,
  timestamp: string,
  ext: '.tar.xz' | '.tar.gz',
): { archivePath: string; sha512: string; size: number } {
  const stage = path.join(tmpRoot, `src-${folderName}`);
  const pkgDir = path.join(stage, folderName);
  fs.mkdirSync(pkgDir, { recursive: true });
  fs.writeFileSync(
    path.join(pkgDir, 'compatibilitytool.vdf'),
    `"compatibilitytools"\n{\n  "compat_tools"\n  {\n    "${internalVdfName}"\n    {\n      "install_path" "."\n      "display_name" "${displayName}"\n      "from_oslist" "windows"\n      "to_oslist" "linux"\n    }\n  }\n}\n`,
  );
  fs.writeFileSync(path.join(pkgDir, 'version'), `${timestamp} ${displayName}\n`);
  fs.writeFileSync(path.join(pkgDir, 'proton'), '#!/bin/sh\necho ok\n');

  const archivePath = path.join(tmpRoot, `${folderName}${ext}`);
  const tarFlag = ext === '.tar.xz' ? '-cJf' : '-czf';
  execFileSync('tar', [tarFlag, archivePath, '-C', stage, folderName]);
  const buf = fs.readFileSync(archivePath);
  const sha512 = crypto.createHash('sha512').update(buf).digest('hex');
  return { archivePath, sha512, size: buf.length };
}

test('backend/main.lua Proton Manager: parsing GE/Salkim, SHA-512, rotação de 2 versões, compat_log e purge seguro', () => {
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'plm-pm-test-'));
  try {
    const homeDir = path.join(tmpRoot, 'home');
    const configRoot = path.join(tmpRoot, 'config');
    const steamRoot = path.join(tmpRoot, 'steam');
    const compatDir = path.join(steamRoot, 'compatibilitytools.d');
    const logsDir = path.join(steamRoot, 'logs');
    const fakeProc = path.join(tmpRoot, 'proc');
    fs.mkdirSync(compatDir, { recursive: true });
    fs.mkdirSync(logsDir, { recursive: true });
    fs.mkdirSync(fakeProc, { recursive: true });
    fs.mkdirSync(homeDir, { recursive: true });
    fs.mkdirSync(configRoot, { recursive: true });

    // Create archives for Salkim v1, v2, v3 (x86_64_v3) + x86_64 + wow64 and GE v1, v2, v3.
    const s1 = createFakeProtonArchive(tmpRoot, 'proton-wineland-11.0-20261201-x86_64_v3', 'proton-wineland-11.0-20261201-x86_64_v3-proton', 'proton-wineland-11.0-20261201-x86_64_v3', '1700000001', '.tar.xz');
    const s2 = createFakeProtonArchive(tmpRoot, 'proton-wineland-11.0-20261210-x86_64_v3', 'proton-wineland-11.0-20261210-x86_64_v3-proton', 'proton-wineland-11.0-20261210-x86_64_v3', '1700000002', '.tar.xz');
    const s3 = createFakeProtonArchive(tmpRoot, 'proton-wineland-11.0-20261220-x86_64_v3', 'proton-wineland-11.0-20261220-x86_64_v3-proton', 'proton-wineland-11.0-20261220-x86_64_v3', '1700000003', '.tar.xz');
    const s1Base = createFakeProtonArchive(tmpRoot, 'proton-wineland-11.0-20261201-x86_64', 'proton-wineland-11.0-20261201-x86_64-proton', 'proton-wineland-11.0-20261201-x86_64', '1700000001', '.tar.xz');
    const s1Wow = createFakeProtonArchive(tmpRoot, 'proton-wineland-11.0-20261201-x86_64_wow64', 'proton-wineland-11.0-20261201-x86_64_wow64-proton', 'proton-wineland-11.0-20261201-x86_64_wow64', '1700000001', '.tar.xz');

    const g1 = createFakeProtonArchive(tmpRoot, 'GE-Proton11-17-x86_64', 'GE-Proton11-17-x86_64', 'GE-Proton11-17-x86_64', '1700000101', '.tar.gz');
    const g2 = createFakeProtonArchive(tmpRoot, 'GE-Proton11-18-x86_64', 'GE-Proton11-18-x86_64', 'GE-Proton11-18-x86_64', '1700000102', '.tar.gz');
    const g3 = createFakeProtonArchive(tmpRoot, 'GE-Proton11-19-x86_64', 'GE-Proton11-19-x86_64', 'GE-Proton11-19-x86_64', '1700000103', '.tar.gz');

    // External build installed by ProtonUp-Qt + unmanaged tool Luxtorpeda.
    const extGe = path.join(compatDir, 'GE-Proton11-10-x86_64');
    fs.mkdirSync(extGe, { recursive: true });
    fs.writeFileSync(
      path.join(extGe, 'compatibilitytool.vdf'),
      '"compatibilitytools" { "compat_tools" { "GE-Proton11-10-x86_64" { "display_name" "GE-Proton11-10-x86_64" } } }',
    );
    const luxDir = path.join(compatDir, 'Luxtorpeda');
    fs.mkdirSync(luxDir, { recursive: true });
    fs.writeFileSync(
      path.join(luxDir, 'compatibilitytool.vdf'),
      '"compatibilitytools" { "compat_tools" { "luxtorpeda" { "display_name" "Luxtorpeda" } } }',
    );

    // Write compat_log.txt containing GE-Proton11-10-x86_64 (managed) and another tool name that isn't in managed dir.
    fs.writeFileSync(
      path.join(logsDir, 'compat_log.txt'),
      [
        '[2026-12-25 10:00:00] Client version: 1700000000',
        `[2026-12-25 10:00:01] Processing local tool list at ${compatDir}/GE-Proton11-10-x86_64/compatibilitytool.vdf...`,
        '[2026-12-25 10:00:01] Registering tool GE-Proton11-10-x86_64, AppID 0',
        `[2026-12-25 10:00:02] Processing local tool list at ${compatDir}/SomeRemovedUnmanagedTool/compatibilitytool.vdf...`,
        '[2026-12-25 10:00:02] Registering tool SomeRemovedUnmanagedTool, AppID 0',
      ].join('\r\n') + '\r\n',
    );

    // Create leftover scratch dir to confirm purge_all_data removes it while preserving Proton builds.
    fs.mkdirSync(path.join(compatDir, '.proton-manager.tmp'), { recursive: true });

    const fixtures = {
      s1, s2, s3, s1Base, s1Wow, g1, g2, g3,
    };
    const fixturesJsonPath = path.join(tmpRoot, 'fixtures.json');
    fs.writeFileSync(fixturesJsonPath, JSON.stringify(fixtures));

    const luaHarness = `
local backend_path = ${JSON.stringify(BACKEND_PATH)}
local steam_root = ${JSON.stringify(steamRoot)}
local compat_dir = ${JSON.stringify(compatDir)}
local fixtures_raw = io.open(${JSON.stringify(fixturesJsonPath)}, "rb"):read("*a")
local current_phase = 1
local bad_checksum = false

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
local function exists(p) local _, c = utils_mod.exec("test -e " .. sh_q(p)); return c == 0 end
local function is_dir(p) local _, c = utils_mod.exec("test -d " .. sh_q(p)); return c == 0 end
local function is_file(p) local _, c = utils_mod.exec("test -f " .. sh_q(p)); return c == 0 end
local fs_mod = {
  exists = exists,
  is_directory = is_dir,
  is_file = is_file,
  create_directories = function(p) local _, c = utils_mod.exec("mkdir -p " .. sh_q(p)); return c == 0 end,
  remove = function(p) local _, c = utils_mod.exec("rm -f " .. sh_q(p) .. " 2>/dev/null || rmdir " .. sh_q(p) .. " 2>/dev/null"); return c == 0 end,
  remove_all = function(p) local _, c = utils_mod.exec("rm -rf " .. sh_q(p)); return c == 0 and 1 or nil, c == 0 and nil or "rm failed" end,
  rename = function(a, b) return os.rename(a, b) end,
  canonical = function(p)
    local out, c = utils_mod.exec("readlink -f " .. sh_q(p))
    return c == 0 and (out:gsub("%s+$", "")) or p
  end,
  file_size = function(p)
    local out, c = utils_mod.exec("stat -c %s " .. sh_q(p))
    return c == 0 and tonumber(out) or nil
  end,
  last_write_time = function(p)
    local out, c = utils_mod.exec("stat -c %Y " .. sh_q(p))
    return c == 0 and tonumber(out) or nil
  end,
  space_info = function()
    return { capacity = 1e12, free = 1e11, available = 1e11 }
  end,
  list = function(p)
    local out, c = utils_mod.exec("ls -A1 " .. sh_q(p) .. " 2>/dev/null")
    if c ~= 0 then return nil, "cannot list" end
    local items = {}
    for name in out:gmatch("[^\\n]+") do
      local full = p .. "/" .. name
      table.insert(items, { name = name, path = full, is_file = is_file(full), is_directory = is_dir(full) })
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
    assert(code == 0, "decode failed: " .. tostring(out))
    return assert(loadstring(out))()
  end,
}

local fixtures = json_mod.decode(fixtures_raw)
local url_map = {}
local sha_map = {}
for _, info in pairs(fixtures) do
  local base = info.archivePath:match("([^/]+)$")
  local stem = base:gsub("%.tar%.[gx]z$", "")
  url_map["file://" .. info.archivePath] = info.archivePath
  sha_map["file://" .. info.archivePath:gsub(base .. "$", stem .. ".sha512sum")] = info.sha512
end

local function make_salkim_release(tag, assets)
  return { tag_name = tag, published_at = "2026-12-20T00:00:00Z", prerelease = false, draft = false, assets = assets }
end

local function asset_pair(info)
  local base = info.archivePath:match("([^/]+)$")
  local stem = base:gsub("%.tar%.[gx]z$", "")
  return {
    { name = base, browser_download_url = "file://" .. info.archivePath, size = info.size },
    { name = stem .. ".sha512sum", browser_download_url = "file://" .. info.archivePath:gsub(base .. "$", stem .. ".sha512sum"), size = 140 },
  }
end

local function merge_pairs(...)
  local out = {}
  for i = 1, select("#", ...) do
    local p = select(i, ...)
    for _, x in ipairs(p) do table.insert(out, x) end
  end
  return out
end

local http_mod = {
  get = function(url)
    if sha_map[url] then
      local h = bad_checksum and string.rep("a", 128) or sha_map[url]
      return { status = 200, body = h .. "  archive\\n" }
    end
    if url:find("salkim-api", 1, true) then
      local list = {}
      if current_phase >= 3 then table.insert(list, make_salkim_release("wineland-11.0-20261220", asset_pair(fixtures.s3))) end
      if current_phase >= 2 then table.insert(list, make_salkim_release("wineland-11.0-20261210", asset_pair(fixtures.s2))) end
      table.insert(list, {
        tag_name = "cachyos-wineland-11.0-20261205.1rc-slr",
        published_at = "2026-12-05T00:00:00Z",
        prerelease = false,
        draft = false,
        assets = merge_pairs(asset_pair(fixtures.s1Wow)),
      })
      table.insert(list, make_salkim_release("wineland-11.0-20261201", merge_pairs(asset_pair(fixtures.s1), asset_pair(fixtures.s1Base), asset_pair(fixtures.s1Wow))))
      return { status = 200, body = json_mod.encode(list) }
    end
    if url:find("ge-api", 1, true) then
      local list = {}
      if current_phase >= 3 then table.insert(list, make_salkim_release("GE-Proton11-19", asset_pair(fixtures.g3))) end
      if current_phase >= 2 then table.insert(list, make_salkim_release("GE-Proton11-18", asset_pair(fixtures.g2))) end
      table.insert(list, make_salkim_release("GE-Proton11-17", asset_pair(fixtures.g1)))
      return { status = 200, body = json_mod.encode(list) }
    end
    return { status = 404, body = "" }
  end,
  download = function(url, dest)
    local src = url_map[url]
    if not src then return { success = false, status = 404 }, "not found" end
    local _, c = utils_mod.exec("cp " .. sh_q(src) .. " " .. sh_q(dest))
    return { success = c == 0, status = 200, bytes_written = fs_mod.file_size(dest) }
  end,
}

package.preload["millennium"] = function()
  return { version = function() return "3.0.0" end, steam_path = function() return steam_root end, ready = function() end }
end
package.preload["fs"] = function() return fs_mod end
package.preload["http"] = function() return http_mod end
package.preload["json"] = function() return json_mod end
package.preload["logger"] = function() return { info = function() end, warn = function() end, error = function() end } end
package.preload["utils"] = function() return utils_mod end

local backend = dofile(backend_path)

-- 1) Initial state: external GE build detected, unmanaged tool ignored by restartRequired
local st0 = backend.get_proton_manager_state()
assert(st0.ok == true)
assert(st0.settings.salkimVariant == "x86_64_v3", "default Salkim variant must be x86_64_v3")
assert(st0.restartRequired == false, "unmanaged Luxtorpeda/removed tool must not trigger restartRequired")
assert(#st0.families.ge.installed == 1 and st0.families.ge.installed[1].name == "GE-Proton11-10-x86_64")

-- 2) Refresh phase 1 (skips RC, picks x86_64_v3 for Salkim and x86_64 for GE when configured)
assert(backend.update_proton_settings({ geArch = "x86_64" }).ok == true)
backend.refresh_proton_releases({ family = "all", force = true })
local st1 = backend.get_proton_manager_state()
assert(st1.families.salkim.latest.tag == "wineland-11.0-20261201", "expected v1 stable, got " .. tostring(st1.families.salkim.latest and st1.families.salkim.latest.tag))
assert(st1.families.ge.latest.tag == "GE-Proton11-17", "expected GE-Proton11-17 for x86_64, got " .. tostring(st1.families.ge.latest and st1.families.ge.latest.tag))

-- 3) Install Salkim v1 as Proton-Wineland-latest -> only 1 folder (no previous yet)
assert(backend.install_proton_latest({ family = "salkim" }).ok == true)
assert(is_dir(compat_dir .. "/Proton-Wineland-latest"))
assert(not is_dir(compat_dir .. "/Proton-Wineland-previous"))
local s1_vdf = io.open(compat_dir .. "/Proton-Wineland-latest/compatibilitytool.vdf", "rb"):read("*a")
assert(s1_vdf:find('"Proton-Wineland-latest"', 1, true), "Salkim internal VDF key must be rewritten without -proton")
assert(s1_vdf:find('"display_name" "Proton-Wineland-latest"', 1, true), "Salkim display_name must be rewritten")
local st_after_s1 = backend.get_proton_manager_state()
assert(st_after_s1.restartRequired == true, "new Proton-Wineland-latest must require Steam restart")

-- 4) Bad checksum during update must fail and keep v1 intact
current_phase = 2
backend.refresh_proton_releases({ family = "all", force = true })
bad_checksum = true
backend.install_proton_latest({ family = "salkim" })
local st_bad = backend.get_proton_manager_state()
assert(st_bad.lastResult.ok == false and st_bad.lastResult.message:find("SHA%-512"), "expected SHA-512 failure")
assert(st_bad.families.salkim.latestInstalled == "wineland-11.0-20261201", "v1 must remain intact on bad checksum")
assert(st_bad.families.salkim.previousInstalled == nil)
bad_checksum = false

-- 5) Rotate Salkim to v2 -> latest=v2, previous=v1 (with rewritten VDF + version)
backend.install_proton_latest({ family = "salkim" })
local st_s2 = backend.get_proton_manager_state()
assert(st_s2.families.salkim.latestInstalled == "wineland-11.0-20261210")
assert(st_s2.families.salkim.previousInstalled == "wineland-11.0-20261201")
local sp_vdf = io.open(compat_dir .. "/Proton-Wineland-previous/compatibilitytool.vdf", "rb"):read("*a")
local sp_ver = io.open(compat_dir .. "/Proton-Wineland-previous/version", "rb"):read("*a")
assert(sp_vdf:find('"Proton-Wineland-previous"', 1, true) and sp_vdf:find('"display_name" "Proton-Wineland-previous"', 1, true))
assert(sp_ver:find("1700000001 Proton%-Wineland%-previous"), "previous version file must preserve timestamp and rewrite name")

-- 6) Rotate Salkim to v3 -> latest=v3, previous=v2 (v1 discarded, max 2 kept!)
current_phase = 3
backend.refresh_proton_releases({ family = "all", force = true })
backend.install_proton_latest({ family = "salkim" })
local st_s3 = backend.get_proton_manager_state()
assert(st_s3.families.salkim.latestInstalled == "wineland-11.0-20261220")
assert(st_s3.families.salkim.previousInstalled == "wineland-11.0-20261210")
assert(io.open(compat_dir .. "/Proton-Wineland-previous/version", "rb"):read("*a"):find("1700000002 Proton%-Wineland%-previous"))
assert(io.open(compat_dir .. "/Proton-Wineland-latest/version", "rb"):read("*a"):find("1700000003 Proton%-Wineland%-latest"))

-- 7) In-use protection blocks update and remove
local pid_dir = ${JSON.stringify(fakeProc)} .. "/99999"
fs_mod.create_directories(pid_dir)
local cf = assert(io.open(pid_dir .. "/cmdline", "wb"))
cf:write("/steam/compatibilitytools.d/Proton-Wineland-previous/proton\\0run")
cf:close()
backend.remove_proton_tool({ name = "Proton-Wineland-previous" })
assert(backend.get_proton_manager_state().lastResult.ok == false and is_dir(compat_dir .. "/Proton-Wineland-previous"))
os.remove(pid_dir .. "/cmdline")
os.remove(pid_dir)

-- 8) GE-Proton 2-version rotation (v1 -> v2 -> v3)
current_phase = 1
backend.refresh_proton_releases({ family = "ge", force = true })
backend.install_proton_latest({ family = "ge" })
current_phase = 2
backend.refresh_proton_releases({ family = "ge", force = true })
backend.install_proton_latest({ family = "ge" })
current_phase = 3
backend.refresh_proton_releases({ family = "ge", force = true })
backend.install_proton_latest({ family = "ge" })
local st_ge = backend.get_proton_manager_state()
assert(st_ge.families.ge.latestInstalled == "GE-Proton11-19")
assert(st_ge.families.ge.previousInstalled == "GE-Proton11-18")

-- 9) Settings persistence + variant change + versioned install & remove
assert(backend.update_proton_settings({ salkimVariant = "x86_64" }).ok == true)
assert(backend.install_proton_release({ family = "salkim", tag = "wineland-11.0-20261201" }).ok == true)
assert(is_dir(compat_dir .. "/proton-wineland-11.0-20261201-x86_64"))
assert(backend.remove_proton_tool({ name = "proton-wineland-11.0-20261201-x86_64" }).ok == true)
assert(not is_dir(compat_dir .. "/proton-wineland-11.0-20261201-x86_64"))

-- 10) purge_all_data deletes proton-manager.json and .proton-manager.tmp, NEVER installed Protons
local pm_cfg = ${JSON.stringify(configRoot)} .. "/millennium/plugins/launch-manager/proton-manager.json"
assert(exists(pm_cfg), "proton-manager.json should exist before purge")
local pres = backend.purge_all_data()
assert(pres.ok == true, "purge_all_data failed")
assert(not exists(pm_cfg), "proton-manager.json must be removed by purge_all_data")
assert(not exists(compat_dir .. "/.proton-manager.tmp"), ".proton-manager.tmp must be removed by purge_all_data")
assert(is_dir(compat_dir .. "/Proton-Wineland-latest"), "Proton-Wineland-latest must be preserved")
assert(is_dir(compat_dir .. "/Proton-Wineland-previous"), "Proton-Wineland-previous must be preserved")
assert(is_dir(compat_dir .. "/GE-Proton-latest"), "GE-Proton-latest must be preserved")
assert(is_dir(compat_dir .. "/GE-Proton-previous"), "GE-Proton-previous must be preserved")
assert(is_dir(compat_dir .. "/GE-Proton11-10-x86_64"), "external GE build must be preserved")
`;

    execFileSync('luajit', ['-e', luaHarness], {
      env: {
        ...process.env,
        HOME: homeDir,
        XDG_CONFIG_HOME: configRoot,
        PLM_TEST_GE_API: 'http://ge-api/releases',
        PLM_TEST_SALKIM_API: 'http://salkim-api/releases',
        PLM_TEST_ALLOW_LOCAL_URLS: '1',
        PLM_TEST_PROC_DIR: fakeProc,
      },
      stdio: 'pipe',
    });
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});

test('backend/main.lua Proton Manager: corrotina real LuaJIT com libcurl (file://), timerfd, popen e progresso', () => {
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'plm-pm-coro-'));
  try {
    const homeDir = path.join(tmpRoot, 'home');
    const configRoot = path.join(tmpRoot, 'config');
    const steamRoot = path.join(tmpRoot, 'steam');
    const compatDir = path.join(steamRoot, 'compatibilitytools.d');
    const fakeProc = path.join(tmpRoot, 'proc');
    fs.mkdirSync(compatDir, { recursive: true });
    fs.mkdirSync(fakeProc, { recursive: true });
    fs.mkdirSync(homeDir, { recursive: true });
    fs.mkdirSync(configRoot, { recursive: true });

    const s1 = createFakeProtonArchive(
      tmpRoot,
      'proton-wineland-11.0-20261222-x86_64_v3',
      'proton-wineland-11.0-20261222-x86_64_v3-proton',
      'proton-wineland-11.0-20261222-x86_64_v3',
      '1700000200',
      '.tar.xz',
    );
    const shaPath = path.join(tmpRoot, 'proton-wineland-11.0-20261222-x86_64_v3.sha512sum');
    fs.writeFileSync(shaPath, `${s1.sha512}  proton-wineland-11.0-20261222-x86_64_v3.tar.xz\n`);
    const apiPath = path.join(tmpRoot, 'salkim-releases.json');
    fs.writeFileSync(
      apiPath,
      JSON.stringify([
        {
          tag_name: 'wineland-11.0-20261222',
          published_at: '2026-12-22T00:00:00Z',
          prerelease: false,
          draft: false,
          assets: [
            {
              name: 'proton-wineland-11.0-20261222-x86_64_v3.tar.xz',
              browser_download_url: `file://${s1.archivePath}`,
              size: s1.size,
            },
            {
              name: 'proton-wineland-11.0-20261222-x86_64_v3.sha512sum',
              browser_download_url: `file://${shaPath}`,
              size: fs.statSync(shaPath).size,
            },
          ],
        },
      ]),
    );

    const luaHarness = `
local ffi = require("ffi")
ffi.cdef [[
struct pollfd { int fd; short events; short revents; };
int poll(struct pollfd *fds, unsigned long nfds, int timeout);
]]

local backend_path = ${JSON.stringify(BACKEND_PATH)}
local steam_root = ${JSON.stringify(steamRoot)}
local sh_q = function(s) return "'" .. tostring(s):gsub("'", "'\\\\''") .. "'" end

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
local function exists(p) local _, c = utils_mod.exec("test -e " .. sh_q(p)); return c == 0 end
local function is_dir(p) local _, c = utils_mod.exec("test -d " .. sh_q(p)); return c == 0 end
local function is_file(p) local _, c = utils_mod.exec("test -f " .. sh_q(p)); return c == 0 end
local fs_mod = {
  exists = exists, is_directory = is_dir, is_file = is_file,
  create_directories = function(p) local _, c = utils_mod.exec("mkdir -p " .. sh_q(p)); return c == 0 end,
  remove = function(p) local _, c = utils_mod.exec("rm -f " .. sh_q(p) .. " 2>/dev/null || rmdir " .. sh_q(p) .. " 2>/dev/null"); return c == 0 end,
  remove_all = function(p) local _, c = utils_mod.exec("rm -rf " .. sh_q(p)); return c == 0 and 1 or nil, c == 0 and nil or "rm failed" end,
  rename = function(a, b) return os.rename(a, b) end,
  canonical = function(p) local out, c = utils_mod.exec("readlink -f " .. sh_q(p)); return c == 0 and (out:gsub("%s+$", "")) or p end,
  file_size = function(p) local out, c = utils_mod.exec("stat -c %s " .. sh_q(p)); return c == 0 and tonumber(out) or nil end,
  list = function(p)
    local out, c = utils_mod.exec("ls -A1 " .. sh_q(p) .. " 2>/dev/null")
    if c ~= 0 then return nil end
    local items = {}
    for name in out:gmatch("[^\\n]+") do
      local full = p .. "/" .. name
      table.insert(items, { name = name, path = full, is_file = is_file(full), is_directory = is_dir(full) })
    end
    return items
  end,
}
local json_mod = {
  encode = function(tbl)
    local ser
    ser = function(v)
      local t = type(v)
      if t == "string" then return '"' .. v:gsub("\\\\", "\\\\\\\\"):gsub('"', '\\\\"'):gsub("\\n", "\\\\n") .. '"'
      elseif t == "number" or t == "boolean" then return tostring(v)
      elseif t == "table" then
        if #v > 0 then
          local p = {} for i=1,#v do p[i] = ser(v[i]) end return "["..table.concat(p,",").."]"
        else
          local p = {} for k,val in pairs(v) do table.insert(p, ser(tostring(k))..":"..ser(val)) end return "{"..table.concat(p,",").."}"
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
    local f = assert(io.open(tmp, "wb")) f:write(str) f:close()
    local out, code = utils_mod.exec(cmd .. " < " .. sh_q(tmp))
    os.remove(tmp)
    assert(code == 0, "decode failed: " .. tostring(out))
    return assert(loadstring(out))()
  end,
}

-- Minimal poll-based coroutine event loop mirroring Millennium v3
local watchers = {}
local ready_q = {}
local function pump(max_steps)
  for _ = 1, max_steps do
    while #ready_q > 0 do
      local co = table.remove(ready_q, 1)
      local ok, err = coroutine.resume(co)
      assert(ok, "coroutine error: " .. tostring(err))
    end
    if #watchers == 0 then break end
    local fds = ffi.new("struct pollfd[?]", #watchers)
    for i, w in ipairs(watchers) do
      fds[i - 1].fd = w.fd
      fds[i - 1].events = 1 -- POLLIN
      fds[i - 1].revents = 0
    end
    local n = ffi.C.poll(fds, #watchers, 1000)
    assert(n >= 0, "poll failed")
    local remaining = {}
    for i, w in ipairs(watchers) do
      if fds[i - 1].revents ~= 0 then
        table.insert(ready_q, w.co)
      else
        table.insert(remaining, w)
      end
    end
    watchers = remaining
  end
end

package.preload["millennium"] = function()
  return {
    version = function() return "3.0.0" end,
    steam_path = function() return steam_root end,
    ready = function() end,
    start_coroutine = function(co) table.insert(ready_q, co) end,
    yield_readable = function(fd)
      local co = coroutine.running()
      table.insert(watchers, { fd = fd, co = co })
      coroutine.yield()
    end,
  }
end
package.preload["fs"] = function() return fs_mod end
package.preload["http"] = function() return { get = function() return nil, "must use libcurl" end, download = function() return nil, "must use libcurl" end } end
package.preload["json"] = function() return json_mod end
package.preload["logger"] = function() return { info = function() end, warn = function() end, error = function() end } end
package.preload["utils"] = function() return utils_mod end

local backend = dofile(backend_path)
local r = backend.refresh_proton_releases({ family = "salkim", force = true })
assert(r.ok == true and r.started == true)
pump(500)
local st = backend.get_proton_manager_state()
assert(st.families.salkim.latest and st.families.salkim.latest.tag == "wineland-11.0-20261222", "libcurl fetch failed: " .. tostring(st.families.salkim.releasesError))

assert(backend.install_proton_latest({ family = "salkim" }).ok == true)
pump(2000)
local st2 = backend.get_proton_manager_state()
assert(st2.lastResult and st2.lastResult.ok == true, "coro install failed: " .. tostring(st2.lastResult and st2.lastResult.message))
assert(st2.families.salkim.latestInstalled == "wineland-11.0-20261222")
assert(is_dir(steam_root .. "/compatibilitytools.d/Proton-Wineland-latest"))
`;

    execFileSync('luajit', ['-e', luaHarness], {
      env: {
        ...process.env,
        HOME: homeDir,
        XDG_CONFIG_HOME: configRoot,
        PLM_TEST_SALKIM_API: `file://${apiPath}`,
        PLM_TEST_ALLOW_LOCAL_URLS: '1',
        PLM_TEST_PROC_DIR: fakeProc,
      },
      stdio: 'pipe',
    });
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});

test('backend/main.lua Proton Manager: regressões da revisão (TTL 200+, reset pm_settings, on_load/on_unload, cancel kind/queued, symlink, root -latest, compat_log intercalado, rollback)', () => {
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'plm-pm-reg-'));
  try {
    const homeDir = path.join(tmpRoot, 'home');
    const configRoot = path.join(tmpRoot, 'config');
    const steamRoot = path.join(tmpRoot, 'steam');
    const compatDir = path.join(steamRoot, 'compatibilitytools.d');
    const logsDir = path.join(steamRoot, 'logs');
    const fakeProc = path.join(tmpRoot, 'proc');
    fs.mkdirSync(compatDir, { recursive: true });
    fs.mkdirSync(logsDir, { recursive: true });
    fs.mkdirSync(fakeProc, { recursive: true });
    fs.mkdirSync(homeDir, { recursive: true });
    fs.mkdirSync(configRoot, { recursive: true });

    // Archive whose root directory attempts to impersonate GE-Proton-latest in a versioned install.
    const spoofArchive = createFakeProtonArchive(
      tmpRoot,
      'GE-Proton-latest',
      'GE-Proton-latest',
      'GE-Proton-latest',
      '1700000300',
      '.tar.gz',
    );
    const valid1 = createFakeProtonArchive(
      tmpRoot,
      'GE-Proton11-20-x86_64',
      'GE-Proton11-20-x86_64',
      'GE-Proton11-20-x86_64',
      '1700000301',
      '.tar.gz',
    );
    const valid2 = createFakeProtonArchive(
      tmpRoot,
      'GE-Proton11-21-x86_64',
      'GE-Proton11-21-x86_64',
      'GE-Proton11-21-x86_64',
      '1700000302',
      '.tar.gz',
    );

    // Build an external folder + symlink target to verify symlink protection.
    const realGeDir = path.join(compatDir, 'GE-Proton11-01-x86_64');
    fs.mkdirSync(realGeDir, { recursive: true });
    fs.writeFileSync(
      path.join(realGeDir, 'compatibilitytool.vdf'),
      '"compatibilitytools" { "compat_tools" { "GE-Proton11-01-x86_64" { "display_name" "GE-Proton11-01-x86_64" } } }',
    );

    // compat_log.txt with an interleaved line between Processing local tool list and Registering tool.
    fs.writeFileSync(
      path.join(logsDir, 'compat_log.txt'),
      [
        '[2026-12-25 12:00:00] Client version: 1700000000',
        `[2026-12-25 12:00:01] Processing local tool list at ${compatDir}/GE-Proton11-01-x86_64/compatibilitytool.vdf...`,
        '[2026-12-25 12:00:01] Unrelated verbose Steam log line interleaved here',
        '[2026-12-25 12:00:01] Registering tool GE-Proton11-01-x86_64, AppID 0',
      ].join('\r\n') + '\r\n',
    );

    const luaHarness = `
local backend_path = ${JSON.stringify(BACKEND_PATH)}
local steam_root = ${JSON.stringify(steamRoot)}
local compat_dir = ${JSON.stringify(compatDir)}
local spoof_path = ${JSON.stringify(spoofArchive.archivePath)}
local spoof_sha = ${JSON.stringify(spoofArchive.sha512)}
local spoof_size = ${spoofArchive.size}
local v1_path = ${JSON.stringify(valid1.archivePath)}
local v1_sha = ${JSON.stringify(valid1.sha512)}
local v1_size = ${valid1.size}
local v2_path = ${JSON.stringify(valid2.archivePath)}
local v2_sha = ${JSON.stringify(valid2.sha512)}
local v2_size = ${valid2.size}
local events = {}
local ge_api_calls = 0
local use_v2 = false
local fail_rename_target_prev = false

local sh_q = function(s) return "'" .. tostring(s):gsub("'", "'\\\\''") .. "'" end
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
local function exists(p) local _, c = utils_mod.exec("test -e " .. sh_q(p) .. " || test -L " .. sh_q(p)); return c == 0 end
local function is_dir(p) local _, c = utils_mod.exec("test -d " .. sh_q(p)); return c == 0 end
local function is_file(p) local _, c = utils_mod.exec("test -f " .. sh_q(p)); return c == 0 end
local function is_sym(p) local _, c = utils_mod.exec("test -L " .. sh_q(p)); return c == 0 end
local fs_mod = {
  exists = exists, is_directory = is_dir, is_file = is_file, is_symlink = is_sym,
  create_directories = function(p) local _, c = utils_mod.exec("mkdir -p " .. sh_q(p)); return c == 0 end,
  remove = function(p) local _, c = utils_mod.exec("rm -f " .. sh_q(p) .. " 2>/dev/null || rmdir " .. sh_q(p) .. " 2>/dev/null"); return c == 0 end,
  remove_all = function(p) local _, c = utils_mod.exec("rm -rf " .. sh_q(p)); return c == 0 and 1 or nil, c == 0 and nil or "rm failed" end,
  rename = function(a, b)
    if fail_rename_target_prev and b:match("/GE%-Proton%-previous$") then
      return false, "simulated rename failure"
    end
    return os.rename(a, b)
  end,
  canonical = function(p) local out, c = utils_mod.exec("readlink -f " .. sh_q(p)); return c == 0 and (out:gsub("%s+$", "")) or p end,
  file_size = function(p) local out, c = utils_mod.exec("stat -c %s " .. sh_q(p)); return c == 0 and tonumber(out) or nil end,
  last_write_time = function(p) local out, c = utils_mod.exec("stat -c %Y " .. sh_q(p)); return c == 0 and tonumber(out) or nil end,
  list = function(p)
    local out, c = utils_mod.exec("ls -A1 " .. sh_q(p) .. " 2>/dev/null")
    if c ~= 0 then return nil end
    local items = {}
    for name in out:gmatch("[^\\n]+") do
      local full = p .. "/" .. name
      table.insert(items, { name = name, path = full, is_file = is_file(full), is_directory = is_dir(full) })
    end
    return items
  end,
}
local json_mod = {
  encode = function(tbl)
    local ser
    ser = function(v)
      local t = type(v)
      if t == "string" then return '"' .. v:gsub("\\\\", "\\\\\\\\"):gsub('"', '\\\\"'):gsub("\\n", "\\\\n") .. '"'
      elseif t == "number" or t == "boolean" then return tostring(v)
      elseif t == "table" then
        if #v > 0 then
          local p = {} for i=1,#v do p[i] = ser(v[i]) end return "["..table.concat(p,",").."]"
        else
          local p = {} for k,val in pairs(v) do table.insert(p, ser(tostring(k))..":"..ser(val)) end return "{"..table.concat(p,",").."}"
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
    local f = assert(io.open(tmp, "wb")) f:write(str) f:close()
    local out, code = utils_mod.exec(cmd .. " < " .. sh_q(tmp))
    os.remove(tmp)
    assert(code == 0, "decode failed: " .. tostring(out))
    return assert(loadstring(out))()
  end,
}

local sha_map = {
  ["file://" .. spoof_path .. ".sha512sum"] = spoof_sha,
  ["file://" .. v1_path .. ".sha512sum"] = v1_sha,
  ["file://" .. v2_path .. ".sha512sum"] = v2_sha,
}
local url_map = {
  ["file://" .. spoof_path] = spoof_path,
  ["file://" .. v1_path] = v1_path,
  ["file://" .. v2_path] = v2_path,
}

local http_mod = {
  get = function(url)
    if sha_map[url] then return { status = 200, body = sha_map[url] .. "  archive\\n" } end
    if url:find("ge-api", 1, true) then
      ge_api_calls = ge_api_calls + 1
      local list = {}
      if use_v2 then
        table.insert(list, {
          tag_name = "GE-Proton11-21", published_at = "2026-12-22T00:00:00Z", prerelease = false, draft = false,
          assets = {
            { name = "GE-Proton11-21-x86_64.tar.gz", browser_download_url = "file://" .. v2_path, size = v2_size },
            { name = "GE-Proton11-21-x86_64.sha512sum", browser_download_url = "file://" .. v2_path .. ".sha512sum", size = 140 },
          }
        })
      else
        table.insert(list, {
          tag_name = "GE-Proton11-20", published_at = "2026-12-20T00:00:00Z", prerelease = false, draft = false,
          assets = {
            { name = "GE-Proton11-20-x86_64.tar.gz", browser_download_url = "file://" .. v1_path, size = v1_size },
            { name = "GE-Proton11-20-x86_64.sha512sum", browser_download_url = "file://" .. v1_path .. ".sha512sum", size = 140 },
          }
        })
        table.insert(list, {
          tag_name = "GE-Proton11-99-spoof", published_at = "2026-12-19T00:00:00Z", prerelease = true, draft = false,
          assets = {
            { name = "GE-Proton11-99-spoof-x86_64.tar.gz", browser_download_url = "file://" .. spoof_path, size = spoof_size },
            { name = "GE-Proton11-99-spoof-x86_64.sha512sum", browser_download_url = "file://" .. spoof_path .. ".sha512sum", size = 140 },
          }
        })
      end
      -- Pad to 100 entries on page 1 and 2 to mimic GE-Proton (>200 releases).
      while #list < 100 do
        table.insert(list, { tag_name = "GE-Proton1-" .. tostring(#list), prerelease = true, draft = false, assets = {} })
      end
      return { status = 200, body = json_mod.encode(list) }
    end
    return { status = 404, body = "" }
  end,
  download = function(url, dest)
    local src = url_map[url]
    if not src then return { success = false, status = 404 }, "not found" end
    local _, c = utils_mod.exec("cp " .. sh_q(src) .. " " .. sh_q(dest))
    return { success = c == 0, status = 200, bytes_written = fs_mod.file_size(dest) }
  end,
}

package.preload["millennium"] = function()
  return {
    version = function() return "3.0.0" end,
    steam_path = function() return steam_root end,
    ready = function() table.insert(events, "ready") end,
  }
end
package.preload["fs"] = function() return fs_mod end
package.preload["http"] = function() return http_mod end
package.preload["json"] = function() return json_mod end
package.preload["logger"] = function() return {
  info = function(_, msg) if tostring(msg):find("loaded") then table.insert(events, "info_loaded") end end,
  warn = function() end,
  error = function() end,
} end
package.preload["utils"] = function() return utils_mod end

local backend = dofile(backend_path)

-- 1) on_load calls millennium.ready() before starting pm_hooks.on_load
backend.on_load()
assert(events[1] == "info_loaded" and events[2] == "ready", "ready must be called on load before hooks")

-- 2) compat_log.txt with interleaved line still recognizes GE-Proton11-01-x86_64 (no false restartRequired)
assert(backend.get_proton_manager_state().restartRequired == false, "interleaved compat_log line must not trigger false restartRequired")

-- 3) Cache TTL respected even when GE returns 100 items on page 1 (single-page fetch)
backend.update_proton_settings({ geArch = "x86_64", salkimVariant = "x86_64_wow64" })
local ref1 = backend.refresh_proton_releases({ family = "ge", force = false })
assert(ref1.ok == true and ref1.started == true and ge_api_calls == 1)
local ref2 = backend.refresh_proton_releases({ family = "ge", force = false })
assert(ref2.ok == true and ref2.started == false and ge_api_calls == 1, "TTL must prevent refetch within 1h even with 100 releases")

-- 4) Versioned archive impersonating GE-Proton-latest is rejected
backend.install_proton_release({ family = "ge", tag = "GE-Proton11-99-spoof" })
assert(backend.get_proton_manager_state().lastResult.ok == false)
assert(not exists(compat_dir .. "/GE-Proton-latest"), "spoofed GE-Proton-latest must not be installed")

-- 5) Symlink at GE-Proton-latest is rejected without touching target
utils_mod.exec("ln -s " .. sh_q(compat_dir .. "/GE-Proton11-01-x86_64") .. " " .. sh_q(compat_dir .. "/GE-Proton-latest"))
backend.install_proton_latest({ family = "ge" })
assert(backend.get_proton_manager_state().lastResult.ok == false)
assert(backend.get_proton_manager_state().lastResult.message:find("symlink"))
assert(io.open(compat_dir .. "/GE-Proton11-01-x86_64/compatibilitytool.vdf", "rb"):read("*a"):find("GE%-Proton11%-01%-x86_64"))
os.remove(compat_dir .. "/GE-Proton-latest")

-- 6) Install GE v1, then simulate rotation rename failure -> v1 is restored intact
backend.install_proton_latest({ family = "ge" })
assert(backend.get_proton_manager_state().families.ge.latestInstalled == "GE-Proton11-20")
use_v2 = true
backend.refresh_proton_releases({ family = "ge", force = true })
fail_rename_target_prev = true
backend.install_proton_latest({ family = "ge" })
assert(backend.get_proton_manager_state().lastResult.ok == false)
assert(backend.get_proton_manager_state().families.ge.latestInstalled == "GE-Proton11-20", "v1 must be restored after rotation failure")
assert(not exists(compat_dir .. "/GE-Proton-previous"))
fail_rename_target_prev = false

-- 7) purge_all_data resets in-memory pm_settings back to defaults
assert(backend.get_proton_manager_state().settings.salkimVariant == "x86_64_wow64")
assert(backend.purge_all_data().ok == true)
assert(backend.get_proton_manager_state().settings.salkimVariant == "x86_64_v3", "pm_settings must reset to default after purge")

-- 8) on_unload cancels further queued runs cleanly (does not throw)
backend.on_unload()
assert(backend.cancel_proton_job({ target = "GE-Proton-latest", kind = "install", queued = true }).ok == true)
`;

    execFileSync('luajit', ['-e', luaHarness], {
      env: {
        ...process.env,
        HOME: homeDir,
        XDG_CONFIG_HOME: configRoot,
        PLM_TEST_GE_API: 'http://ge-api/releases',
        PLM_TEST_ALLOW_LOCAL_URLS: '1',
        PLM_TEST_PROC_DIR: fakeProc,
      },
      stdio: 'pipe',
    });
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});

test('backend/main.lua Proton Manager: ignora CA bundle inexistente/não-PEM e aceita CURLOPT_CAINFO/CAPATH em libcurl real', () => {
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'plm-pm-ca-'));
  try {
    const fakeNotPem = path.join(tmpRoot, 'not-a-pem.txt');
    fs.writeFileSync(fakeNotPem, 'hello world not a certificate\n');
    const steamRoot = path.join(tmpRoot, 'steam');
    const homeDir = path.join(tmpRoot, 'home');
    const configRoot = path.join(tmpRoot, 'config');
    fs.mkdirSync(path.join(steamRoot, 'compatibilitytools.d'), { recursive: true });
    fs.mkdirSync(homeDir, { recursive: true });
    fs.mkdirSync(configRoot, { recursive: true });

    const luaHarness = `
local ffi = require("ffi")
ffi.cdef [[
struct pollfd { int fd; short events; short revents; };
int poll(struct pollfd *fds, unsigned long nfds, int timeout);
]]

local backend_path = ${JSON.stringify(BACKEND_PATH)}
local steam_root = ${JSON.stringify(steamRoot)}
local sh_q = function(s) return "'" .. tostring(s):gsub("'", "'\\\\''") .. "'" end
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
local function exists(p) local _, c = utils_mod.exec("test -e " .. sh_q(p)); return c == 0 end
local function is_dir(p) local _, c = utils_mod.exec("test -d " .. sh_q(p)); return c == 0 end
local function is_file(p) local _, c = utils_mod.exec("test -f " .. sh_q(p)); return c == 0 end
local fs_mod = {
  exists = exists, is_directory = is_dir, is_file = is_file,
  create_directories = function(p) local _, c = utils_mod.exec("mkdir -p " .. sh_q(p)); return c == 0 end,
  remove = function(p) local _, c = utils_mod.exec("rm -f " .. sh_q(p) .. " 2>/dev/null || rmdir " .. sh_q(p) .. " 2>/dev/null"); return c == 0 end,
  remove_all = function(p) local _, c = utils_mod.exec("rm -rf " .. sh_q(p)); return c == 0 and 1 or nil end,
  rename = function(a, b) return os.rename(a, b) end,
  canonical = function(p) local out, c = utils_mod.exec("readlink -f " .. sh_q(p)); return c == 0 and (out:gsub("%s+$", "")) or p end,
  list = function(p)
    local out, c = utils_mod.exec("ls -A1 " .. sh_q(p) .. " 2>/dev/null")
    if c ~= 0 then return nil end
    local items = {}
    for name in out:gmatch("[^\\n]+") do
      local full = p .. "/" .. name
      table.insert(items, { name = name, path = full, is_file = is_file(full), is_directory = is_dir(full) })
    end
    return items
  end,
}
local json_mod = {
  encode = function() return "{}" end,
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
    local f = assert(io.open(tmp, "wb")) f:write(str) f:close()
    local out, code = utils_mod.exec(cmd .. " < " .. sh_q(tmp))
    os.remove(tmp)
    assert(code == 0, "decode failed: " .. tostring(out))
    return assert(loadstring(out))()
  end,
}
local watchers, ready_q = {}, {}
local function pump(max_steps, done_fn)
  for _ = 1, max_steps do
    while #ready_q > 0 do
      local co = table.remove(ready_q, 1)
      local ok, err = coroutine.resume(co)
      assert(ok, "coroutine error: " .. tostring(err))
    end
    if done_fn and done_fn() then break end
    if #watchers == 0 then break end
    local fds = ffi.new("struct pollfd[?]", #watchers)
    for i, w in ipairs(watchers) do fds[i - 1].fd = w.fd; fds[i - 1].events = 1; fds[i - 1].revents = 0 end
    assert(ffi.C.poll(fds, #watchers, 1000) >= 0)
    local rem = {}
    for i, w in ipairs(watchers) do
      if fds[i - 1].revents ~= 0 then table.insert(ready_q, w.co) else table.insert(rem, w) end
    end
    watchers = rem
  end
end
local function wait_idle(backend, family)
  pump(400, function()
    local s = backend.get_proton_manager_state()
    return not s.families[family].releasesLoading
  end)
end

package.preload["millennium"] = function()
  return {
    version = function() return "3.0.0" end,
    steam_path = function() return steam_root end,
    ready = function() end,
    start_coroutine = function(co) table.insert(ready_q, co) end,
    yield_readable = function(fd) table.insert(watchers, { fd = fd, co = coroutine.running() }); coroutine.yield() end,
  }
end
package.preload["fs"] = function() return fs_mod end
package.preload["http"] = function() return { get = function() return nil, "fallback-called" end, download = function() return nil, "fallback-called" end } end
package.preload["json"] = function() return json_mod end
package.preload["logger"] = function() return { info = function() end, warn = function() end, error = function() end } end
package.preload["utils"] = function() return utils_mod end

-- Ensure invalid/missing CA bundle env vars are skipped cleanly in favor of a valid PEM bundle on disk.
local backend = dofile(backend_path)
local r = backend.refresh_proton_releases({ family = "salkim", force = true })
assert(r.ok == true and r.started == true)
pump(500)
local st = backend.get_proton_manager_state()
assert(st.families.salkim.releasesError == nil, "HTTPS fetch with invalid CA env vars should fall back to valid PEM bundle, got: " .. tostring(st.families.salkim.releasesError))
assert(st.families.salkim.latest ~= nil, "expected live HTTPS release after CA bundle resolution")
`;

    execFileSync('luajit', ['-e', luaHarness], {
      env: {
        ...process.env,
        HOME: homeDir,
        XDG_CONFIG_HOME: configRoot,
        PLM_TEST_CA_BUNDLE: path.join(tmpRoot, 'does-not-exist.pem'),
        CURL_CA_BUNDLE: fakeNotPem,
        SSL_CERT_FILE: path.join(tmpRoot, 'also-missing.pem'),
      },
      stdio: 'pipe',
    });
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});

test('backend/main.lua Proton Manager: cache em disco, ETag/304 (libcurl real e http.get), cooldown 403/X-RateLimit-Reset e backoff', () => {
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'plm-pm-cache-'));
  try {
    const homeDir = path.join(tmpRoot, 'home');
    const configRoot = path.join(tmpRoot, 'config');
    const steamRoot = path.join(tmpRoot, 'steam');
    const compatDir = path.join(steamRoot, 'compatibilitytools.d');
    const fakeProc = path.join(tmpRoot, 'proc');
    fs.mkdirSync(compatDir, { recursive: true });
    fs.mkdirSync(fakeProc, { recursive: true });
    fs.mkdirSync(homeDir, { recursive: true });
    fs.mkdirSync(configRoot, { recursive: true });

    const pyScript = `
import http.server, json, os, socketserver, subprocess, sys, threading, time

state = {"salkim_200": 0, "salkim_304": 0, "rate_hits": 0, "err_hits": 0, "ge_hits": 0, "last_inm": ""}
reset_at = int(time.time()) + 1200

salkim_payload = json.dumps([
    {
        "tag_name": "wineland-11.0-20261222",
        "published_at": "2026-12-22T00:00:00Z",
        "prerelease": False,
        "draft": False,
        "assets": [
            {
                "name": "proton-wineland-11.0-20261222-x86_64_v3.tar.xz",
                "browser_download_url": "https://github.com/nanomatters/proton-salkim/releases/download/wineland-11.0-20261222/proton-wineland-11.0-20261222-x86_64_v3.tar.xz",
                "size": 123456789,
            }
        ],
    }
]).encode("utf-8")

class Handler(http.server.BaseHTTPRequestHandler):
    def log_message(self, fmt, *args):
        pass
    def do_GET(self):
        inm = self.headers.get("If-None-Match", "")
        if self.path.startswith("/salkim"):
            state["last_inm"] = inm
            if inm == 'W/"salkim-v1"':
                state["salkim_304"] += 1
                self.send_response(304)
                self.send_header("ETag", 'W/"salkim-v1"')
                self.end_headers()
                return
            state["salkim_200"] += 1
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("ETag", 'W/"salkim-v1"')
            self.send_header("X-RateLimit-Remaining", "58")
            self.send_header("X-RateLimit-Reset", str(int(time.time()) + 3600))
            self.send_header("Content-Length", str(len(salkim_payload)))
            self.end_headers()
            self.wfile.write(salkim_payload)
            return
        if self.path.startswith("/ge"):
            state["ge_hits"] += 1
            body = b"[]"
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return
        if self.path.startswith("/rate-limit"):
            state["rate_hits"] += 1
            body = b'{"message":"API rate limit exceeded"}'
            self.send_response(403)
            self.send_header("Content-Type", "application/json")
            self.send_header("X-RateLimit-Remaining", "0")
            self.send_header("X-RateLimit-Reset", str(reset_at))
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return
        if self.path.startswith("/server-error"):
            state["err_hits"] += 1
            body = b'{"message":"Internal error"}'
            self.send_response(500)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return
        self.send_response(404)
        self.end_headers()

class ReusableServer(socketserver.ThreadingTCPServer):
    allow_reuse_address = True

srv = ReusableServer(("127.0.0.1", 0), Handler)
port = srv.server_address[1]
t = threading.Thread(target=srv.serve_forever, daemon=True)
t.start()

base_env = dict(os.environ)
base_env.update({
    "HOME": sys.argv[2],
    "XDG_CONFIG_HOME": sys.argv[3],
    "PLM_TEST_ALLOW_LOCAL_URLS": "1",
    "PLM_TEST_PROC_DIR": sys.argv[5],
    "PLM_TEST_SALKIM_API": f"http://127.0.0.1:{port}/salkim",
    "PLM_TEST_GE_API": f"http://127.0.0.1:{port}/ge",
})

lua_template = r'''
local ffi = require("ffi")
ffi.cdef [[
struct pollfd { int fd; short events; short revents; };
int poll(struct pollfd *fds, unsigned long nfds, int timeout);
]]
local backend_path = __BACKEND_PATH__
local steam_root = __STEAM_ROOT__
local mode = __MODE__
local sh_q = function(s) return "'" .. tostring(s):gsub("'", "'\\\\''") .. "'" end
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
local function exists(p) local _, c = utils_mod.exec("test -e " .. sh_q(p)); return c == 0 end
local function is_dir(p) local _, c = utils_mod.exec("test -d " .. sh_q(p)); return c == 0 end
local function is_file(p) local _, c = utils_mod.exec("test -f " .. sh_q(p)); return c == 0 end
local fs_mod = {
  exists = exists, is_directory = is_dir, is_file = is_file,
  create_directories = function(p) local _, c = utils_mod.exec("mkdir -p " .. sh_q(p)); return c == 0 end,
  remove = function(p) local _, c = utils_mod.exec("rm -f " .. sh_q(p) .. " 2>/dev/null || rmdir " .. sh_q(p) .. " 2>/dev/null"); return c == 0 end,
  remove_all = function(p) local _, c = utils_mod.exec("rm -rf " .. sh_q(p)); return c == 0 and 1 or nil end,
  rename = function(a, b) return os.rename(a, b) end,
  canonical = function(p) local out, c = utils_mod.exec("readlink -f " .. sh_q(p)); return c == 0 and (out:gsub("%s+$", "")) or p end,
  list = function(p)
    local out, c = utils_mod.exec("ls -A1 " .. sh_q(p) .. " 2>/dev/null")
    if c ~= 0 then return nil end
    local items = {}
    for name in out:gmatch("[^\\n]+") do
      local full = p .. "/" .. name
      table.insert(items, { name = name, path = full, is_file = is_file(full), is_directory = is_dir(full) })
    end
    return items
  end,
}
local json_mod = {
  encode = function(tbl)
    local ser
    ser = function(v)
      local tv = type(v)
      if tv == "string" then
        return '"' .. v:gsub("\\\\", "\\\\\\\\"):gsub('"', '\\\\"'):gsub("\\n", "\\\\n"):gsub("\\r", "\\\\r") .. '"'
      elseif tv == "number" or tv == "boolean" then return tostring(v)
      elseif tv == "table" then
        local is_arr = (#v > 0)
        if is_arr then
          local p = {} for i = 1, #v do p[i] = ser(v[i]) end return "[" .. table.concat(p, ",") .. "]"
        else
          local p = {} for k, val in pairs(v) do table.insert(p, ser(tostring(k)) .. ":" .. ser(val)) end return "{" .. table.concat(p, ",") .. "}"
        end
      end
      return "null"
    end
    return ser(tbl)
  end,
  decode = function(str)
    local cmd = "python3 -c " .. sh_q([=[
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
]=])
    local tmp = os.tmpname()
    local f = assert(io.open(tmp, "wb")) f:write(str) f:close()
    local out, code = utils_mod.exec(cmd .. " < " .. sh_q(tmp))
    os.remove(tmp)
    assert(code == 0, "decode failed: " .. tostring(out))
    return assert(loadstring(out))()
  end,
}
local watchers, ready_q = {}, {}
local function pump(max_steps, done_fn)
  for _ = 1, max_steps do
    while #ready_q > 0 do
      local co = table.remove(ready_q, 1)
      local ok, err = coroutine.resume(co)
      assert(ok, "coroutine error: " .. tostring(err))
    end
    if done_fn and done_fn() then break end
    if #watchers == 0 then break end
    local fds = ffi.new("struct pollfd[?]", #watchers)
    for i, w in ipairs(watchers) do fds[i - 1].fd = w.fd; fds[i - 1].events = 1; fds[i - 1].revents = 0 end
    assert(ffi.C.poll(fds, #watchers, 1000) >= 0)
    local rem = {}
    for i, w in ipairs(watchers) do
      if fds[i - 1].revents ~= 0 then table.insert(ready_q, w.co) else table.insert(rem, w) end
    end
    watchers = rem
  end
end
local function wait_idle(backend, family)
  pump(400, function()
    local s = backend.get_proton_manager_state()
    return not s.families[family].releasesLoading
  end)
end
package.preload["millennium"] = function()
  return {
    version = function() return "3.0.0" end,
    steam_path = function() return steam_root end,
    ready = function() end,
    start_coroutine = function(co) table.insert(ready_q, co) end,
    yield_readable = function(fd) table.insert(watchers, { fd = fd, co = coroutine.running() }); coroutine.yield() end,
  }
end
package.preload["fs"] = function() return fs_mod end
package.preload["http"] = function() return { get = function() return nil, "must use libcurl" end, download = function() return nil, "must use libcurl" end } end
package.preload["json"] = function() return json_mod end
package.preload["logger"] = function() return { info = function() end, warn = function() end, error = function() end } end
package.preload["utils"] = function() return utils_mod end

local cache_file = __CACHE_FILE__
local backend = dofile(backend_path)
backend.on_load()

if mode == "first_fetch" then
  local r = backend.refresh_proton_releases({ family = "salkim", force = false })
  assert(r.ok == true and r.started == true, "first refresh must start")
  wait_idle(backend, "salkim")
  local st = backend.get_proton_manager_state()
  assert(st.families.salkim.releasesError == nil, "unexpected err: " .. tostring(st.families.salkim.releasesError))
  assert(st.families.salkim.latest and st.families.salkim.latest.tag == "wineland-11.0-20261222")
  assert(exists(cache_file), "proton-releases-cache.json must be written")
elseif mode == "restart_and_304" then
  local st0 = backend.get_proton_manager_state()
  assert(st0.families.salkim.latest and st0.families.salkim.latest.tag == "wineland-11.0-20261222", "disk cache must hydrate before refresh")
  local r0 = backend.refresh_proton_releases({ family = "salkim", force = false })
  assert(r0.ok == true and r0.started == false, "fresh disk cache must prevent refetch")
  local r1 = backend.refresh_proton_releases({ family = "salkim", force = true })
  assert(r1.ok == true and r1.started == true, "force refresh must revalidate with ETag")
  wait_idle(backend, "salkim")
  local st1 = backend.get_proton_manager_state()
  assert(st1.families.salkim.releasesError == nil, "304 must succeed without error: " .. tostring(st1.families.salkim.releasesError))
  assert(st1.families.salkim.latest and st1.families.salkim.latest.tag == "wineland-11.0-20261222", "304 must keep cached releases")
elseif mode == "rate_limit" then
  local r = backend.refresh_proton_releases({ family = "salkim", force = true })
  assert(r.ok == true and r.started == true)
  wait_idle(backend, "salkim")
  local st = backend.get_proton_manager_state()
  assert(st.families.salkim.releasesError and st.families.salkim.releasesError:find("rate limit", 1, true), "expected rate limit error, got: " .. tostring(st.families.salkim.releasesError))
  assert(st.families.salkim.releasesError:find("min", 1, true), "expected reset time in minutes, got: " .. tostring(st.families.salkim.releasesError))
  local r2 = backend.refresh_proton_releases({ family = "salkim", force = true })
  local r3 = backend.refresh_proton_releases({ family = "ge", force = true })
  assert(r2.started == false and r3.started == false, "cooldown must block both salkim and ge even with force=true")
elseif mode == "rate_limit_persisted" then
  local r = backend.refresh_proton_releases({ family = "ge", force = true })
  assert(r.ok == true and r.started == false, "persisted cooldown must block after restart")
  local st = backend.get_proton_manager_state()
  assert(st.families.ge.releasesError and st.families.ge.releasesError:find("rate limit", 1, true))
elseif mode == "server_error_backoff" then
  local r1 = backend.refresh_proton_releases({ family = "salkim", force = false })
  assert(r1.ok == true and r1.started == true)
  wait_idle(backend, "salkim")
  local st = backend.get_proton_manager_state()
  assert(st.families.salkim.releasesError ~= nil)
  local r2 = backend.refresh_proton_releases({ family = "salkim", force = false })
  assert(r2.ok == true and r2.started == false, "500 must enter error backoff for force=false")
  local r3 = backend.refresh_proton_releases({ family = "salkim", force = true })
  assert(r3.ok == true and r3.started == true, "force=true must bypass 500 error backoff")
  wait_idle(backend, "salkim")
elseif mode == "purge_cache" then
  assert(exists(cache_file), "cache file must exist before purge")
  local res = backend.purge_all_data()
  assert(res.ok == true)
  assert(not exists(cache_file), "purge_all_data must remove proton-releases-cache.json")
  local st = backend.get_proton_manager_state()
  assert(st.families.salkim.latest == nil, "in-memory cache must reset on purge")
  assert(st.families.salkim.releasesError == nil)
end
'''

def run_mode(mode, extra_env=None):
    env = dict(base_env)
    if extra_env:
        env.update(extra_env)
    cache_file = os.path.join(sys.argv[3], "millennium", "plugins", "launch-manager", "proton-releases-cache.json")
    code = (lua_template
        .replace("__BACKEND_PATH__", json.dumps(sys.argv[1]))
        .replace("__STEAM_ROOT__", json.dumps(sys.argv[4]))
        .replace("__CACHE_FILE__", json.dumps(cache_file))
        .replace("__MODE__", json.dumps(mode)))
    proc = subprocess.run(["luajit", "-e", code], env=env, capture_output=True, text=True)
    if proc.returncode != 0:
        raise AssertionError(f"mode={mode} failed:\\nSTDOUT:{proc.stdout}\\nSTDERR:{proc.stderr}")

try:
    run_mode("first_fetch")
    assert state["salkim_200"] == 1 and state["salkim_304"] == 0, state

    run_mode("restart_and_304")
    assert state["salkim_200"] == 1 and state["salkim_304"] == 1, state
    assert state["last_inm"] == 'W/"salkim-v1"', state

    run_mode("rate_limit", {"PLM_TEST_SALKIM_API": f"http://127.0.0.1:{port}/rate-limit"})
    assert state["rate_hits"] == 1 and state["ge_hits"] == 0, state

    run_mode("rate_limit_persisted", {"PLM_TEST_SALKIM_API": f"http://127.0.0.1:{port}/rate-limit"})
    assert state["rate_hits"] == 1 and state["ge_hits"] == 0, state

    run_mode("purge_cache")

    run_mode("server_error_backoff", {"PLM_TEST_SALKIM_API": f"http://127.0.0.1:{port}/server-error"})
    assert state["err_hits"] == 2, state
finally:
    srv.shutdown()
`;

    execFileSync('python3', ['-c', pyScript, BACKEND_PATH, homeDir, configRoot, steamRoot, fakeProc], {
      stdio: 'pipe',
    });
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});
