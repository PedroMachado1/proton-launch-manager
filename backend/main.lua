local millennium = require("millennium")
local fs = require("fs")
local http = require("http")
local json = require("json")
local logger = require("logger")
local utils = require("utils")

local MAX_PAYLOAD_BYTES = 4 * 1024 * 1024
local ANR_RELEASES_API = "https://api.github.com/repos/apex-compute/ANR/releases/latest"
local ANR_DOWNLOAD_PREFIX = "https://github.com/apex-compute/ANR/releases/download/"
local ANR_FOLDER_NAME = "Apex Neural Rendering FG"
local ANR_RECORD_FILE = "nr_fg_install.json"
local ANR_CONFIG_REL = "dlssg/nr_fg.ini"
local ANR_OPTISCALER_VALUES = {
	FGInput = "nvngxfg",
	FGNvngxReplacement = "Apex Neural Rendering FG",
	DisableHudless = "false",
}
local ANR_USER_AGENT = "proton-launch-manager"
local tmp_seq = 0

local function next_tmp_suffix()
	tmp_seq = tmp_seq + 1
	return tostring(os.time()) .. "." .. tostring(tmp_seq)
end

local function strip_trailing_slashes(p)
	return (p:gsub("/+$", ""))
end

local function shell_quote(s)
	return "'" .. tostring(s):gsub("'", "'\\''") .. "'"
end

local function get_home_dir()
	local home = os.getenv("HOME")
	if not home or home == "" then
		return nil, "HOME environment variable is not set"
	end
	return strip_trailing_slashes(home), nil
end

local function get_config_dir()
	local xdg = os.getenv("XDG_CONFIG_HOME")
	local base
	if xdg and xdg:sub(1, 1) == "/" then
		base = strip_trailing_slashes(xdg)
	else
		local home, err = get_home_dir()
		if not home then
			return nil, err
		end
		base = home .. "/.config"
	end
	return base .. "/millennium/plugins/launch-manager", nil
end

local function get_anr_cache_dir()
	local xdg = os.getenv("XDG_CACHE_HOME")
	local base
	if xdg and xdg:sub(1, 1) == "/" then
		base = strip_trailing_slashes(xdg)
	else
		local home, err = get_home_dir()
		if not home then
			return nil, err
		end
		base = home .. "/.cache"
	end
	return base .. "/proton-launch-manager/anr", nil
end

local function resolve_profiles_path()
	local dir, err = get_config_dir()
	if not dir then
		return nil, nil, err
	end
	return dir, dir .. "/profiles.json", nil
end

local function decode_rpc_table(payload_json)
	local raw = payload_json
	if type(raw) == "table" then
		if type(raw.payload) == "string" then
			raw = raw.payload
		else
			return raw, nil
		end
	end

	if type(raw) ~= "string" or raw == "" then
		return {}, nil
	end

	if #raw > MAX_PAYLOAD_BYTES then
		return nil, "Payload exceeds the 4 MiB limit"
	end

	local ok, decoded = pcall(json.decode, raw)
	if not ok or type(decoded) ~= "table" then
		return nil, "Payload is not a valid JSON object"
	end
	return decoded, nil
end

local function rename_file(src, dst)
	if type(fs.rename) == "function" then
		local call_ok, ok, err = pcall(fs.rename, src, dst, false)
		if call_ok and ok then
			return true, nil
		end
		return false, tostring((call_ok and err) or ok or "Failed to rename file via fs.rename")
	end
	local ok, err = os.rename(src, dst)
	if not ok then
		return false, tostring(err or "Failed to rename file via os.rename")
	end
	return true, nil
end

local function read_file_bytes(path)
	local file, open_err = io.open(path, "rb")
	if not file then
		return nil, tostring(open_err or "Failed to open file")
	end
	local content, read_err = file:read("*a")
	file:close()
	if content == nil then
		return nil, tostring(read_err or "Failed to read file")
	end
	return content, nil
end

local function atomic_write_file(path, content)
	local dir = path:match("^(.*)/[^/]+$")
	if dir and dir ~= "" and not fs.exists(dir) then
		local created, create_err = fs.create_directories(dir)
		if (not created and create_err) or not fs.exists(dir) then
			return false, tostring(create_err or "Failed to create directory")
		end
	end

	local tmp_path = path .. ".tmp." .. next_tmp_suffix()
	local file, open_err = io.open(tmp_path, "wb")
	if not file then
		return false, tostring(open_err or "Failed to open temporary file")
	end

	local wrote, write_err = file:write(content)
	local closed, close_err = file:close()
	if not wrote or not closed then
		pcall(fs.remove, tmp_path)
		return false, tostring(write_err or close_err or "Failed to write temporary file")
	end

	local renamed, rename_err = rename_file(tmp_path, path)
	if not renamed then
		pcall(fs.remove, tmp_path)
		return false, tostring(rename_err or "Failed to complete atomic write")
	end
	return true, nil
end

local function remove_tree(path)
	if not path or path == "" or not fs.exists(path) then
		return true, nil
	end
	if type(fs.remove_all) == "function" then
		local res, err = fs.remove_all(path)
		if err ~= nil or res == false or res == nil or fs.exists(path) then
			return false, tostring(err or "Failed to remove directory tree")
		end
		return true, nil
	end
	local _, code = utils.exec("rm -rf " .. shell_quote(path) .. " 2>&1")
	if code ~= 0 or fs.exists(path) then
		return false, "Failed to remove directory tree"
	end
	return true, nil
end

local function remove_dir_if_empty(dir)
	if not dir or dir == "" or not fs.is_directory(dir) then
		return
	end
	local entries = fs.list(dir)
	if type(entries) == "table" and #entries == 0 then
		pcall(fs.remove, dir)
	end
end

local function is_valid_app_id(value)
	local s = tostring(value or "")
	return s:match("^%d+$") ~= nil and s ~= "0"
end

local function is_valid_sha256(value)
	return type(value) == "string" and #value == 64 and value:match("^[0-9a-fA-F]+$") ~= nil
end

local function compute_sha256(path)
	local out, code = utils.exec("sha256sum " .. shell_quote(path) .. " 2>&1")
	if code == 0 and type(out) == "string" then
		local hash = out:match("^([0-9a-fA-F]+)%s")
		if is_valid_sha256(hash) then
			return hash:lower(), nil
		end
	end
	local py_cmd = "python3 -c " .. shell_quote("import hashlib,sys; print(hashlib.sha256(open(sys.argv[1],'rb').read()).hexdigest())") .. " " .. shell_quote(path) .. " 2>&1"
	local py_out, py_code = utils.exec(py_cmd)
	if py_code == 0 and type(py_out) == "string" then
		local hash = py_out:match("^([0-9a-fA-F]+)")
		if is_valid_sha256(hash) then
			return hash:lower(), nil
		end
	end
	return nil, "Failed to compute SHA-256 checksum (sha256sum/python3 unavailable or failed)"
end

local function extract_anr_zip(zip_path, staging_dir, existing_dir)
	local py_script = table.concat({
		"import os, posixpath, stat, sys, zipfile",
		"zip_path, dest, existing_dir, root_prefix = sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4]",
		"keep_rel = 'dlssg/nr_fg.ini'",
		"keep_src = os.path.join(existing_dir, keep_rel) if existing_dir else ''",
		"keep_bytes = open(keep_src, 'rb').read() if keep_src and os.path.isfile(keep_src) else None",
		"keep_path = os.path.join(dest, keep_rel)",
		"with zipfile.ZipFile(zip_path, 'r') as zf:",
		"    members = []",
		"    for info in zf.infolist():",
		"        name = info.filename.replace('\\\\', '/')",
		"        if info.is_dir():",
		"            continue",
		"        if name.startswith('/') or '..' in name.split('/') or ':' in name:",
		"            raise ValueError('Unsafe archive path: ' + name)",
		"        mode = (info.external_attr >> 16)",
		"        if stat.S_ISLNK(mode):",
		"            raise ValueError('Symlinks are not allowed in ANR archive: ' + name)",
		"        if not name.startswith(root_prefix):",
		"            continue",
		"        rel = posixpath.normpath(name[len(root_prefix):])",
		"        if rel in ('', '.') or rel.startswith('/') or rel.startswith('..'):",
		"            raise ValueError('Unsafe relative path: ' + rel)",
		"        members.append((info, rel))",
		"    if not members:",
		"        raise ValueError('ANR archive did not contain ' + root_prefix)",
		"    os.makedirs(dest, exist_ok=True)",
		"    for info, rel in members:",
		"        target = os.path.join(dest, rel)",
		"        if rel.lower() == keep_rel and keep_bytes is not None:",
		"            continue",
		"        os.makedirs(os.path.dirname(target), exist_ok=True)",
		"        with zf.open(info, 'r') as src, open(target, 'wb') as dst:",
		"            while True:",
		"                chunk = src.read(65536)",
		"                if not chunk:",
		"                    break",
		"                dst.write(chunk)",
		"    if keep_bytes is not None:",
		"        os.makedirs(os.path.dirname(keep_path), exist_ok=True)",
		"        with open(keep_path, 'wb') as f:",
		"            f.write(keep_bytes)",
	}, "\n")

	local cmd = "python3 -c "
		.. shell_quote(py_script)
		.. " "
		.. shell_quote(zip_path)
		.. " "
		.. shell_quote(staging_dir)
		.. " "
		.. shell_quote(existing_dir or "")
		.. " "
		.. shell_quote(ANR_FOLDER_NAME .. "/")
		.. " 2>&1"

	local out, code = utils.exec(cmd)
	if code ~= 0 then
		return false, "Failed to extract ANR archive: " .. tostring(out or "exit code " .. tostring(code))
	end
	return true, nil
end

local function count_table_keys(t)
	if type(t) ~= "table" then
		return 0
	end
	local count = 0
	for _ in pairs(t) do
		count = count + 1
	end
	return count
end

local function load_anr_manifest()
	local cache_dir, err = get_anr_cache_dir()
	if not cache_dir then
		return nil, nil, err
	end
	local manifest_path = cache_dir .. "/manifest.json"
	if not fs.exists(manifest_path) then
		return cache_dir, { version = 1, installed_apps = {} }, nil
	end
	local raw, read_err = read_file_bytes(manifest_path)
	if not raw or raw == "" then
		if read_err then
			logger:warn("Failed to read ANR manifest.json: " .. tostring(read_err))
		end
		return cache_dir, { version = 1, installed_apps = {} }, read_err
	end
	local ok, decoded = pcall(json.decode, raw)
	if not ok or type(decoded) ~= "table" then
		logger:warn("Corrupt ANR manifest.json; resetting in-memory manifest")
		return cache_dir, { version = 1, installed_apps = {} }, "Corrupt ANR manifest.json"
	end
	if type(decoded.installed_apps) ~= "table" then
		decoded.installed_apps = {}
	end
	return cache_dir, decoded, nil
end

local function save_anr_manifest(cache_dir, manifest)
	if not cache_dir then
		return false, "Cache directory unavailable"
	end
	if type(manifest.installed_apps) ~= "table" then
		manifest.installed_apps = {}
	end
	local encoded = json.encode(manifest)
	return atomic_write_file(cache_dir .. "/manifest.json", encoded)
end

local function trim_str(s)
	return (tostring(s or ""):gsub("^%s+", ""):gsub("%s+$", ""))
end

local function read_ini_section_values(text, target_section, keys)
	local result = {}
	local target_lower = target_section:lower()
	local wanted = {}
	for _, k in ipairs(keys) do
		wanted[k:lower()] = k
	end
	local section = nil
	local normalized = text:gsub("^\xef\xbb\xbf", "")
	for line in (normalized .. "\n"):gmatch("(.-)\n") do
		local clean = line:gsub("\r$", "")
		local stripped = clean:match("^%s*(.-)%s*$")
		if stripped ~= "" and not stripped:match("^[;#]") then
			local sec = stripped:match("^%[([^%]]+)%]$")
			if sec then
				section = trim_str(sec):lower()
			elseif section == target_lower then
				local k, v = clean:match("^%s*([^:=]+)%s*[:=][ \t]*(.*)$")
				if k then
					local orig_key = wanted[trim_str(k):lower()]
					if orig_key then
						result[orig_key] = v
					end
				end
			end
		end
	end
	return result
end

local function update_ini_section(data, target_section, changes)
	local bom = ""
	local text = data
	if text:sub(1, 3) == "\xef\xbb\xbf" then
		bom = "\xef\xbb\xbf"
		text = text:sub(4)
	end

	local target_lower = target_section:lower()
	local newline = text:find("\r\n", 1, true) and "\r\n" or "\n"
	local pending = {}
	local key_order = {}
	for k, v in pairs(changes) do
		local lk = k:lower()
		pending[lk] = { key = k, value = v }
		table.insert(key_order, lk)
	end
	table.sort(key_order)

	local output = {}
	local section = nil

	local function append_pending(current_section)
		if current_section ~= target_lower then
			return
		end
		for _, lk in ipairs(key_order) do
			local entry = pending[lk]
			if entry and type(entry.value) == "string" then
				if #output > 0 and not output[#output]:match("[\r\n]$") then
					table.insert(output, newline)
				end
				table.insert(output, entry.key .. "=" .. entry.value .. newline)
				pending[lk] = nil
			end
		end
	end

	local pos = 1
	local len = #text
	while pos <= len do
		local nl_start, nl_end = text:find("\r?\n", pos)
		local line
		local eol = ""
		if nl_start then
			line = text:sub(pos, nl_start - 1)
			eol = text:sub(nl_start, nl_end)
			pos = nl_end + 1
		else
			line = text:sub(pos)
			pos = len + 1
		end

		local stripped = line:match("^%s*(.-)%s*$")
		if stripped == "" or stripped:match("^[;#]") then
			table.insert(output, line .. eol)
		else
			local sec = stripped:match("^%[([^%]]+)%]$")
			if sec then
				append_pending(section)
				section = trim_str(sec):lower()
				table.insert(output, line .. eol)
			elseif section == target_lower then
				local prefix, k = line:match("^(%s*([^:=]+)%s*[:=][ \t]*).*$")
				if prefix and k then
					local lk = trim_str(k):lower()
					local entry = pending[lk]
					if entry then
						pending[lk] = nil
						if type(entry.value) == "string" then
							table.insert(output, prefix .. entry.value .. eol)
						end
					else
						table.insert(output, line .. eol)
					end
				else
					table.insert(output, line .. eol)
				end
			else
				table.insert(output, line .. eol)
			end
		end
	end

	append_pending(section)

	local has_remaining = false
	for _, lk in ipairs(key_order) do
		local entry = pending[lk]
		if entry and type(entry.value) == "string" then
			has_remaining = true
			break
		end
	end
	if has_remaining then
		if #output > 0 and not output[#output]:match("[\r\n]$") then
			table.insert(output, newline)
		end
		table.insert(output, "[" .. target_section .. "]" .. newline)
		for _, lk in ipairs(key_order) do
			local entry = pending[lk]
			if entry and type(entry.value) == "string" then
				table.insert(output, entry.key .. "=" .. entry.value .. newline)
				pending[lk] = nil
			end
		end
	end

	return bom .. table.concat(output)
end

local function apply_anr_to_ini(ini_path, record_path, previous_record_path)
	local read_rec_path = previous_record_path or record_path
	local existing_before = {}
	local ini_existed = nil
	if read_rec_path and fs.exists(read_rec_path) then
		local raw_rec = read_file_bytes(read_rec_path)
		if raw_rec then
			local ok, decoded = pcall(json.decode, raw_rec)
			if ok and type(decoded) == "table" then
				if type(decoded.before) == "table" then
					existing_before = decoded.before
				end
				if type(decoded.ini_existed) == "boolean" then
					ini_existed = decoded.ini_existed
				end
			end
		end
	end

	local exists_now = fs.exists(ini_path)
	if ini_existed == nil then
		ini_existed = exists_now
	end

	if exists_now then
		local raw_ini, read_err = read_file_bytes(ini_path)
		if not raw_ini then
			return false, "Failed to read OptiScaler.ini: " .. tostring(read_err)
		end

		if next(existing_before) == nil then
			local current = read_ini_section_values(raw_ini, "FrameGen", {
				"FGInput",
				"FGNvngxReplacement",
				"DisableHudless",
			})
			existing_before = {
				FGInput = current.FGInput or "",
				FGNvngxReplacement = current.FGNvngxReplacement or "",
				DisableHudless = current.DisableHudless or "",
			}
		end

		local updated = update_ini_section(raw_ini, "FrameGen", ANR_OPTISCALER_VALUES)
		local wrote, write_err = atomic_write_file(ini_path, updated)
		if not wrote then
			return false, "Failed to update OptiScaler.ini: " .. tostring(write_err)
		end
	end

	local record = {
		optiscaler_ini = ini_path,
		ini_existed = ini_existed,
		before = existing_before,
	}
	return atomic_write_file(record_path, json.encode(record))
end

local function restore_ini_from_record(record_path)
	if not fs.exists(record_path) then
		return true
	end
	local raw_rec = read_file_bytes(record_path)
	if not raw_rec then
		return true
	end
	local ok, record = pcall(json.decode, raw_rec)
	if not ok or type(record) ~= "table" then
		return true
	end
	local ini_path = record.optiscaler_ini
	local before = record.before
	if type(ini_path) ~= "string" or ini_path == "" or not fs.exists(ini_path) then
		return true
	end
	local raw_ini = read_file_bytes(ini_path)
	if not raw_ini then
		return true
	end

	local changes = {}
	if type(before) == "table" and next(before) ~= nil then
		for _, key in ipairs({ "FGInput", "FGNvngxReplacement", "DisableHudless" }) do
			local prev = before[key]
			if type(prev) == "string" and prev ~= "" then
				changes[key] = prev
			else
				changes[key] = false
			end
		end
	else
		local current = read_ini_section_values(raw_ini, "FrameGen", {
			"FGInput",
			"FGNvngxReplacement",
			"DisableHudless",
		})
		if trim_str(current.FGNvngxReplacement):lower() == ANR_FOLDER_NAME:lower() then
			changes.FGNvngxReplacement = false
			if trim_str(current.FGInput):lower() == ANR_OPTISCALER_VALUES.FGInput:lower() then
				changes.FGInput = false
			end
			if trim_str(current.DisableHudless):lower() == ANR_OPTISCALER_VALUES.DisableHudless:lower() then
				changes.DisableHudless = false
			end
		end
	end

	if next(changes) == nil then
		return true
	end

	local output = update_ini_section(raw_ini, "FrameGen", changes)
	local wrote, err = atomic_write_file(ini_path, output)
	if not wrote then
		logger:warn("Failed to restore OptiScaler.ini at " .. ini_path .. ": " .. tostring(err))
		return false
	end
	return true
end

local function parse_library_folders_vdf(vdf_path)
	local paths = {}
	if not fs.exists(vdf_path) then
		return paths
	end
	local raw = read_file_bytes(vdf_path)
	if not raw then
		return paths
	end
	for lib_path in raw:gmatch('"path"%s*"([^"]+)"') do
		local cleaned = strip_trailing_slashes((lib_path:gsub("\\\\", "\\")))
		if cleaned ~= "" then
			table.insert(paths, cleaned)
		end
	end
	return paths
end

local function collect_steam_library_paths(extra_paths)
	local seen = {}
	local result = {}
	local function add(p)
		if type(p) ~= "string" then
			return
		end
		local cleaned = strip_trailing_slashes(p)
		if cleaned == "" or cleaned:sub(1, 1) ~= "/" or seen[cleaned] then
			return
		end
		seen[cleaned] = true
		table.insert(result, cleaned)
	end

	if type(extra_paths) == "table" then
		for _, p in ipairs(extra_paths) do
			add(p)
		end
	end

	local home = get_home_dir()
	if home then
		local defaults = {
			home .. "/.local/share/Steam",
			home .. "/.steam/steam",
			home .. "/.var/app/com.valvesoftware.Steam/.local/share/Steam",
		}
		for _, base in ipairs(defaults) do
			if fs.is_directory(base) then
				add(base)
				local vdf_paths = parse_library_folders_vdf(base .. "/steamapps/libraryfolders.vdf")
				for _, vp in ipairs(vdf_paths) do
					add(vp)
				end
			end
		end
	end
	return result
end

local function resolve_compatdata_dir(app_id, preferred_library, library_paths)
	local app_str = tostring(app_id)
	local libs = collect_steam_library_paths(library_paths)
	if type(preferred_library) == "string" and preferred_library ~= "" then
		local pref = strip_trailing_slashes(preferred_library)
		if pref:sub(1, 1) == "/" then
			table.insert(libs, 1, pref)
		end
	end

	local seen = {}
	local unique_libs = {}
	for _, lib in ipairs(libs) do
		if not seen[lib] then
			seen[lib] = true
			table.insert(unique_libs, lib)
		end
	end

	for _, lib in ipairs(unique_libs) do
		local compat = lib .. "/steamapps/compatdata/" .. app_str
		if fs.is_directory(compat) then
			return compat, lib, nil
		end
	end

	if type(preferred_library) == "string" and preferred_library:sub(1, 1) == "/" then
		local pref = strip_trailing_slashes(preferred_library)
		return pref .. "/steamapps/compatdata/" .. app_str, pref, nil
	end

	if #unique_libs > 0 then
		return unique_libs[1] .. "/steamapps/compatdata/" .. app_str, unique_libs[1], nil
	end

	return nil, nil, "No Steam library folder found for AppID " .. app_str
end

local function is_cache_valid(cache_dir, manifest)
	if not cache_dir or type(manifest) ~= "table" then
		return false
	end
	if type(manifest.asset) ~= "string" or manifest.asset == "" or not is_valid_sha256(manifest.sha256) then
		return false
	end
	local zip_path = cache_dir .. "/" .. manifest.asset
	if not fs.is_file(zip_path) then
		return false
	end
	local actual_sha = compute_sha256(zip_path)
	return actual_sha ~= nil and actual_sha == manifest.sha256:lower()
end

local function canonical_path(p)
	local cleaned = strip_trailing_slashes(tostring(p or ""))
	if cleaned == "" then
		return ""
	end
	if type(fs.canonical) == "function" and fs.exists(cleaned) then
		local ok, resolved = pcall(fs.canonical, cleaned)
		if ok and type(resolved) == "string" and resolved ~= "" then
			return strip_trailing_slashes(resolved)
		end
	end
	return cleaned
end

local function expand_home_path(p)
	local s = trim_str(p)
	if s == "" then
		return ""
	end
	if s == "~" then
		local home = get_home_dir()
		return home or s
	end
	if s:sub(1, 2) == "~/" then
		local home = get_home_dir()
		if home then
			return home .. s:sub(2)
		end
	end
	return s
end

local function get_faugus_candidates(prefer_flatpak)
	local home = get_home_dir()
	if not home then
		return {}
	end
	local xdg_data = os.getenv("XDG_DATA_HOME")
	local data_base = (xdg_data and xdg_data:sub(1, 1) == "/") and strip_trailing_slashes(xdg_data) or (home .. "/.local/share")
	local xdg_cfg = os.getenv("XDG_CONFIG_HOME")
	local cfg_base = (xdg_cfg and xdg_cfg:sub(1, 1) == "/") and strip_trailing_slashes(xdg_cfg) or (home .. "/.config")

	local native = {
		games_json = data_base .. "/faugus-launcher/games.json",
		config_json = cfg_base .. "/faugus-launcher/config.json",
		is_flatpak = false,
	}
	local flatpak = {
		games_json = home .. "/.var/app/io.github.Faugus.faugus-launcher/data/faugus-launcher/games.json",
		config_json = home .. "/.var/app/io.github.Faugus.faugus-launcher/config/faugus-launcher/config.json",
		is_flatpak = true,
	}

	if prefer_flatpak then
		return { flatpak, native }
	end
	return { native, flatpak }
end

local function read_faugus_default_prefix(config_json_path)
	local home = get_home_dir()
	local fallback = home and (home .. "/Faugus") or ""
	if not config_json_path or not fs.is_file(config_json_path) then
		return fallback
	end
	local raw = read_file_bytes(config_json_path)
	if not raw or raw == "" then
		return fallback
	end
	local ok, decoded = pcall(json.decode, raw)
	if not ok or type(decoded) ~= "table" then
		return fallback
	end
	local def_prefix = expand_home_path(decoded["default-prefix"] or "")
	if def_prefix ~= "" and def_prefix:sub(1, 1) == "/" then
		return strip_trailing_slashes(def_prefix)
	end
	return fallback
end

local function resolve_faugus_prefix_and_umu(game, config_json_path)
	if type(game) ~= "table" then
		return nil, nil, "Invalid Faugus game record"
	end
	local runner = tostring(game.runner or "")
	if runner == "Linux-Native" or runner == "Steam" then
		return nil, nil, "ANR FG requires a Windows/Proton prefix (Faugus runner is " .. runner .. ")"
	end
	local raw_prefix = trim_str(game.prefix or "")
	local prefix
	if raw_prefix == "" then
		local base = read_faugus_default_prefix(config_json_path)
		if base == "" then
			return nil, nil, "Could not resolve default Faugus prefix"
		end
		prefix = base .. "/default"
	else
		prefix = strip_trailing_slashes(expand_home_path(raw_prefix))
	end
	if prefix == "" or prefix:sub(1, 1) ~= "/" then
		return nil, nil, "Invalid Faugus prefix path: " .. tostring(game.prefix or "")
	end

	local umu_dir
	if fs.is_directory(prefix .. "/drive_c") then
		umu_dir = prefix .. "/drive_c/windows/system32/umu"
	elseif fs.is_directory(prefix .. "/pfx/drive_c") then
		umu_dir = prefix .. "/pfx/drive_c/windows/system32/umu"
	else
		umu_dir = prefix .. "/drive_c/windows/system32/umu"
	end
	return prefix, umu_dir, nil
end

local function load_faugus_games_list(games_json_path)
	if not games_json_path or not fs.is_file(games_json_path) then
		return nil, nil
	end
	local raw, read_err = read_file_bytes(games_json_path)
	if not raw or raw == "" then
		return nil, read_err
	end
	local ok, decoded = pcall(json.decode, raw)
	if not ok or type(decoded) ~= "table" then
		return nil, "Invalid JSON in " .. games_json_path
	end
	return decoded, nil
end

local function find_faugus_game(game_id, prefer_flatpak)
	if type(game_id) ~= "string" or game_id == "" then
		return nil, nil, "Invalid Faugus gameId"
	end
	local candidates = get_faugus_candidates(prefer_flatpak == true)
	for _, candidate in ipairs(candidates) do
		if fs.is_file(candidate.games_json) then
			local list = load_faugus_games_list(candidate.games_json)
			if type(list) == "table" then
				for _, item in ipairs(list) do
					if type(item) == "table" and tostring(item.gameid or "") == game_id then
						return item, candidate, nil
					end
				end
			end
		end
	end
	return nil, nil, nil
end

local function is_dest_dir_shared(manifest, exclude_app_str, dest_dir)
	if type(manifest) ~= "table" or type(manifest.installed_apps) ~= "table" then
		return false
	end
	local target = canonical_path(dest_dir)
	if target == "" then
		return false
	end
	for other_id, other_entry in pairs(manifest.installed_apps) do
		if other_id ~= exclude_app_str and type(other_entry) == "table" and type(other_entry.destDir) == "string" then
			if canonical_path(other_entry.destDir) == target then
				return true
			end
		end
	end
	return false
end

local function fetch_latest_anr_release()
	local resp, err = http.get(ANR_RELEASES_API, {
		timeout = 20,
		follow_redirects = true,
		verify_ssl = true,
		user_agent = ANR_USER_AGENT,
		headers = {
			Accept = "application/vnd.github+json",
		},
	})
	if not resp then
		return nil, "Failed to query ANR GitHub release: " .. tostring(err or "network error")
	end
	if resp.status ~= 200 or type(resp.body) ~= "string" then
		return nil, "GitHub API returned HTTP " .. tostring(resp.status)
	end

	local ok, release = pcall(json.decode, resp.body)
	if not ok or type(release) ~= "table" or type(release.assets) ~= "table" then
		return nil, "Invalid JSON from ANR GitHub release API"
	end

	local tag = tostring(release.tag_name or "")
	local addon_asset = nil
	local sums_asset = nil
	for _, asset in ipairs(release.assets) do
		local name = tostring(asset.name or "")
		if name:match("^anr%-fg%-.*%-addon%.zip$") then
			addon_asset = asset
		elseif name == "SHA256SUMS.txt" then
			sums_asset = asset
		end
	end

	if not addon_asset then
		return nil, "Latest ANR release (" .. tag .. ") has no anr-fg-*-addon.zip asset"
	end

	local asset_name = tostring(addon_asset.name or "")
	local url = tostring(addon_asset.browser_download_url or "")
	if url:sub(1, #ANR_DOWNLOAD_PREFIX) ~= ANR_DOWNLOAD_PREFIX then
		return nil, "Refusing unexpected ANR download URL: " .. url
	end

	local sha256 = nil
	if type(addon_asset.digest) == "string" then
		local digest_hex = addon_asset.digest:match("^sha256:([0-9a-fA-F]+)$")
		if is_valid_sha256(digest_hex) then
			sha256 = digest_hex:lower()
		end
	end

	if not sha256 and sums_asset and type(sums_asset.browser_download_url) == "string" then
		local sums_url = sums_asset.browser_download_url
		if sums_url:sub(1, #ANR_DOWNLOAD_PREFIX) == ANR_DOWNLOAD_PREFIX then
			local sums_resp = http.get(sums_url, {
				timeout = 15,
				follow_redirects = true,
				verify_ssl = true,
				user_agent = ANR_USER_AGENT,
			})
			if sums_resp and sums_resp.status == 200 and type(sums_resp.body) == "string" then
				for line in (sums_resp.body .. "\n"):gmatch("(.-)\n") do
					local h, f = line:match("^([0-9a-fA-F]+)%s+%*?(.-)%s*$")
					if f == asset_name and is_valid_sha256(h) then
						sha256 = h:lower()
						break
					end
				end
			end
		end
	end

	if not sha256 then
		return nil, "Missing SHA-256 checksum for " .. asset_name
	end

	return {
		tag = tag,
		asset = asset_name,
		url = url,
		sha256 = sha256,
	}, nil
end

local function ensure_anr_cache(cache_dir, manifest, force_update)
	if not force_update and is_cache_valid(cache_dir, manifest) then
		return cache_dir .. "/" .. manifest.asset, manifest, nil
	end

	local release, rel_err = fetch_latest_anr_release()
	if not release then
		if not force_update and is_cache_valid(cache_dir, manifest) then
			logger:warn("ANR update check failed, reusing cached archive: " .. tostring(rel_err))
			return cache_dir .. "/" .. manifest.asset, manifest, nil
		end
		return nil, manifest, rel_err
	end

	local target_zip = cache_dir .. "/" .. release.asset
	if fs.is_file(target_zip) then
		local existing_sha = compute_sha256(target_zip)
		if existing_sha and existing_sha == release.sha256 then
			manifest.tag = release.tag
			manifest.asset = release.asset
			manifest.url = release.url
			manifest.sha256 = release.sha256
			save_anr_manifest(cache_dir, manifest)
			return target_zip, manifest, nil
		end
	end

	if not fs.exists(cache_dir) then
		local created, create_err = fs.create_directories(cache_dir)
		if (not created and create_err) or not fs.exists(cache_dir) then
			return nil, manifest, "Failed to create ANR cache directory: " .. tostring(create_err)
		end
	end

	local tmp_zip = target_zip .. ".tmp." .. next_tmp_suffix()
	pcall(fs.remove, tmp_zip)
	local dl, dl_err = http.download(release.url, tmp_zip, {
		timeout = 120,
		follow_redirects = true,
		verify_ssl = true,
		user_agent = ANR_USER_AGENT,
	})
	if not dl or not dl.success or (dl.status and dl.status >= 400) then
		pcall(fs.remove, tmp_zip)
		return nil, manifest, "Failed to download " .. release.asset .. ": " .. tostring(dl_err or ("HTTP " .. tostring(dl and dl.status or "unknown")))
	end

	local actual_sha, sha_err = compute_sha256(tmp_zip)
	if not actual_sha or actual_sha ~= release.sha256 then
		pcall(fs.remove, tmp_zip)
		return nil, manifest, "SHA-256 verification failed for " .. release.asset .. ": " .. tostring(sha_err or "checksum mismatch")
	end

	local renamed, rename_err = rename_file(tmp_zip, target_zip)
	if not renamed then
		pcall(fs.remove, tmp_zip)
		return nil, manifest, "Failed to finalize ANR cache archive: " .. tostring(rename_err)
	end

	local entries = fs.list(cache_dir)
	if type(entries) == "table" then
		for _, entry in ipairs(entries) do
			if entry.is_file and entry.path ~= target_zip and entry.path:match("/anr%-fg%-.*%-addon%.zip$") then
				pcall(fs.remove, entry.path)
			end
		end
	end

	manifest.tag = release.tag
	manifest.asset = release.asset
	manifest.url = release.url
	manifest.sha256 = release.sha256
	local saved, save_err = save_anr_manifest(cache_dir, manifest)
	if not saved then
		logger:warn("Failed to persist ANR manifest.json: " .. tostring(save_err))
	end
	return target_zip, manifest, nil
end

local function build_anr_status_payload(app_id, cache_dir, manifest)
	local has_cache = false
	if cache_dir and type(manifest) == "table" and type(manifest.asset) == "string" and manifest.asset ~= "" then
		has_cache = fs.is_file(cache_dir .. "/" .. manifest.asset)
	end
	local app_entry = nil
	if app_id and is_valid_app_id(app_id) and type(manifest) == "table" and type(manifest.installed_apps) == "table" then
		app_entry = manifest.installed_apps[tostring(app_id)]
	end
	local installed_for_app = false
	local installed_path = ""
	local installed_tag = ""
	if type(app_entry) == "table" and type(app_entry.destDir) == "string" and fs.is_directory(app_entry.destDir) then
		installed_for_app = true
		installed_path = app_entry.destDir
		installed_tag = tostring(app_entry.tag or "")
	end

	return {
		ok = true,
		cacheDir = cache_dir or "",
		hasCache = has_cache,
		cachedTag = type(manifest) == "table" and tostring(manifest.tag or "") or "",
		cachedSha256 = type(manifest) == "table" and tostring(manifest.sha256 or "") or "",
		installedCount = type(manifest) == "table" and count_table_keys(manifest.installed_apps) or 0,
		installedForApp = installed_for_app,
		installedTag = installed_tag,
		installedPath = installed_path,
	}
end

local function remove_anr_entry(app_str, entry)
	if type(entry) ~= "table" then
		return true, nil
	end
	local dest_dir = entry.destDir
	if type(dest_dir) == "string" and dest_dir ~= "" and fs.exists(dest_dir) then
		local record_path = dest_dir .. "/" .. ANR_RECORD_FILE
		if fs.exists(record_path) then
			restore_ini_from_record(record_path)
			local ok, err = remove_tree(dest_dir)
			if not ok then
				local msg = "Failed to remove ANR folder for AppID " .. app_str .. ": " .. tostring(err)
				logger:warn(msg)
				return false, msg
			end
			local custom_dir = dest_dir:match("^(.*)/[^/]+$")
			remove_dir_if_empty(custom_dir)
		end
	end
	return true, nil
end

local function prune_anr_cache_if_unused(cache_dir, manifest)
	if count_table_keys(manifest.installed_apps) > 0 then
		return false
	end
	if cache_dir and fs.exists(cache_dir) then
		remove_tree(cache_dir)
		local parent_dir = cache_dir:match("^(.*)/[^/]+$")
		remove_dir_if_empty(parent_dir)
		return true
	end
	return false
end

---@ffi
---@return table
function get_storage_path()
	local _, path, err = resolve_profiles_path()
	if not path then
		return { ok = false, error = err or "Path unavailable" }
	end
	return { ok = true, path = path }
end

---@ffi
---@return table
function load_profiles()
	local _, path, path_err = resolve_profiles_path()
	if not path then
		return { ok = false, exists = false, raw = "", error = path_err }
	end

	if not fs.exists(path) then
		return { ok = true, exists = false, raw = "", path = path }
	end

	local content, read_err = read_file_bytes(path)
	if content == nil then
		return { ok = false, exists = true, raw = "", path = path, error = tostring(read_err or "Failed to read profiles.json") }
	end

	return { ok = true, exists = true, raw = content, path = path }
end

---@ffi
---@param payload_json string
---@return table
function save_profiles(payload_json)
	local raw = payload_json
	if type(raw) == "table" and type(raw.payload) == "string" then
		raw = raw.payload
	end

	if type(raw) ~= "string" or raw == "" then
		return { ok = false, error = "Invalid or empty JSON payload" }
	end

	if #raw > MAX_PAYLOAD_BYTES then
		return { ok = false, error = "Payload exceeds the 4 MiB limit" }
	end

	local decode_ok, decode_res = pcall(json.decode, raw)
	if not decode_ok or type(decode_res) ~= "table" then
		return { ok = false, error = "Payload is not a valid JSON object" }
	end

	local _, path, path_err = resolve_profiles_path()
	if not path then
		return { ok = false, error = path_err or "Failed to resolve configuration path" }
	end

	local ok, write_err = atomic_write_file(path, raw)
	if not ok then
		return { ok = false, path = path, error = tostring(write_err or "Failed to save profiles.json") }
	end

	return { ok = true, path = path }
end

---@ffi
---@param payload_json string
---@return table
function get_faugus_game(payload_json)
	local req, req_err = decode_rpc_table(payload_json)
	if not req then
		return { ok = false, error = req_err }
	end
	local game_id = type(req.gameId) == "string" and trim_str(req.gameId) or ""
	if game_id == "" then
		return { ok = false, error = "Invalid Faugus gameId" }
	end

	local game, candidate = find_faugus_game(game_id, req.isFlatpak == true)
	if not game or not candidate then
		return { ok = true, found = false }
	end

	local resolved_prefix = resolve_faugus_prefix_and_umu(game, candidate.config_json)
	return {
		ok = true,
		found = true,
		game = {
			gameid = tostring(game.gameid or ""),
			title = tostring(game.title or ""),
			path = tostring(game.path or ""),
			prefix = tostring(game.prefix or ""),
			resolvedPrefix = resolved_prefix or "",
			runner = tostring(game.runner or ""),
			launch_arguments = tostring(game.launch_arguments or ""),
			game_arguments = tostring(game.game_arguments or ""),
			gamemode = game.gamemode,
			mangohud = game.mangohud,
			wayland = game.wayland,
			wow64 = game.wow64,
			gamesJsonPath = candidate.games_json,
			isFlatpak = candidate.is_flatpak,
		},
	}
end

---@ffi
---@param payload_json string
---@return table
function update_faugus_game(payload_json)
	local req, req_err = decode_rpc_table(payload_json)
	if not req then
		return { ok = false, error = req_err }
	end
	local game_id = type(req.gameId) == "string" and trim_str(req.gameId) or ""
	if game_id == "" then
		return { ok = false, error = "Invalid Faugus gameId" }
	end

	local game, candidate = find_faugus_game(game_id, req.isFlatpak == true)
	if not game or not candidate then
		return { ok = false, error = "Faugus game not found in games.json: " .. game_id }
	end

	local launch_args = type(req.launchArguments) == "string" and req.launchArguments or ""
	local game_args = type(req.gameArguments) == "string" and req.gameArguments or ""
	local clear_toggles = (req.clearFaugusToggles ~= false) and "1" or "0"

	local py_script = table.concat({
		"import json, os, sys",
		"path, game_id, launch_args, game_args, clear_toggles = sys.argv[1:6]",
		"with open(path, 'r', encoding='utf-8') as f:",
		"    games = json.load(f)",
		"if not isinstance(games, list):",
		"    raise ValueError('games.json is not a JSON array')",
		"found = False",
		"for item in games:",
		"    if isinstance(item, dict) and str(item.get('gameid', '')) == game_id:",
		"        item['launch_arguments'] = launch_args",
		"        item['game_arguments'] = game_args",
		"        if clear_toggles == '1':",
		"            item['gamemode'] = False",
		"            item['mangohud'] = False",
		"            item['wayland'] = False",
		"            item['wow64'] = False",
		"        found = True",
		"        break",
		"if not found:",
		"    raise LookupError('gameid not found: ' + game_id)",
		"tmp_path = f'{path}.tmp.{os.getpid()}'",
		"with open(tmp_path, 'w', encoding='utf-8') as f:",
		"    json.dump(games, f, indent=4, ensure_ascii=False)",
		"    f.flush()",
		"    os.fsync(f.fileno())",
		"os.replace(tmp_path, path)",
	}, "\n")

	local cmd = "python3 -c "
		.. shell_quote(py_script)
		.. " "
		.. shell_quote(candidate.games_json)
		.. " "
		.. shell_quote(game_id)
		.. " "
		.. shell_quote(launch_args)
		.. " "
		.. shell_quote(game_args)
		.. " "
		.. shell_quote(clear_toggles)
		.. " 2>&1"

	local out, code = utils.exec(cmd)
	if code ~= 0 then
		return { ok = false, error = "Failed to update Faugus games.json: " .. tostring(out or ("exit code " .. tostring(code))) }
	end

	local resolved_prefix = resolve_faugus_prefix_and_umu(game, candidate.config_json)
	return {
		ok = true,
		gamesJsonPath = candidate.games_json,
		isFlatpak = candidate.is_flatpak,
		resolvedPrefix = resolved_prefix or "",
	}
end

---@ffi
---@param payload_json string
---@return table
function get_anr_status(payload_json)
	local req, req_err = decode_rpc_table(payload_json)
	if not req then
		return { ok = false, error = req_err }
	end
	local cache_dir, manifest, err = load_anr_manifest()
	if not cache_dir then
		return { ok = false, error = err }
	end
	return build_anr_status_payload(req.appId, cache_dir, manifest)
end

---@ffi
---@param payload_json string
---@return table
function install_anr(payload_json)
	local req, req_err = decode_rpc_table(payload_json)
	if not req then
		return { ok = false, error = req_err }
	end
	if not is_valid_app_id(req.appId) then
		return { ok = false, error = "Invalid AppID" }
	end
	local app_str = tostring(req.appId)

	local cache_dir, manifest, man_err = load_anr_manifest()
	if not cache_dir then
		return { ok = false, error = man_err }
	end

	local faugus_game_id = type(req.faugusGameId) == "string" and trim_str(req.faugusGameId) or ""
	local faugus_games_json = ""
	local compat_dir, library_path, umu_dir, compat_err

	if faugus_game_id ~= "" then
		local faugus_game, candidate = find_faugus_game(faugus_game_id, req.faugusFlatpak == true)
		if not faugus_game or not candidate then
			return { ok = false, error = "Faugus game not found in games.json: " .. faugus_game_id }
		end
		compat_dir, umu_dir, compat_err = resolve_faugus_prefix_and_umu(faugus_game, candidate.config_json)
		if not compat_dir or not umu_dir then
			return { ok = false, error = compat_err }
		end
		library_path = ""
		faugus_games_json = candidate.games_json
	else
		compat_dir, library_path, compat_err = resolve_compatdata_dir(app_str, req.libraryPath, req.libraryPaths)
		if not compat_dir then
			return { ok = false, error = compat_err }
		end
		umu_dir = compat_dir .. "/pfx/drive_c/windows/system32/umu"
	end

	local custom_dir = umu_dir .. "/OptiScaler/custom"
	local dest_dir = custom_dir .. "/" .. ANR_FOLDER_NAME
	local record_path = dest_dir .. "/" .. ANR_RECORD_FILE

	if fs.exists(dest_dir) and not fs.exists(record_path) then
		return { ok = false, error = "Refusing to overwrite unmanaged folder: " .. dest_dir }
	end

	local zip_path
	local dl_err
	zip_path, manifest, dl_err = ensure_anr_cache(cache_dir, manifest, req.forceUpdate == true)
	if not zip_path then
		return { ok = false, error = dl_err or "Failed to prepare ANR archive" }
	end

	if not fs.exists(custom_dir) then
		local created, create_err = fs.create_directories(custom_dir)
		if (not created and create_err) or not fs.exists(custom_dir) then
			return { ok = false, error = "Failed to create ANR parent directory: " .. tostring(create_err) }
		end
	end

	local suffix = next_tmp_suffix()
	local staging_dir = custom_dir .. "/.anr_staging_" .. suffix
	local backup_dir = custom_dir .. "/.anr_backup_" .. suffix
	remove_tree(staging_dir)

	local extracted, ext_err = extract_anr_zip(zip_path, staging_dir, fs.exists(dest_dir) and dest_dir or nil)
	if not extracted then
		remove_tree(staging_dir)
		return { ok = false, error = ext_err }
	end

	local ini_path = umu_dir .. "/OptiScaler.ini"
	local staging_record_path = staging_dir .. "/" .. ANR_RECORD_FILE
	local ini_ok, ini_err = apply_anr_to_ini(ini_path, staging_record_path, record_path)
	if not ini_ok then
		remove_tree(staging_dir)
		return { ok = false, error = ini_err }
	end

	if fs.exists(dest_dir) then
		local moved_old, move_old_err = rename_file(dest_dir, backup_dir)
		if not moved_old then
			remove_tree(staging_dir)
			return { ok = false, error = "Failed to back up existing ANR folder: " .. tostring(move_old_err) }
		end
		local moved_new, move_new_err = rename_file(staging_dir, dest_dir)
		if not moved_new then
			rename_file(backup_dir, dest_dir)
			remove_tree(staging_dir)
			return { ok = false, error = "Failed to finalize ANR folder: " .. tostring(move_new_err) }
		end
		remove_tree(backup_dir)
	else
		local moved_new, move_new_err = rename_file(staging_dir, dest_dir)
		if not moved_new then
			remove_tree(staging_dir)
			return { ok = false, error = "Failed to finalize ANR folder: " .. tostring(move_new_err) }
		end
	end

	manifest.installed_apps[app_str] = {
		compatDir = compat_dir,
		libraryPath = library_path or "",
		umuDir = umu_dir,
		destDir = dest_dir,
		tag = tostring(manifest.tag or ""),
		faugusGameId = faugus_game_id ~= "" and faugus_game_id or nil,
		faugusGamesJson = faugus_games_json ~= "" and faugus_games_json or nil,
		isShortcut = faugus_game_id ~= "" or ((tonumber(app_str) or 0) > 2147483647),
		updatedAt = os.date("!%Y-%m-%dT%H:%M:%SZ"),
	}
	local saved, save_err = save_anr_manifest(cache_dir, manifest)
	if not saved then
		return { ok = false, error = "ANR installed but failed to update manifest: " .. tostring(save_err) }
	end

	local status = build_anr_status_payload(app_str, cache_dir, manifest)
	status.configPath = dest_dir .. "/" .. ANR_CONFIG_REL
	return status
end

---@ffi
---@param payload_json string
---@return table
function remove_anr(payload_json)
	local req, req_err = decode_rpc_table(payload_json)
	if not req then
		return { ok = false, error = req_err }
	end
	if not is_valid_app_id(req.appId) then
		return { ok = false, error = "Invalid AppID" }
	end
	local app_str = tostring(req.appId)

	local cache_dir, manifest, man_err = load_anr_manifest()
	if not cache_dir then
		return { ok = false, error = man_err }
	end

	local entry = manifest.installed_apps[app_str]
	if type(entry) == "table" then
		if not is_dest_dir_shared(manifest, app_str, entry.destDir) then
			local ok_rem, rem_err = remove_anr_entry(app_str, entry)
			if not ok_rem then
				return { ok = false, error = rem_err or "Failed to remove ANR files" }
			end
		end
		manifest.installed_apps[app_str] = nil
	else
		local faugus_game_id = type(req.faugusGameId) == "string" and trim_str(req.faugusGameId) or ""
		local dest_dir = nil
		if faugus_game_id ~= "" then
			local faugus_game, candidate = find_faugus_game(faugus_game_id, req.faugusFlatpak == true)
			if faugus_game and candidate then
				local _, umu_dir = resolve_faugus_prefix_and_umu(faugus_game, candidate.config_json)
				if umu_dir then
					dest_dir = umu_dir .. "/OptiScaler/custom/" .. ANR_FOLDER_NAME
				end
			end
		else
			local compat_dir = resolve_compatdata_dir(app_str, req.libraryPath, req.libraryPaths)
			if compat_dir then
				dest_dir = compat_dir .. "/pfx/drive_c/windows/system32/umu/OptiScaler/custom/" .. ANR_FOLDER_NAME
			end
		end
		if dest_dir and not is_dest_dir_shared(manifest, app_str, dest_dir) then
			local ok_rem, rem_err = remove_anr_entry(app_str, { destDir = dest_dir })
			if not ok_rem then
				return { ok = false, error = rem_err or "Failed to remove ANR files" }
			end
		end
	end

	local pruned = prune_anr_cache_if_unused(cache_dir, manifest)
	if not pruned then
		save_anr_manifest(cache_dir, manifest)
	end

	local status = build_anr_status_payload(app_str, cache_dir, manifest)
	status.prunedCache = pruned
	return status
end

---@ffi
---@param payload_json string
---@return table
function reconcile_anr(payload_json)
	local req, req_err = decode_rpc_table(payload_json)
	if not req then
		return { ok = false, error = req_err }
	end

	local cache_dir, manifest, man_err = load_anr_manifest()
	if not cache_dir then
		return { ok = false, error = man_err }
	end

	local mounted_libs = {}
	local raw_libs = {}
	local has_mounted_info = false
	if type(req.libraryPaths) == "table" and #req.libraryPaths > 0 then
		has_mounted_info = true
		for _, lib in ipairs(req.libraryPaths) do
			if type(lib) == "string" and lib ~= "" then
				table.insert(raw_libs, strip_trailing_slashes(lib))
				mounted_libs[strip_trailing_slashes(lib)] = true
				mounted_libs[canonical_path(lib)] = true
			end
		end
	end

	if not has_mounted_info then
		return {
			ok = true,
			skipped = true,
			removedAppIds = {},
			prunedCache = false,
			remainingCount = count_table_keys(manifest.installed_apps),
		}
	end

	local installed_set = {}
	local installed_count = 0
	if type(req.installedAppIds) == "table" then
		for _, id in ipairs(req.installedAppIds) do
			local s = tostring(id)
			if is_valid_app_id(s) then
				if not installed_set[s] then
					installed_count = installed_count + 1
				end
				installed_set[s] = true
			end
		end
	end

	if installed_count == 0 then
		for _, lib in ipairs(raw_libs) do
			local steamapps_dir = lib .. "/steamapps"
			if fs.is_directory(steamapps_dir) then
				local entries = fs.list(steamapps_dir)
				if type(entries) == "table" then
					for _, item in ipairs(entries) do
						local fname = item.name or tostring(item.path or ""):match("([^/]+)$") or ""
						if item.is_file and fname:match("^appmanifest_%d+%.acf$") then
							return {
								ok = true,
								skipped = true,
								removedAppIds = {},
								prunedCache = false,
								remainingCount = count_table_keys(manifest.installed_apps),
							}
						end
					end
				end
			end
		end
	end

	local removed = {}
	local dirty = false
	local faugus_games_cache = {}
	for app_str, entry in pairs(manifest.installed_apps) do
		local lib = type(entry) == "table" and strip_trailing_slashes(tostring(entry.libraryPath or "")) or ""
		local lib_canon = lib ~= "" and canonical_path(lib) or ""
		local lib_is_mounted = (lib == "") or (mounted_libs[lib] == true) or (mounted_libs[lib_canon] == true)
		if lib_is_mounted then
			local is_faugus = type(entry) == "table" and type(entry.faugusGameId) == "string" and entry.faugusGameId ~= ""
			local is_shortcut = is_faugus or (type(entry) == "table" and entry.isShortcut == true) or ((tonumber(app_str) or 0) > 2147483647)
			local dest_missing = type(entry) == "table" and type(entry.destDir) == "string" and not fs.is_directory(entry.destDir)
			if dest_missing then
				manifest.installed_apps[app_str] = nil
				table.insert(removed, app_str)
				dirty = true
			elseif is_faugus and type(entry.faugusGamesJson) == "string" and fs.is_file(entry.faugusGamesJson) then
				local gj = entry.faugusGamesJson
				if faugus_games_cache[gj] == nil then
					local list = load_faugus_games_list(gj)
					if type(list) == "table" then
						local id_set = {}
						for _, item in ipairs(list) do
							if type(item) == "table" and item.gameid ~= nil then
								id_set[tostring(item.gameid)] = true
							end
						end
						faugus_games_cache[gj] = id_set
					else
						faugus_games_cache[gj] = false
					end
				end
				local id_set = faugus_games_cache[gj]
				if type(id_set) == "table" and not id_set[entry.faugusGameId] then
					local ok_rem = true
					if not is_dest_dir_shared(manifest, app_str, entry.destDir) then
						ok_rem = remove_anr_entry(app_str, entry)
					end
					if ok_rem then
						manifest.installed_apps[app_str] = nil
						table.insert(removed, app_str)
						dirty = true
					end
				end
			elseif not is_shortcut and not installed_set[app_str] then
				local ok_rem = true
				if not is_dest_dir_shared(manifest, app_str, entry.destDir) then
					ok_rem = remove_anr_entry(app_str, entry)
				end
				if ok_rem then
					manifest.installed_apps[app_str] = nil
					table.insert(removed, app_str)
					dirty = true
				end
			end
		end
	end

	local pruned = false
	if count_table_keys(manifest.installed_apps) == 0 and req.keepCacheIfEmpty ~= true then
		pruned = prune_anr_cache_if_unused(cache_dir, manifest)
	elseif dirty then
		save_anr_manifest(cache_dir, manifest)
	end

	return {
		ok = true,
		removedAppIds = removed,
		prunedCache = pruned,
		remainingCount = count_table_keys(manifest.installed_apps),
	}
end

---@ffi
---@return table
function clean_anr_cache()
	local cache_dir, manifest, man_err = load_anr_manifest()
	if not cache_dir then
		return { ok = false, error = man_err }
	end

	local removed_zip = false
	if fs.is_directory(cache_dir) then
		local entries = fs.list(cache_dir)
		if type(entries) == "table" then
			for _, entry in ipairs(entries) do
				if entry.is_file and entry.path:match("/anr%-fg%-.*%-addon%.zip") then
					pcall(fs.remove, entry.path)
					removed_zip = true
				end
			end
		end
	end

	local cleared_fields = (manifest.tag ~= nil) or (manifest.asset ~= nil) or (manifest.url ~= nil) or (manifest.sha256 ~= nil)
	manifest.tag = nil
	manifest.asset = nil
	manifest.url = nil
	manifest.sha256 = nil
	local pruned = prune_anr_cache_if_unused(cache_dir, manifest)
	if not pruned and (removed_zip or cleared_fields) then
		save_anr_manifest(cache_dir, manifest)
	end

	return {
		ok = true,
		removedZip = removed_zip,
		prunedCache = pruned,
		remainingCount = count_table_keys(manifest.installed_apps),
	}
end

local function on_load()
	logger:info("Proton & Gamescope Launch Manager backend loaded (Millennium " .. tostring(millennium.version()) .. ")")
	millennium.ready()
end

local function on_unload()
	logger:info("Proton & Gamescope Launch Manager backend unloaded")
end

return {
	on_load = on_load,
	on_unload = on_unload,
	get_storage_path = get_storage_path,
	load_profiles = load_profiles,
	save_profiles = save_profiles,
	get_faugus_game = get_faugus_game,
	update_faugus_game = update_faugus_game,
	get_anr_status = get_anr_status,
	install_anr = install_anr,
	remove_anr = remove_anr,
	reconcile_anr = reconcile_anr,
	clean_anr_cache = clean_anr_cache,
}
