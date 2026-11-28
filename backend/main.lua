local millennium = require("millennium")
local fs = require("fs")
local json = require("json")
local logger = require("logger")

local MAX_PAYLOAD_BYTES = 4 * 1024 * 1024

local function get_config_dir()
	local xdg = os.getenv("XDG_CONFIG_HOME")
	local base
	if xdg and xdg ~= "" then
		base = xdg:gsub("/+$", "")
	else
		local home = os.getenv("HOME")
		if not home or home == "" then
			return nil, "Variavel de ambiente HOME nao definida"
		end
		base = home:gsub("/+$", "") .. "/.config"
	end
	return base .. "/millennium/plugins/launch-manager", nil
end

local function resolve_profiles_path()
	local dir, err = get_config_dir()
	if not dir then
		return nil, nil, err
	end
	return dir, dir .. "/profiles.json", nil
end

local function rename_file(src, dst)
	if type(fs.rename) == "function" then
		local ok, err = fs.rename(src, dst)
		if ok then
			return true, nil
		end
		return false, err or "Falha ao renomear arquivo via fs.rename"
	end
	local ok, err = os.rename(src, dst)
	if not ok then
		return false, err or "Falha ao renomear arquivo via os.rename"
	end
	return true, nil
end

---@ffi
---@return table
function get_storage_path()
	local _, path, err = resolve_profiles_path()
	if not path then
		return { ok = false, error = err or "Caminho indisponivel" }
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

	local file, open_err = io.open(path, "rb")
	if not file then
		return { ok = false, exists = true, raw = "", path = path, error = tostring(open_err or "Falha ao abrir profiles.json") }
	end

	local content, read_err = file:read("*a")
	file:close()

	if content == nil then
		return { ok = false, exists = true, raw = "", path = path, error = tostring(read_err or "Falha ao ler profiles.json") }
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
		return { ok = false, error = "Payload JSON invalido ou vazio" }
	end

	if #raw > MAX_PAYLOAD_BYTES then
		return { ok = false, error = "Payload excede o limite de 4 MiB" }
	end

	local decode_ok, decode_res = pcall(json.decode, raw)
	if not decode_ok or type(decode_res) ~= "table" then
		return { ok = false, error = "Payload nao e um objeto JSON valido" }
	end

	local dir, path, path_err = resolve_profiles_path()
	if not dir or not path then
		return { ok = false, error = path_err or "Falha ao resolver caminho de configuracao" }
	end

	if not fs.exists(dir) then
		local created, create_err = fs.create_directories(dir)
		if (not created and create_err) or not fs.exists(dir) then
			return { ok = false, path = path, error = tostring(create_err or "Falha ao criar diretorio de configuracao") }
		end
	end

	local tmp_path = path .. ".tmp"
	local file, open_err = io.open(tmp_path, "wb")
	if not file then
		return { ok = false, path = path, error = tostring(open_err or "Falha ao abrir arquivo temporario") }
	end

	local wrote, write_err = file:write(raw)
	local closed, close_err = file:close()
	if not wrote or not closed then
		pcall(fs.remove, tmp_path)
		return { ok = false, path = path, error = tostring(write_err or close_err or "Falha ao gravar arquivo temporario") }
	end

	local renamed, rename_err = rename_file(tmp_path, path)
	if not renamed then
		pcall(fs.remove, tmp_path)
		return { ok = false, path = path, error = tostring(rename_err or "Falha ao concluir gravacao atomica") }
	end

	return { ok = true, path = path }
end

local function on_load()
	logger:info("Proton & Gamescope Launch Manager backend carregado (Millennium " .. tostring(millennium.version()) .. ")")
	millennium.ready()
end

local function on_unload()
	logger:info("Proton & Gamescope Launch Manager backend descarregado")
end

return {
	on_load = on_load,
	on_unload = on_unload,
	get_storage_path = get_storage_path,
	load_profiles = load_profiles,
	save_profiles = save_profiles,
}
