local millennium = require("millennium")
local fs = require("fs")
local http = require("http")
local json = require("json")
local logger = require("logger")
local utils = require("utils")
local ffi_ok, ffi = pcall(require, "ffi")

local function log_error(msg)
	if type(logger.error) == "function" then
		logger:error(msg)
	else
		logger:warn(msg)
	end
end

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

local SHA256_K = {
	0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
	0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
	0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
	0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
	0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
	0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
	0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
	0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
}

local function sha256_pure_lua(data)
	local band = bit.band
	local bnot = bit.bnot
	local bxor = bit.bxor
	local lshift = bit.lshift
	local rshift = bit.rshift
	local ror = bit.ror
	local tobit = bit.tobit
	local tohex = bit.tohex

	local msg_len = #data
	local bit_len_lo = msg_len * 8
	local bit_len_hi = math.floor(bit_len_lo / 4294967296)
	bit_len_lo = bit_len_lo % 4294967296

	local rem = (msg_len + 9) % 64
	local pad_zeros = (rem == 0) and 0 or (64 - rem)
	local len_bytes = string.char(
		band(rshift(bit_len_hi, 24), 0xff),
		band(rshift(bit_len_hi, 16), 0xff),
		band(rshift(bit_len_hi, 8), 0xff),
		band(bit_len_hi, 0xff),
		band(rshift(bit_len_lo, 24), 0xff),
		band(rshift(bit_len_lo, 16), 0xff),
		band(rshift(bit_len_lo, 8), 0xff),
		band(bit_len_lo, 0xff)
	)
	local padded = data .. "\x80" .. string.rep("\0", pad_zeros) .. len_bytes

	local h0 = tobit(0x6a09e667)
	local h1 = tobit(0xbb67ae85)
	local h2 = tobit(0x3c6ef372)
	local h3 = tobit(0xa54ff53a)
	local h4 = tobit(0x510e527f)
	local h5 = tobit(0x9b05688c)
	local h6 = tobit(0x1f83d9ab)
	local h7 = tobit(0x5be0cd19)

	local w = {}
	local byte = string.byte
	for offset = 1, #padded, 64 do
		for i = 0, 15 do
			local p = offset + i * 4
			local b1, b2, b3, b4 = byte(padded, p, p + 3)
			w[i + 1] = tobit(lshift(b1, 24) + lshift(b2, 16) + lshift(b3, 8) + b4)
		end
		for i = 17, 64 do
			local v15 = w[i - 15]
			local v2 = w[i - 2]
			local s0 = bxor(ror(v15, 7), ror(v15, 18), rshift(v15, 3))
			local s1 = bxor(ror(v2, 17), ror(v2, 19), rshift(v2, 10))
			w[i] = tobit(w[i - 16] + s0 + w[i - 7] + s1)
		end

		local a, b, c, d, e, f, g, h = h0, h1, h2, h3, h4, h5, h6, h7
		for i = 1, 64 do
			local S1 = bxor(ror(e, 6), ror(e, 11), ror(e, 25))
			local ch = bxor(band(e, f), band(bnot(e), g))
			local temp1 = tobit(h + S1 + ch + SHA256_K[i] + w[i])
			local S0 = bxor(ror(a, 2), ror(a, 13), ror(a, 22))
			local maj = bxor(band(a, b), band(a, c), band(b, c))
			local temp2 = tobit(S0 + maj)

			h = g
			g = f
			f = e
			e = tobit(d + temp1)
			d = c
			c = b
			b = a
			a = tobit(temp1 + temp2)
		end

		h0 = tobit(h0 + a)
		h1 = tobit(h1 + b)
		h2 = tobit(h2 + c)
		h3 = tobit(h3 + d)
		h4 = tobit(h4 + e)
		h5 = tobit(h5 + f)
		h6 = tobit(h6 + g)
		h7 = tobit(h7 + h)
	end

	return tohex(h0, 8)
		.. tohex(h1, 8)
		.. tohex(h2, 8)
		.. tohex(h3, 8)
		.. tohex(h4, 8)
		.. tohex(h5, 8)
		.. tohex(h6, 8)
		.. tohex(h7, 8)
end

local function compute_sha256(path)
	local out, code = utils.exec("sha256sum " .. shell_quote(path) .. " 2>&1")
	if code == 0 and type(out) == "string" then
		local hash = out:match("^([0-9a-fA-F]+)%s")
		if is_valid_sha256(hash) then
			return hash:lower(), nil
		end
	end
	local bytes, read_err = read_file_bytes(path)
	if bytes == nil then
		return nil, "Failed to read file for SHA-256 verification: " .. tostring(read_err)
	end
	return sha256_pure_lua(bytes), nil
end

local CRC32_TABLE = nil
local function crc32_bytes(data)
	local band = bit.band
	local bxor = bit.bxor
	local rshift = bit.rshift
	if not CRC32_TABLE then
		local tbl = {}
		for i = 0, 255 do
			local c = i
			for _ = 1, 8 do
				if band(c, 1) ~= 0 then
					c = bxor(rshift(c, 1), 0xedb88320)
				else
					c = rshift(c, 1)
				end
			end
			tbl[i] = c
		end
		CRC32_TABLE = tbl
	end
	local tbl = CRC32_TABLE
	local crc = -1
	local byte = string.byte
	for i = 1, #data do
		crc = bxor(tbl[band(bxor(crc, byte(data, i)), 0xff)], rshift(crc, 8))
	end
	local res = bit.bnot(crc)
	if res < 0 then
		res = res + 4294967296
	end
	return res
end

local function read_u16_le(s, i)
	local b1, b2 = string.byte(s, i, i + 1)
	if not b2 then
		return nil
	end
	return b1 + b2 * 256
end

local function read_u32_le(s, i)
	local b1, b2, b3, b4 = string.byte(s, i, i + 3)
	if not b4 then
		return nil
	end
	return b1 + b2 * 256 + b3 * 65536 + b4 * 16777216
end

local INFLATE_PRIMARY_BITS = 9
local INFLATE_PRIMARY_MASK = 511
local INFLATE_LEN_BASE = {
	3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31,
	35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258,
}
local INFLATE_LEN_EXTRA = {
	0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2,
	3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0,
}
local INFLATE_DIST_BASE = {
	1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193,
	257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577,
}
local INFLATE_DIST_EXTRA = {
	0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6,
	7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13,
}
local INFLATE_CL_ORDER = { 17, 18, 19, 1, 9, 8, 10, 7, 11, 6, 12, 5, 13, 4, 14, 3, 15, 2, 16 }

local function build_huffman_table(lengths, num_syms)
	local count = {}
	local max_len = 0
	for l = 1, 15 do
		count[l] = 0
	end
	for sym = 0, num_syms - 1 do
		local len = lengths[sym + 1] or 0
		if len < 0 or len > 15 then
			return nil, "Invalid Huffman code length"
		end
		if len > 0 then
			count[len] = count[len] + 1
			if len > max_len then
				max_len = len
			end
		end
	end
	if max_len == 0 then
		return { primary = {}, count = count, first_code = {}, first_sym = {}, symbols = {}, max_len = 0 }, nil
	end

	local next_code = {}
	local first_code = {}
	local first_sym = {}
	local code = 0
	local sym_idx = 1
	for l = 1, max_len do
		code = code * 2
		first_code[l] = code
		next_code[l] = code
		first_sym[l] = sym_idx
		code = code + count[l]
		sym_idx = sym_idx + count[l]
		if code > bit.lshift(1, l) then
			return nil, "Oversubscribed Huffman tree"
		end
	end

	local symbols = {}
	local offsets = {}
	for l = 1, max_len do
		offsets[l] = first_sym[l]
	end
	local primary = {}
	local psize = bit.lshift(1, INFLATE_PRIMARY_BITS)
	for sym = 0, num_syms - 1 do
		local len = lengths[sym + 1] or 0
		if len > 0 then
			local c = next_code[len]
			next_code[len] = c + 1
			symbols[offsets[len]] = sym
			offsets[len] = offsets[len] + 1

			if len <= INFLATE_PRIMARY_BITS then
				local rev = 0
				local tmp = c
				for _ = 1, len do
					rev = rev * 2 + bit.band(tmp, 1)
					tmp = bit.rshift(tmp, 1)
				end
				local entry = bit.lshift(sym, 4) + len
				local step = bit.lshift(1, len)
				for idx = rev, psize - 1, step do
					primary[idx + 1] = entry
				end
			end
		end
	end

	return {
		primary = primary,
		count = count,
		first_code = first_code,
		first_sym = first_sym,
		symbols = symbols,
		max_len = max_len,
	}, nil
end

local FIXED_LIT_TABLE = nil
local FIXED_DIST_TABLE = nil

local function get_fixed_huffman_tables()
	if not FIXED_LIT_TABLE then
		local lit_lens = {}
		for i = 1, 144 do lit_lens[i] = 8 end
		for i = 145, 256 do lit_lens[i] = 9 end
		for i = 257, 280 do lit_lens[i] = 7 end
		for i = 281, 288 do lit_lens[i] = 8 end
		FIXED_LIT_TABLE = build_huffman_table(lit_lens, 288)
		local dist_lens = {}
		for i = 1, 32 do dist_lens[i] = 5 end
		FIXED_DIST_TABLE = build_huffman_table(dist_lens, 32)
	end
	return FIXED_LIT_TABLE, FIXED_DIST_TABLE
end

local function inflate_raw(src)
	local band = bit.band
	local bor = bit.bor
	local lshift = bit.lshift
	local rshift = bit.rshift
	local sbyte = string.byte
	local schar = string.char
	local unpack_fn = unpack

	local src_len = #src
	local pos = 1
	local bitbuf = 0
	local bitcount = 0

	local win = {}
	local win_len = 0
	local out_chunks = {}

	local function flush_range(start_idx, end_idx)
		local i = start_idx
		while i <= end_idx do
			local chunk_end = i + 4095
			if chunk_end > end_idx then
				chunk_end = end_idx
			end
			out_chunks[#out_chunks + 1] = schar(unpack_fn(win, i, chunk_end))
			i = chunk_end + 1
		end
	end

	local function maybe_flush_window()
		if win_len >= 65536 then
			local flush_n = win_len - 32768
			flush_range(1, flush_n)
			for i = 1, 32768 do
				win[i] = win[flush_n + i]
			end
			win_len = 32768
		end
	end

	local function read_bits(n)
		while bitcount < n do
			if pos > src_len then
				return nil, "Unexpected end of DEFLATE stream"
			end
			bitbuf = bor(bitbuf, lshift(sbyte(src, pos), bitcount))
			pos = pos + 1
			bitcount = bitcount + 8
		end
		local val = band(bitbuf, lshift(1, n) - 1)
		bitbuf = rshift(bitbuf, n)
		bitcount = bitcount - n
		return val, nil
	end

	local function align_to_byte()
		local skip = bitcount % 8
		if skip > 0 then
			bitbuf = rshift(bitbuf, skip)
			bitcount = bitcount - skip
		end
	end

	local function read_aligned_byte()
		if bitcount >= 8 then
			local b = band(bitbuf, 0xff)
			bitbuf = rshift(bitbuf, 8)
			bitcount = bitcount - 8
			return b, nil
		end
		if pos > src_len then
			return nil, "Unexpected end of DEFLATE stream"
		end
		local b = sbyte(src, pos)
		pos = pos + 1
		return b, nil
	end

	local function decode_sym(tbl)
		while bitcount < INFLATE_PRIMARY_BITS and pos <= src_len do
			bitbuf = bor(bitbuf, lshift(sbyte(src, pos), bitcount))
			pos = pos + 1
			bitcount = bitcount + 8
		end
		if bitcount > 0 then
			local entry = tbl.primary[band(bitbuf, INFLATE_PRIMARY_MASK) + 1]
			if entry then
				local len = band(entry, 15)
				if len <= bitcount then
					bitbuf = rshift(bitbuf, len)
					bitcount = bitcount - len
					return rshift(entry, 4), nil
				end
			end
		end
		local code = 0
		for l = 1, tbl.max_len do
			local b, berr = read_bits(1)
			if not b then
				return nil, berr
			end
			code = code * 2 + b
			local cnt = tbl.count[l]
			local first = tbl.first_code[l]
			if cnt and cnt > 0 and code >= first and code < first + cnt then
				return tbl.symbols[tbl.first_sym[l] + (code - first)], nil
			end
		end
		return nil, "Invalid Huffman code in DEFLATE stream"
	end

	while true do
		local bfinal, err = read_bits(1)
		if not bfinal then return nil, err end
		local btype
		btype, err = read_bits(2)
		if not btype then return nil, err end

		if btype == 0 then
			align_to_byte()
			local l1, l2, n1, n2
			l1, err = read_aligned_byte() if not l1 then return nil, err end
			l2, err = read_aligned_byte() if not l2 then return nil, err end
			n1, err = read_aligned_byte() if not n1 then return nil, err end
			n2, err = read_aligned_byte() if not n2 then return nil, err end
			local len = l1 + l2 * 256
			local nlen = n1 + n2 * 256
			if band(len + nlen, 0xffff) ~= 0xffff then
				return nil, "Invalid stored block length in DEFLATE stream"
			end
			for _ = 1, len do
				local b
				b, err = read_aligned_byte()
				if not b then return nil, err end
				win_len = win_len + 1
				win[win_len] = b
				if win_len >= 65536 then
					maybe_flush_window()
				end
			end
		elseif btype == 1 or btype == 2 then
			local lit_tbl, dist_tbl
			if btype == 1 then
				lit_tbl, dist_tbl = get_fixed_huffman_tables()
			else
				local hlit, hdist, hclen
				hlit, err = read_bits(5) if not hlit then return nil, err end
				hdist, err = read_bits(5) if not hdist then return nil, err end
				hclen, err = read_bits(4) if not hclen then return nil, err end
				hlit = hlit + 257
				hdist = hdist + 1
				hclen = hclen + 4

				local cl_lens = {}
				for i = 1, 19 do cl_lens[i] = 0 end
				for i = 1, hclen do
					local v
					v, err = read_bits(3)
					if not v then return nil, err end
					cl_lens[INFLATE_CL_ORDER[i]] = v
				end
				local cl_tbl
				cl_tbl, err = build_huffman_table(cl_lens, 19)
				if not cl_tbl then return nil, err end

				local all_lens = {}
				local total = hlit + hdist
				local idx = 1
				while idx <= total do
					local sym
					sym, err = decode_sym(cl_tbl)
					if not sym then return nil, err end
					if sym < 16 then
						all_lens[idx] = sym
						idx = idx + 1
					elseif sym == 16 then
						if idx == 1 then return nil, "Invalid repeat code in DEFLATE stream" end
						local rep
						rep, err = read_bits(2) if not rep then return nil, err end
						local prev = all_lens[idx - 1]
						for _ = 1, rep + 3 do
							all_lens[idx] = prev
							idx = idx + 1
						end
					elseif sym == 17 then
						local rep
						rep, err = read_bits(3) if not rep then return nil, err end
						for _ = 1, rep + 3 do
							all_lens[idx] = 0
							idx = idx + 1
						end
					elseif sym == 18 then
						local rep
						rep, err = read_bits(7) if not rep then return nil, err end
						for _ = 1, rep + 11 do
							all_lens[idx] = 0
							idx = idx + 1
						end
					else
						return nil, "Invalid code-length symbol in DEFLATE stream"
					end
				end

				local lit_lens = {}
				for i = 1, hlit do lit_lens[i] = all_lens[i] or 0 end
				local dist_lens = {}
				for i = 1, hdist do dist_lens[i] = all_lens[hlit + i] or 0 end
				lit_tbl, err = build_huffman_table(lit_lens, hlit)
				if not lit_tbl then return nil, err end
				dist_tbl, err = build_huffman_table(dist_lens, hdist)
				if not dist_tbl then return nil, err end
			end

			while true do
				local sym
				sym, err = decode_sym(lit_tbl)
				if not sym then return nil, err end
				if sym < 256 then
					win_len = win_len + 1
					win[win_len] = sym
					if win_len >= 65536 then
						maybe_flush_window()
					end
				elseif sym == 256 then
					break
				elseif sym <= 285 then
					local li = sym - 256
					local extra_bits = INFLATE_LEN_EXTRA[li]
					local length = INFLATE_LEN_BASE[li]
					if extra_bits > 0 then
						local ex
						ex, err = read_bits(extra_bits)
						if not ex then return nil, err end
						length = length + ex
					end
					local dsym
					dsym, err = decode_sym(dist_tbl)
					if not dsym or dsym >= 30 then
						return nil, err or "Invalid distance symbol in DEFLATE stream"
					end
					local di = dsym + 1
					local dist_extra = INFLATE_DIST_EXTRA[di]
					local dist = INFLATE_DIST_BASE[di]
					if dist_extra > 0 then
						local ex
						ex, err = read_bits(dist_extra)
						if not ex then return nil, err end
						dist = dist + ex
					end
					if dist > win_len then
						return nil, "Distance exceeds output window in DEFLATE stream"
					end
					for _ = 1, length do
						win_len = win_len + 1
						win[win_len] = win[win_len - dist]
					end
					if win_len >= 65536 then
						maybe_flush_window()
					end
				else
					return nil, "Invalid literal/length symbol in DEFLATE stream"
				end
			end
		else
			return nil, "Invalid DEFLATE block type"
		end

		if bfinal == 1 then
			break
		end
	end

	if win_len > 0 then
		flush_range(1, win_len)
	end
	return table.concat(out_chunks), nil
end

local function normalize_zip_rel_path(rel_raw)
	local parts = {}
	for seg in (rel_raw .. "/"):gmatch("(.-)/") do
		if seg == ".." then
			return nil
		elseif seg ~= "" and seg ~= "." then
			parts[#parts + 1] = seg
		end
	end
	if #parts == 0 then
		return nil
	end
	return table.concat(parts, "/")
end

local function extract_anr_zip(zip_path, staging_dir, existing_dir)
	local keep_rel = "dlssg/nr_fg.ini"
	local keep_bytes = nil
	if existing_dir and existing_dir ~= "" then
		local keep_src = existing_dir .. "/" .. keep_rel
		if fs.is_file(keep_src) then
			keep_bytes = read_file_bytes(keep_src)
		end
	end

	local data, read_err = read_file_bytes(zip_path)
	if not data then
		return false, "Failed to read ANR archive: " .. tostring(read_err)
	end
	local data_len = #data
	if data_len < 22 then
		return false, "Failed to extract ANR archive: archive too small"
	end

	local search_start = math.max(1, data_len - 65557 + 1)
	local eocd_pos = nil
	for i = data_len - 21, search_start, -1 do
		if data:sub(i, i + 3) == "PK\x05\x06" then
			local comment_len = read_u16_le(data, i + 20)
			if comment_len and i + 22 + comment_len - 1 == data_len then
				eocd_pos = i
				break
			end
		end
	end
	if not eocd_pos then
		return false, "Failed to extract ANR archive: end-of-central-directory record not found"
	end

	local disk_no = read_u16_le(data, eocd_pos + 4)
	local cd_disk = read_u16_le(data, eocd_pos + 6)
	local cd_entries = read_u16_le(data, eocd_pos + 10)
	local cd_size = read_u32_le(data, eocd_pos + 12)
	local cd_offset = read_u32_le(data, eocd_pos + 16)
	if disk_no ~= 0 or cd_disk ~= 0 or cd_entries == 0xffff or cd_size == 0xffffffff or cd_offset == 0xffffffff then
		return false, "Failed to extract ANR archive: ZIP64 or multi-disk archives are not supported"
	end

	local root_prefix = ANR_FOLDER_NAME .. "/"
	local members = {}
	local cd_pos = cd_offset + 1
	local cd_end = cd_offset + cd_size
	for _ = 1, cd_entries do
		if cd_pos + 45 > data_len or cd_pos > cd_end then
			return false, "Failed to extract ANR archive: truncated central directory"
		end
		if data:sub(cd_pos, cd_pos + 3) ~= "PK\x01\x02" then
			return false, "Failed to extract ANR archive: invalid central directory signature"
		end
		local method = read_u16_le(data, cd_pos + 10)
		local crc = read_u32_le(data, cd_pos + 16)
		local comp_size = read_u32_le(data, cd_pos + 20)
		local uncomp_size = read_u32_le(data, cd_pos + 24)
		local name_len = read_u16_le(data, cd_pos + 28)
		local extra_len = read_u16_le(data, cd_pos + 30)
		local comment_len = read_u16_le(data, cd_pos + 32)
		local ext_attr = read_u32_le(data, cd_pos + 38)
		local lfh_offset = read_u32_le(data, cd_pos + 42)
		local name_start = cd_pos + 46
		local name_end = name_start + name_len - 1
		if name_end > data_len then
			return false, "Failed to extract ANR archive: truncated entry name"
		end
		local raw_name = data:sub(name_start, name_end)
		cd_pos = name_end + 1 + extra_len + comment_len

		local norm_name = raw_name:gsub("\\", "/")
		if norm_name:sub(-1) ~= "/" then
			if norm_name:sub(1, 1) == "/" or norm_name:find(":", 1, true) or norm_name:find("%z") then
				return false, "Failed to extract ANR archive: unsafe archive path: " .. norm_name
			end
			for seg in (norm_name .. "/"):gmatch("(.-)/") do
				if seg == ".." then
					return false, "Failed to extract ANR archive: unsafe archive path: " .. norm_name
				end
			end
			local unix_type = bit.band(bit.rshift(ext_attr, 16), 0xf000)
			if unix_type == 0xa000 then
				return false, "Failed to extract ANR archive: symlinks are not allowed in ANR archive: " .. norm_name
			end

			if norm_name:sub(1, #root_prefix) == root_prefix then
				local rel = normalize_zip_rel_path(norm_name:sub(#root_prefix + 1))
				if not rel then
					return false, "Failed to extract ANR archive: unsafe relative path: " .. norm_name
				end
				members[#members + 1] = {
					rel = rel,
					method = method,
					crc = crc,
					comp_size = comp_size,
					uncomp_size = uncomp_size,
					lfh_offset = lfh_offset,
				}
			end
		end
	end

	if #members == 0 then
		return false, "Failed to extract ANR archive: did not contain " .. root_prefix
	end

	if not fs.exists(staging_dir) then
		local created, create_err = fs.create_directories(staging_dir)
		if (not created and create_err) or not fs.exists(staging_dir) then
			return false, "Failed to create staging directory: " .. tostring(create_err)
		end
	end

	for _, entry in ipairs(members) do
		if not (entry.rel:lower() == keep_rel and keep_bytes ~= nil) then
			local lfh_pos = entry.lfh_offset + 1
			if lfh_pos + 29 > data_len or data:sub(lfh_pos, lfh_pos + 3) ~= "PK\x03\x04" then
				return false, "Failed to extract ANR archive: invalid local file header for " .. entry.rel
			end
			local lfh_name_len = read_u16_le(data, lfh_pos + 26)
			local lfh_extra_len = read_u16_le(data, lfh_pos + 28)
			local payload_start = lfh_pos + 30 + lfh_name_len + lfh_extra_len
			local payload_end = payload_start + entry.comp_size - 1
			if payload_end > data_len then
				return false, "Failed to extract ANR archive: truncated payload for " .. entry.rel
			end
			local comp_data = entry.comp_size == 0 and "" or data:sub(payload_start, payload_end)
			local plain, dec_err
			if entry.method == 0 then
				plain = comp_data
			elseif entry.method == 8 then
				plain, dec_err = inflate_raw(comp_data)
				if not plain then
					return false, "Failed to extract ANR archive: " .. tostring(dec_err) .. " (" .. entry.rel .. ")"
				end
			else
				return false, "Failed to extract ANR archive: unsupported compression method " .. tostring(entry.method) .. " (" .. entry.rel .. ")"
			end
			if #plain ~= entry.uncomp_size then
				return false, "Failed to extract ANR archive: size mismatch for " .. entry.rel
			end
			if crc32_bytes(plain) ~= entry.crc then
				return false, "Failed to extract ANR archive: CRC-32 mismatch for " .. entry.rel
			end

			local target = staging_dir .. "/" .. entry.rel
			local parent = target:match("^(.*)/[^/]+$")
			if parent and parent ~= "" and not fs.exists(parent) then
				local created, create_err = fs.create_directories(parent)
				if (not created and create_err) or not fs.exists(parent) then
					return false, "Failed to create directory for " .. entry.rel .. ": " .. tostring(create_err)
				end
			end
			local f, open_err = io.open(target, "wb")
			if not f then
				return false, "Failed to write extracted file " .. entry.rel .. ": " .. tostring(open_err)
			end
			local wrote, write_err = f:write(plain)
			local closed, close_err = f:close()
			if not wrote or not closed then
				return false, "Failed to finalize extracted file " .. entry.rel .. ": " .. tostring(write_err or close_err)
			end
		end
	end

	if keep_bytes ~= nil then
		local keep_path = staging_dir .. "/" .. keep_rel
		local parent = keep_path:match("^(.*)/[^/]+$")
		if parent and parent ~= "" and not fs.exists(parent) then
			local created, create_err = fs.create_directories(parent)
			if (not created and create_err) or not fs.exists(parent) then
				return false, "Failed to create directory for " .. keep_rel .. ": " .. tostring(create_err)
			end
		end
		local f, open_err = io.open(keep_path, "wb")
		if not f then
			return false, "Failed to preserve " .. keep_rel .. ": " .. tostring(open_err)
		end
		local wrote, write_err = f:write(keep_bytes)
		local closed, close_err = f:close()
		if not wrote or not closed then
			return false, "Failed to finalize preserved " .. keep_rel .. ": " .. tostring(write_err or close_err)
		end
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

	if ini_existed == nil then
		ini_existed = fs.exists(ini_path)
	end

	-- Do not overwrite OptiScaler.ini directly on install: pre-game settings
	-- (OptiFG vs NvngxFG vs DLSSG) are delivered via PROTON_OPTISCALER_CONFIG.
	-- Retain any legacy `before` snapshot so uninstall can still restore v1.4.x installs.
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
			return strip_trailing_slashes(trim_str(resolved))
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

local JSON_NULL = {}
local JSON_ARRAY_MT = { __is_json_array = true }
local JSON_OBJECT_MT = { __is_json_object = true }
local JSON_NUMBER_MT = { __is_json_number = true }

local function utf8_from_codepoint(cp)
	local band = bit.band
	local rshift = bit.rshift
	if cp <= 0x7f then
		return string.char(cp)
	elseif cp <= 0x7ff then
		return string.char(0xc0 + rshift(cp, 6), 0x80 + band(cp, 0x3f))
	elseif cp <= 0xffff then
		return string.char(0xe0 + rshift(cp, 12), 0x80 + band(rshift(cp, 6), 0x3f), 0x80 + band(cp, 0x3f))
	else
		return string.char(
			0xf0 + rshift(cp, 18),
			0x80 + band(rshift(cp, 12), 0x3f),
			0x80 + band(rshift(cp, 6), 0x3f),
			0x80 + band(cp, 0x3f)
		)
	end
end

local function parse_json_preserve(str)
	if type(str) ~= "string" then
		return nil, "JSON input must be a string"
	end
	local pos = 1
	local len = #str
	if str:sub(1, 3) == "\xef\xbb\xbf" then
		pos = 4
	end

	local function skip_ws()
		local _, e = str:find("^[ \t\r\n]+", pos)
		if e then
			pos = e + 1
		end
	end

	local parse_value

	local function parse_string()
		pos = pos + 1
		local parts = {}
		while pos <= len do
			local ch = str:sub(pos, pos)
			if ch == '"' then
				pos = pos + 1
				return table.concat(parts), nil
			elseif ch == "\\" then
				pos = pos + 1
				if pos > len then
					return nil, "Unterminated escape sequence"
				end
				local esc = str:sub(pos, pos)
				pos = pos + 1
				if esc == '"' or esc == "\\" or esc == "/" then
					parts[#parts + 1] = esc
				elseif esc == "b" then
					parts[#parts + 1] = "\b"
				elseif esc == "f" then
					parts[#parts + 1] = "\f"
				elseif esc == "n" then
					parts[#parts + 1] = "\n"
				elseif esc == "r" then
					parts[#parts + 1] = "\r"
				elseif esc == "t" then
					parts[#parts + 1] = "\t"
				elseif esc == "u" then
					local hex = str:sub(pos, pos + 3)
					if not hex:match("^[0-9a-fA-F][0-9a-fA-F][0-9a-fA-F][0-9a-fA-F]$") then
						return nil, "Invalid \\u escape sequence"
					end
					pos = pos + 4
					local cp = tonumber(hex, 16)
					if cp >= 0xd800 and cp <= 0xdbff and str:sub(pos, pos + 1) == "\\u" then
						local hex2 = str:sub(pos + 2, pos + 5)
						if hex2:match("^[0-9a-fA-F][0-9a-fA-F][0-9a-fA-F][0-9a-fA-F]$") then
							local cp2 = tonumber(hex2, 16)
							if cp2 >= 0xdc00 and cp2 <= 0xdfff then
								pos = pos + 6
								cp = 0x10000 + (cp - 0xd800) * 0x400 + (cp2 - 0xdc00)
							end
						end
					end
					parts[#parts + 1] = utf8_from_codepoint(cp)
				else
					return nil, "Invalid escape character: \\" .. esc
				end
			else
				local nxt = str:find('["\\]', pos)
				if not nxt then
					return nil, "Unterminated JSON string"
				end
				parts[#parts + 1] = str:sub(pos, nxt - 1)
				pos = nxt
			end
		end
		return nil, "Unterminated JSON string"
	end

	local function parse_number()
		local s, e = str:find("^-?0", pos)
		if not s then
			s, e = str:find("^-?[1-9][0-9]*", pos)
		end
		if not s then
			return nil, "Invalid JSON number at position " .. tostring(pos)
		end
		local num_end = e
		local fs, fe = str:find("^%.[0-9]+", num_end + 1)
		if fs then
			num_end = fe
		end
		local es, ee = str:find("^[eE][+-]?[0-9]+", num_end + 1)
		if es then
			num_end = ee
		end
		local raw = str:sub(pos, num_end)
		pos = num_end + 1
		return setmetatable({ _raw = raw }, JSON_NUMBER_MT), nil
	end

	local function parse_array()
		pos = pos + 1
		local arr = setmetatable({}, JSON_ARRAY_MT)
		skip_ws()
		if pos <= len and str:sub(pos, pos) == "]" then
			pos = pos + 1
			return arr, nil
		end
		while pos <= len do
			local val, err = parse_value()
			if err then return nil, err end
			arr[#arr + 1] = val
			skip_ws()
			local ch = str:sub(pos, pos)
			if ch == "]" then
				pos = pos + 1
				return arr, nil
			elseif ch == "," then
				pos = pos + 1
				skip_ws()
			else
				return nil, "Expected ',' or ']' in JSON array at position " .. tostring(pos)
			end
		end
		return nil, "Unterminated JSON array"
	end

	local function parse_object()
		pos = pos + 1
		local obj = setmetatable({ _keys = {}, _map = {} }, JSON_OBJECT_MT)
		skip_ws()
		if pos <= len and str:sub(pos, pos) == "}" then
			pos = pos + 1
			return obj, nil
		end
		while pos <= len do
			if str:sub(pos, pos) ~= '"' then
				return nil, "Expected object key string at position " .. tostring(pos)
			end
			local key, kerr = parse_string()
			if kerr then return nil, kerr end
			skip_ws()
			if str:sub(pos, pos) ~= ":" then
				return nil, "Expected ':' after object key at position " .. tostring(pos)
			end
			pos = pos + 1
			skip_ws()
			local val, verr = parse_value()
			if verr then return nil, verr end
			if obj._map[key] == nil then
				obj._keys[#obj._keys + 1] = key
			end
			obj._map[key] = val
			skip_ws()
			local ch = str:sub(pos, pos)
			if ch == "}" then
				pos = pos + 1
				return obj, nil
			elseif ch == "," then
				pos = pos + 1
				skip_ws()
			else
				return nil, "Expected ',' or '}' in JSON object at position " .. tostring(pos)
			end
		end
		return nil, "Unterminated JSON object"
	end

	parse_value = function()
		skip_ws()
		if pos > len then
			return nil, "Unexpected end of JSON input"
		end
		local ch = str:sub(pos, pos)
		if ch == '"' then
			return parse_string()
		elseif ch == "{" then
			return parse_object()
		elseif ch == "[" then
			return parse_array()
		elseif ch == "t" and str:sub(pos, pos + 3) == "true" then
			pos = pos + 4
			return true, nil
		elseif ch == "f" and str:sub(pos, pos + 4) == "false" then
			pos = pos + 5
			return false, nil
		elseif ch == "n" and str:sub(pos, pos + 3) == "null" then
			pos = pos + 4
			return JSON_NULL, nil
		elseif ch == "-" or (ch >= "0" and ch <= "9") then
			return parse_number()
		end
		return nil, "Unexpected token at position " .. tostring(pos)
	end

	local root, err = parse_value()
	if err then
		return nil, err
	end
	skip_ws()
	if pos <= len then
		return nil, "Trailing data in JSON at position " .. tostring(pos)
	end
	return root, nil
end

local function json_obj_set(obj, key, val)
	if obj._map[key] == nil then
		obj._keys[#obj._keys + 1] = key
	end
	obj._map[key] = (val == nil) and JSON_NULL or val
end

local function encode_json_string(s)
	return '"' .. s:gsub('[\\"%z\1-\31]', function(c)
		if c == '"' then return '\\"'
		elseif c == "\\" then return "\\\\"
		elseif c == "\b" then return "\\b"
		elseif c == "\f" then return "\\f"
		elseif c == "\n" then return "\\n"
		elseif c == "\r" then return "\\r"
		elseif c == "\t" then return "\\t"
		end
		return string.format("\\u%04x", string.byte(c))
	end) .. '"'
end

local function encode_json_pretty(val, level)
	if val == JSON_NULL then
		return "null"
	end
	local t = type(val)
	if t == "boolean" then
		return val and "true" or "false"
	elseif t == "string" then
		return encode_json_string(val)
	elseif t == "number" then
		return tostring(val)
	elseif t == "table" then
		local mt = getmetatable(val)
		if mt == JSON_NUMBER_MT then
			return val._raw
		elseif mt == JSON_ARRAY_MT then
			if #val == 0 then
				return "[]"
			end
			local indent = string.rep("    ", level + 1)
			local close_indent = string.rep("    ", level)
			local parts = {}
			for i = 1, #val do
				parts[i] = indent .. encode_json_pretty(val[i], level + 1)
			end
			return "[\n" .. table.concat(parts, ",\n") .. "\n" .. close_indent .. "]"
		elseif mt == JSON_OBJECT_MT then
			if #val._keys == 0 then
				return "{}"
			end
			local indent = string.rep("    ", level + 1)
			local close_indent = string.rep("    ", level)
			local parts = {}
			for i = 1, #val._keys do
				local k = val._keys[i]
				parts[i] = indent .. encode_json_string(k) .. ": " .. encode_json_pretty(val._map[k], level + 1)
			end
			return "{\n" .. table.concat(parts, ",\n") .. "\n" .. close_indent .. "}"
		end
	end
	return "null"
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

	local raw_games, read_err = read_file_bytes(candidate.games_json)
	if not raw_games then
		return { ok = false, error = "Failed to read Faugus games.json: " .. tostring(read_err) }
	end

	local games, parse_err = parse_json_preserve(raw_games)
	if not games or getmetatable(games) ~= JSON_ARRAY_MT then
		return { ok = false, error = "Failed to parse Faugus games.json: " .. tostring(parse_err or "root is not a JSON array") }
	end

	local launch_args = type(req.launchArguments) == "string" and req.launchArguments or ""
	local game_args = type(req.gameArguments) == "string" and req.gameArguments or ""
	local clear_toggles = req.clearFaugusToggles ~= false
	local found = false

	for i = 1, #games do
		local item = games[i]
		if type(item) == "table" and getmetatable(item) == JSON_OBJECT_MT then
			local raw_id = item._map["gameid"]
			local id_str = (getmetatable(raw_id) == JSON_NUMBER_MT) and raw_id._raw or tostring(raw_id ~= JSON_NULL and raw_id or "")
			if id_str == game_id then
				json_obj_set(item, "launch_arguments", launch_args)
				json_obj_set(item, "game_arguments", game_args)
				if clear_toggles then
					json_obj_set(item, "gamemode", false)
					json_obj_set(item, "mangohud", false)
					json_obj_set(item, "wayland", false)
					json_obj_set(item, "wow64", false)
				end
				found = true
				break
			end
		end
	end

	if not found then
		return { ok = false, error = "Faugus game not found in games.json: " .. game_id }
	end

	local encoded = encode_json_pretty(games, 0) .. "\n"
	local wrote, write_err = atomic_write_file(candidate.games_json, encoded)
	if not wrote then
		return { ok = false, error = "Failed to update Faugus games.json: " .. tostring(write_err) }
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

	return { ok = true, removedZip = removed_zip, prunedCache = pruned, remainingCount = count_table_keys(manifest.installed_apps) }
end

local pm_hooks = {}

---@ffi
---@return table
function purge_all_data()
	local errors = {}
	local removed_anr_apps = 0
	local removed_cache = false
	local removed_profiles = false

	local cache_dir, manifest, man_err = load_anr_manifest()
	if not cache_dir then
		table.insert(errors, tostring(man_err or "Failed to load ANR manifest"))
	else
		local removed_dirs = {}
		local failed_dirs = {}
		local app_keys = {}
		for app_str in pairs(manifest.installed_apps) do
			table.insert(app_keys, app_str)
		end
		table.sort(app_keys)

		for _, app_str in ipairs(app_keys) do
			local entry = manifest.installed_apps[app_str]
			local dest = type(entry) == "table" and entry.destDir or nil
			if type(dest) == "string" and dest ~= "" and removed_dirs[dest] then
				manifest.installed_apps[app_str] = nil
				removed_anr_apps = removed_anr_apps + 1
			elseif type(dest) == "string" and dest ~= "" and failed_dirs[dest] then
				-- Keep entry in manifest because removing this shared folder already failed.
			else
				local ok_rem, rem_err = remove_anr_entry(app_str, entry)
				if ok_rem then
					if type(dest) == "string" and dest ~= "" then
						removed_dirs[dest] = true
					end
					manifest.installed_apps[app_str] = nil
					removed_anr_apps = removed_anr_apps + 1
				else
					if type(dest) == "string" and dest ~= "" then
						failed_dirs[dest] = true
					end
					table.insert(errors, tostring(rem_err or ("Failed to remove ANR for AppID " .. app_str)))
				end
			end
		end

		if fs.is_directory(cache_dir) then
			local entries = fs.list(cache_dir)
			if type(entries) == "table" then
				for _, entry in ipairs(entries) do
					if entry.is_file and entry.path:match("/anr%-fg%-.*%-addon%.zip") then
						pcall(fs.remove, entry.path)
					end
				end
			end
		end

		manifest.tag = nil
		manifest.asset = nil
		manifest.url = nil
		manifest.sha256 = nil

		if count_table_keys(manifest.installed_apps) == 0 then
			removed_cache = prune_anr_cache_if_unused(cache_dir, manifest)
		else
			local saved_ok, saved_err = save_anr_manifest(cache_dir, manifest)
			if not saved_ok then
				table.insert(errors, tostring(saved_err or "Failed to update ANR manifest"))
			end
		end
	end

	local config_dir, profiles_path, path_err = resolve_profiles_path()
	if not profiles_path then
		table.insert(errors, tostring(path_err or "Failed to resolve profiles path"))
	elseif fs.exists(profiles_path) then
		local call_ok, rm_res, rm_err = pcall(fs.remove, profiles_path)
		if not call_ok or rm_res == false or fs.exists(profiles_path) then
			table.insert(errors, tostring(rm_err or "Failed to remove profiles.json"))
		else
			removed_profiles = true
		end
	end

	-- Remove only Proton Manager settings, release cache, and temp scratch folder; NEVER delete installed Proton builds.
	local pm_settings_path = config_dir and (config_dir .. "/proton-manager.json") or nil
	if pm_settings_path and fs.exists(pm_settings_path) then
		local call_ok, rm_res, rm_err = pcall(fs.remove, pm_settings_path)
		if not call_ok or rm_res == false or fs.exists(pm_settings_path) then
			table.insert(errors, tostring(rm_err or "Failed to remove proton-manager.json"))
		end
	end
	local pm_cache_path = config_dir and (config_dir .. "/proton-releases-cache.json") or nil
	if pm_cache_path and fs.exists(pm_cache_path) then
		local call_ok, rm_res, rm_err = pcall(fs.remove, pm_cache_path)
		if not call_ok or rm_res == false or fs.exists(pm_cache_path) then
			table.insert(errors, tostring(rm_err or "Failed to remove proton-releases-cache.json"))
		end
	end
	if config_dir then
		remove_dir_if_empty(config_dir)
	end
	if type(pm_hooks.on_purge) == "function" then
		pcall(pm_hooks.on_purge)
	end

	return {
		ok = (#errors == 0),
		removedAnrApps = removed_anr_apps,
		removedCache = removed_cache,
		removedProfilesFile = removed_profiles,
		errors = errors,
	}
end

-- =============================================================================
-- Proton Manager (GE-Proton & Proton Salkim/Wineland)
-- =============================================================================
-- Scoped in an IIFE so LuaJIT's 200-local limit per function is respected.
;(function()

local PM_WORK_DIR = ".proton-manager.tmp"
local PM_MARKER_FILE = ".proton-manager"
local PM_SPACE_FACTOR = 4
local PM_STARTUP_DELAY_MS = 60 * 1000
local PM_CHECK_INTERVAL_MS = 6 * 60 * 60 * 1000
local PM_RETRY_INTERVAL_MS = 30 * 60 * 1000
local PM_RELEASES_TTL_S = 60 * 60
local PM_ERROR_BACKOFF_S = 5 * 60
local PM_RATE_LIMIT_FALLBACK_S = 15 * 60
local PM_USER_AGENT = "proton-launch-manager (Millennium plugin)"
local PM_TICK_MS = 10
local PM_DRAIN_MS = 8
local PM_BUFFER_SIZE = 256 * 1024
local PM_EXIT_MARKER = "__PLM_EXIT__:"
local PM_CLOCK_MONOTONIC = 1
local PM_CLOCK_BOOTTIME = 7
local PM_TFD_NONBLOCK = 2048
local PM_TFD_CLOEXEC = 524288
local PM_CURLOPT_WRITEDATA = 10001
local PM_CURLOPT_URL = 10002
local PM_CURLOPT_ERRORBUFFER = 10010
local PM_CURLOPT_USERAGENT = 10018
local PM_CURLOPT_HTTPHEADER = 10023
local PM_CURLOPT_HEADERDATA = 10029
local PM_CURLOPT_LOW_SPEED_LIMIT = 19
local PM_CURLOPT_LOW_SPEED_TIME = 20
local PM_CURLOPT_FAILONERROR = 45
local PM_CURLOPT_FOLLOWLOCATION = 52
local PM_CURLOPT_MAXREDIRS = 68
local PM_CURLOPT_CONNECTTIMEOUT = 78
local PM_CURLOPT_BUFFERSIZE = 98
local PM_CURLOPT_NOSIGNAL = 99
local PM_CURLOPT_PROTOCOLS = 181
local PM_CURLOPT_REDIR_PROTOCOLS = 182
local PM_CURLOPT_PROTOCOLS_STR = 10318
local PM_CURLOPT_REDIR_PROTOCOLS_STR = 10319
local PM_CURLOPT_CAINFO = 10065
local PM_CURLOPT_CAPATH = 10097
local PM_CURLPROTO_HTTPS = 2
local PM_CURLE_SSL_CACERT_BADFILE = 77
local PM_CURLINFO_RESPONSE_CODE = 0x200002
local PM_CURLINFO_SIZE_DOWNLOAD_T = 0x600008
local PM_CURLINFO_CONTENT_LENGTH_DOWNLOAD_T = 0x60000F
local PM_CURLMSG_DONE = 1
local PM_SIGHUP = 1
local PM_EINTR = 4
local PM_EAGAIN = 11

local PM_DETECTED_ARCH = (jit and jit.arch == "arm64") and "aarch64" or "x86_64"
local PM_GE_ARCHES = { auto = true, x86_64 = true, aarch64 = true }
local PM_GE_CONCRETE_ARCHES = { x86_64 = true, aarch64 = true }
local PM_SALKIM_VARIANTS = { x86_64_v3 = true, x86_64 = true, x86_64_wow64 = true }

local PM_FAMILIES = {
	ge = {
		id = "ge",
		label = "GE-Proton",
		api_url = "https://api.github.com/repos/GloriousEggroll/proton-ge-custom/releases",
		api_env = "PLM_TEST_GE_API",
		download_prefix = "https://github.com/GloriousEggroll/proton-ge-custom/releases/download/",
		latest_name = "GE-Proton-latest",
		previous_name = "GE-Proton-previous",
		full_max_pages = 1,
		full_per_page = 100,
	},
	salkim = {
		id = "salkim",
		label = "Proton Salkim",
		api_url = "https://api.github.com/repos/nanomatters/proton-salkim/releases",
		api_env = "PLM_TEST_SALKIM_API",
		download_prefix = "https://github.com/nanomatters/proton-salkim/releases/download/",
		latest_name = "Proton-Wineland-latest",
		previous_name = "Proton-Wineland-previous",
		full_max_pages = 1,
		full_per_page = 100,
	},
}

local pm_ffi_ready = false
if ffi_ok then
	local cdef_ok = pcall(ffi.cdef, [[
typedef struct plm_FILE plm_FILE;
plm_FILE *popen(const char *command, const char *type);
int pclose(plm_FILE *stream);
int fileno(plm_FILE *stream);
plm_FILE *fopen(const char *path, const char *mode);
int fclose(plm_FILE *stream);
long read(int fd, void *buf, unsigned long count);
int close(int fd);

typedef void (*plm_sighandler)(int);
plm_sighandler signal(int signum, plm_sighandler handler);

typedef struct { long tv_sec; long tv_nsec; } plm_timespec;
typedef struct { plm_timespec it_interval; plm_timespec it_value; } plm_itimerspec;
int clock_gettime(int clk_id, plm_timespec *tp);
int timerfd_create(int clockid, int flags);
int timerfd_settime(int fd, int flags, const plm_itimerspec *new_value, plm_itimerspec *old_value);

typedef struct plm_curl plm_curl;
typedef struct plm_curlm plm_curlm;
typedef struct plm_curl_slist plm_curl_slist;
typedef struct { int msg; plm_curl *easy_handle; union { void *whatever; int result; } data; } plm_curlmsg;
plm_curl *curl_easy_init(void);
int curl_easy_setopt(plm_curl *curl, int option, ...);
int curl_easy_getinfo(plm_curl *curl, int info, ...);
void curl_easy_cleanup(plm_curl *curl);
const char *curl_easy_strerror(int code);
plm_curl_slist *curl_slist_append(plm_curl_slist *list, const char *data);
void curl_slist_free_all(plm_curl_slist *list);
plm_curlm *curl_multi_init(void);
int curl_multi_add_handle(plm_curlm *multi, plm_curl *easy);
int curl_multi_remove_handle(plm_curlm *multi, plm_curl *easy);
int curl_multi_perform(plm_curlm *multi, int *running_handles);
int curl_multi_wait(plm_curlm *multi, void *extra_fds, unsigned int extra_nfds, int timeout_ms, int *numfds);
plm_curlmsg *curl_multi_info_read(plm_curlm *multi, int *msgs_in_queue);
int curl_multi_cleanup(plm_curlm *multi);
const char *curl_multi_strerror(int code);
]])
	pm_ffi_ready = cdef_ok
end

local pm_curl_lib = nil
local pm_curl_err = nil
local function pm_load_curl()
	if not pm_ffi_ready then
		return nil, "FFI is unavailable"
	end
	if pm_curl_lib or pm_curl_err then
		return pm_curl_lib, pm_curl_err
	end
	for _, name in ipairs({ "libcurl.so.4", "libcurl-gnutls.so.4", "curl" }) do
		local ok, lib = pcall(ffi.load, name)
		if ok then
			pm_curl_lib = lib
			return pm_curl_lib, nil
		end
	end
	pm_curl_err = "libcurl could not be loaded"
	return nil, pm_curl_err
end

local pm_tasks = {}
local pm_started = false
local pm_unloaded = false
local pm_session_mutated = false
local pm_job = nil
local pm_queue = {}
local pm_last_result = nil
local pm_settings = nil
local pm_registered_cache = { stamp = nil, dir = nil, names = nil, checked = false }

local pm_rate_limited_until = 0
local pm_releases = {
	ge = { list = {}, complete = false, fetched_at = 0, last_attempt_at = 0, etag = nil, fetching = 0, error = nil, revision = 0 },
	salkim = { list = {}, complete = false, fetched_at = 0, last_attempt_at = 0, etag = nil, fetching = 0, error = nil, revision = 0 },
}

local function pm_has_coroutines()
	return pm_ffi_ready
		and type(millennium.start_coroutine) == "function"
		and type(millennium.yield_readable) == "function"
end

local function pm_in_coroutine()
	if not pm_has_coroutines() then
		return false
	end
	local co, is_main = coroutine.running()
	return co ~= nil and not is_main
end

local pm_mono_ts = nil
local function pm_time_ms()
	if pm_ffi_ready then
		if not pm_mono_ts then
			pm_mono_ts = ffi.new("plm_timespec")
		end
		if ffi.C.clock_gettime(PM_CLOCK_MONOTONIC, pm_mono_ts) == 0 then
			return tonumber(pm_mono_ts.tv_sec) * 1000 + math.floor(tonumber(pm_mono_ts.tv_nsec) / 1000000)
		end
	end
	if type(utils.time_ms) == "function" then
		return utils.time_ms()
	end
	return os.time() * 1000
end

local function pm_spawn(name, fn, ...)
	local args = { n = select("#", ...), ... }
	if not pm_has_coroutines() then
		local ok, err = xpcall(function()
			fn(unpack(args, 1, args.n))
		end, debug.traceback)
		if not ok then
			log_error(name .. " failed: " .. tostring(err))
			return false, tostring(err)
		end
		return true, nil
	end

	local co
	co = coroutine.create(function()
		local ok, err = xpcall(function()
			fn(unpack(args, 1, args.n))
		end, debug.traceback)
		if not ok then
			log_error(name .. " failed: " .. tostring(err))
		end
		pm_tasks[co] = nil
	end)
	pm_tasks[co] = name
	local started_ok, start_err = pcall(millennium.start_coroutine, co)
	if not started_ok then
		pm_tasks[co] = nil
		log_error("Failed to start coroutine " .. name .. ": " .. tostring(start_err))
		return false, tostring(start_err)
	end
	return true, nil
end

local pm_timer_expirations = nil
local function pm_timer_set_ms(spec, ms)
	spec.tv_sec = math.floor(ms / 1000)
	spec.tv_nsec = math.floor(ms % 1000) * 1000000
end

local function pm_timer_create(first_ms, interval_ms)
	local fd = ffi.C.timerfd_create(PM_CLOCK_BOOTTIME, PM_TFD_NONBLOCK + PM_TFD_CLOEXEC)
	if fd < 0 then
		error("timerfd_create failed")
	end
	local spec = ffi.new("plm_itimerspec")
	pm_timer_set_ms(spec.it_value, math.max(1, first_ms))
	pm_timer_set_ms(spec.it_interval, interval_ms)
	if ffi.C.timerfd_settime(fd, 0, spec, nil) ~= 0 then
		ffi.C.close(fd)
		error("timerfd_settime failed")
	end
	return fd
end

local function pm_wait_timer(fd)
	if not pm_timer_expirations then
		pm_timer_expirations = ffi.new("uint64_t[1]")
	end
	millennium.yield_readable(fd)
	ffi.C.read(fd, pm_timer_expirations, 8)
end

local function pm_sleep(ms)
	if not pm_in_coroutine() then
		return
	end
	local fd = pm_timer_create(ms, 0)
	local ok, err = pcall(pm_wait_timer, fd)
	ffi.C.close(fd)
	if not ok then
		error(err, 0)
	end
end

local function pm_run(command)
	if not pm_in_coroutine() then
		local out, code = utils.exec(command .. " 2>&1")
		return tonumber(code) or -1, tostring(out or "")
	end

	local pipe = ffi.C.popen("{ " .. command .. "; } </dev/null 2>&1; echo " .. PM_EXIT_MARKER .. "$?", "r")
	if pipe == nil then
		return -1, "could not start command"
	end
	local fd = ffi.C.fileno(pipe)
	local buffer = ffi.new("char[4096]")
	local output = ""
	local code = nil
	local ok, loop_err = pcall(function()
		while not code do
			millennium.yield_readable(fd)
			local count = tonumber(ffi.C.read(fd, buffer, 4096))
			if count == nil or count == 0 then
				break
			elseif count < 0 then
				local errno = ffi.errno()
				if errno ~= PM_EINTR and errno ~= PM_EAGAIN then
					break
				end
			else
				output = output .. ffi.string(buffer, count)
				code = output:match(PM_EXIT_MARKER .. "(%d+)\n$")
			end
		end
	end)
	ffi.C.pclose(pipe)
	if not ok then
		error(loop_err, 0)
	end
	return tonumber(code) or -1, (output:gsub(PM_EXIT_MARKER .. "%d*\n?$", ""))
end

local function pm_remove_tree(path)
	if not path or path == "" or not fs.exists(path) then
		return true, nil
	end
	if pm_in_coroutine() then
		local code, out = pm_run("rm -rf " .. shell_quote(path))
		if code ~= 0 or fs.exists(path) then
			return false, tostring(out ~= "" and out or "Failed to remove directory tree")
		end
		return true, nil
	end
	return remove_tree(path)
end

local pm_ca_bundle_cache = nil
local pm_ca_bundle_env_key = nil

local function pm_is_valid_pem_file(path)
	if type(path) ~= "string" or path == "" then
		return false
	end
	local f = io.open(path, "rb")
	if not f then
		return false
	end
	local chunk = f:read(4096)
	f:close()
	return chunk ~= nil and chunk:find("-----BEGIN ", 1, true) ~= nil
end

local function pm_find_ca_bundle()
	local env_test = os.getenv("PLM_TEST_CA_BUNDLE") or ""
	local env_curl = os.getenv("CURL_CA_BUNDLE") or ""
	local env_ssl = os.getenv("SSL_CERT_FILE") or ""
	local env_key = env_test .. "\0" .. env_curl .. "\0" .. env_ssl

	if pm_ca_bundle_env_key == env_key and pm_ca_bundle_cache and pm_is_valid_pem_file(pm_ca_bundle_cache) then
		return pm_ca_bundle_cache
	end

	local candidates = {
		env_test,
		env_curl,
		env_ssl,
		"/etc/ssl/certs/ca-certificates.crt",
		"/etc/pki/ca-trust/extracted/pem/tls-ca-bundle.pem",
		"/run/host/etc/pki/ca-trust/extracted/pem/tls-ca-bundle.pem",
		"/run/host/etc/ssl/certs/ca-certificates.crt",
		"/etc/pki/tls/certs/ca-bundle.crt",
		"/run/host/etc/pki/tls/certs/ca-bundle.crt",
		"/etc/ssl/ca-bundle.pem",
		"/run/host/etc/ssl/ca-bundle.pem",
		"/etc/ssl/cert.pem",
		"/run/host/etc/ssl/cert.pem",
	}

	pm_ca_bundle_env_key = env_key
	pm_ca_bundle_cache = nil
	for _, candidate in ipairs(candidates) do
		if pm_is_valid_pem_file(candidate) then
			pm_ca_bundle_cache = candidate
			return candidate
		end
	end
	return nil
end

local function pm_download(url, dest_path, on_progress, is_cancelled)
	if is_cancelled and is_cancelled() then
		return nil, "cancelled", nil
	end

	local curl = pm_in_coroutine() and pm_load_curl() or nil
	if curl then
		local file = ffi.C.fopen(dest_path, "wb")
		if file == nil then
			return nil, "cannot write " .. dest_path, nil
		end

		local easy = curl.curl_easy_init()
		local multi = curl.curl_multi_init()
		if easy == nil or multi == nil then
			if easy ~= nil then curl.curl_easy_cleanup(easy) end
			if multi ~= nil then curl.curl_multi_cleanup(multi) end
			ffi.C.fclose(file)
			return nil, "failed to initialize libcurl", nil
		end

		local err_buf = ffi.new("char[256]")
		local function as_long(v)
			return ffi.cast("long", v)
		end

		curl.curl_easy_setopt(easy, PM_CURLOPT_URL, url)
		curl.curl_easy_setopt(easy, PM_CURLOPT_WRITEDATA, ffi.cast("void *", file))
		curl.curl_easy_setopt(easy, PM_CURLOPT_ERRORBUFFER, err_buf)
		curl.curl_easy_setopt(easy, PM_CURLOPT_USERAGENT, PM_USER_AGENT)
		curl.curl_easy_setopt(easy, PM_CURLOPT_FOLLOWLOCATION, as_long(1))
		curl.curl_easy_setopt(easy, PM_CURLOPT_MAXREDIRS, as_long(10))
		curl.curl_easy_setopt(easy, PM_CURLOPT_FAILONERROR, as_long(1))
		curl.curl_easy_setopt(easy, PM_CURLOPT_NOSIGNAL, as_long(1))
		curl.curl_easy_setopt(easy, PM_CURLOPT_BUFFERSIZE, as_long(PM_BUFFER_SIZE))
		curl.curl_easy_setopt(easy, PM_CURLOPT_CONNECTTIMEOUT, as_long(30))
		curl.curl_easy_setopt(easy, PM_CURLOPT_LOW_SPEED_LIMIT, as_long(1024))
		curl.curl_easy_setopt(easy, PM_CURLOPT_LOW_SPEED_TIME, as_long(60))
		if url:sub(1, 8) == "https://" then
			-- SteamRT3 (Debian) runs host libcurl (e.g. Fedora) whose compiled-in CA path does not exist inside the container.
			local ca_bundle = pm_find_ca_bundle()
			if ca_bundle then
				curl.curl_easy_setopt(easy, PM_CURLOPT_CAINFO, ca_bundle)
				curl.curl_easy_setopt(easy, PM_CURLOPT_CAPATH, ffi.cast("void *", nil))
			end
		end
		if os.getenv("PLM_TEST_ALLOW_LOCAL_URLS") ~= "1" then
			if curl.curl_easy_setopt(easy, PM_CURLOPT_PROTOCOLS_STR, "https") ~= 0 then
				curl.curl_easy_setopt(easy, PM_CURLOPT_PROTOCOLS, as_long(PM_CURLPROTO_HTTPS))
			end
			if curl.curl_easy_setopt(easy, PM_CURLOPT_REDIR_PROTOCOLS_STR, "https") ~= 0 then
				curl.curl_easy_setopt(easy, PM_CURLOPT_REDIR_PROTOCOLS, as_long(PM_CURLPROTO_HTTPS))
			end
		end
		curl.curl_multi_add_handle(multi, easy)

		local running = ffi.new("int[1]")
		local ready = ffi.new("int[1]")
		local queued = ffi.new("int[1]")
		local received = ffi.new("int64_t[1]")
		local expected = ffi.new("int64_t[1]")
		local ticker_ok, ticker = pcall(pm_timer_create, PM_TICK_MS, PM_TICK_MS)
		if not ticker_ok then
			curl.curl_multi_remove_handle(multi, easy)
			curl.curl_easy_cleanup(easy)
			curl.curl_multi_cleanup(multi)
			ffi.C.fclose(file)
			return nil, "failed to create download timer: " .. tostring(ticker), nil
		end

		local function perform()
			local deadline = pm_time_ms() + PM_DRAIN_MS
			while true do
				local status = curl.curl_multi_perform(multi, running)
				local remaining = math.min(PM_DRAIN_MS, deadline - pm_time_ms())
				if status == 0 and running[0] ~= 0 and remaining > 0 then
					status = curl.curl_multi_wait(multi, nil, 0, remaining, ready)
				end
				if status ~= 0 then
					return ffi.string(curl.curl_multi_strerror(status)), nil
				end
				if running[0] == 0 or remaining <= 0 then
					return nil, nil
				end
			end
		end

		local function transfer()
			while true do
				local perf_err, perf_code = perform()
				if perf_err then
					return perf_err, perf_code
				end
				if on_progress then
					curl.curl_easy_getinfo(easy, PM_CURLINFO_SIZE_DOWNLOAD_T, received)
					curl.curl_easy_getinfo(easy, PM_CURLINFO_CONTENT_LENGTH_DOWNLOAD_T, expected)
					on_progress(tonumber(received[0]) or 0, tonumber(expected[0]) or -1)
				end
				if running[0] == 0 then
					local msg = curl.curl_multi_info_read(multi, queued)
					local code = -1
					if msg ~= nil and msg.msg == PM_CURLMSG_DONE then
						code = msg.data.result
					end
					if code == 0 then
						return nil, 0
					end
					if err_buf[0] ~= 0 then
						return ffi.string(err_buf), code
					end
					return ffi.string(curl.curl_easy_strerror(code)), code
				end
				if is_cancelled and is_cancelled() then
					return "cancelled", nil
				end
				pm_wait_timer(ticker)
			end
		end

		local ok, result, curl_code = pcall(transfer)
		ffi.C.close(ticker)
		curl.curl_multi_remove_handle(multi, easy)
		curl.curl_easy_cleanup(easy)
		curl.curl_multi_cleanup(multi)
		local close_rc = ffi.C.fclose(file)
		if not ok then
			error(result, 0)
		end
		if result then
			local is_ca_err = curl_code == PM_CURLE_SSL_CACERT_BADFILE
				or tostring(result):find("trust anchors", 1, true) ~= nil
			if result ~= "cancelled" and is_ca_err and type(http.download) == "function" then
				logger:warn("libcurl CA bundle error (" .. tostring(result) .. "), falling back to Millennium http.download")
				pcall(fs.remove, dest_path)
			else
				return nil, result, curl_code
			end
		else
			if close_rc ~= 0 then
				return nil, "Failed to flush downloaded file (disk full?)", nil
			end
			return true, nil, 0
		end
	end

	local dl, dl_err = http.download(url, dest_path, {
		timeout = 300,
		follow_redirects = true,
		verify_ssl = true,
		user_agent = PM_USER_AGENT,
	})
	if is_cancelled and is_cancelled() then
		pcall(fs.remove, dest_path)
		return nil, "cancelled", nil
	end
	if not dl or not dl.success or (dl.status and dl.status >= 400) then
		return nil, tostring(dl_err or ("HTTP " .. tostring(dl and dl.status or "unknown"))), nil
	end
	if on_progress and dl.bytes_written then
		on_progress(tonumber(dl.bytes_written) or 0, tonumber(dl.bytes_written) or -1)
	end
	return true, nil, 0
end

local function pm_fetch(url, is_cancelled)
	if is_cancelled and is_cancelled() then
		return nil, "cancelled"
	end
	if pm_in_coroutine() and pm_load_curl() then
		local tmp = os.tmpname()
		local call_ok, ok, err, curl_code = pcall(pm_download, url, tmp, nil, is_cancelled)
		local body = nil
		if call_ok and ok then
			body = read_file_bytes(tmp)
		end
		pcall(fs.remove, tmp)
		if not call_ok then
			return nil, tostring(ok)
		end
		if not ok then
			local is_ca_err = curl_code == PM_CURLE_SSL_CACERT_BADFILE
				or tostring(err or ""):find("trust anchors", 1, true) ~= nil
				or tostring(err or ""):find("CACERT", 1, true) ~= nil
			if err ~= "cancelled" and is_ca_err and type(http.get) == "function" then
				logger:warn("libcurl CA bundle error during fetch (" .. tostring(err) .. "), falling back to Millennium http.get")
			else
				return nil, err
			end
		elseif body == nil then
			return nil, "could not read response"
		else
			return body, nil
		end
	end

	local resp, err = http.get(url, {
		timeout = 20,
		follow_redirects = true,
		verify_ssl = true,
		user_agent = PM_USER_AGENT,
		headers = {
			Accept = "application/vnd.github+json",
		},
	})
	if not resp then
		return nil, tostring(err or "network error")
	end
	if resp.status ~= 200 or type(resp.body) ~= "string" then
		return nil, "HTTP " .. tostring(resp.status)
	end
	return resp.body, nil
end

local function pm_parse_http_headers(raw)
	if type(raw) ~= "string" or raw == "" then
		return {}
	end
	local current = {}
	for line in (raw .. "\n"):gmatch("(.-)\n") do
		local clean = line:gsub("\r$", "")
		if clean:match("^HTTP/%d") then
			current = {}
		else
			local k, v = clean:match("^([^:]+):%s*(.-)%s*$")
			if k and v then
				current[k:lower()] = v
			end
		end
	end
	return current
end

local function pm_fetch_api(url, etag)
	local clean_etag = (type(etag) == "string" and etag ~= "" and not etag:find("[\r\n]")) and etag or nil
	local req_headers = { Accept = "application/vnd.github+json" }
	if clean_etag then
		req_headers["If-None-Match"] = clean_etag
	end

	local curl = pm_in_coroutine() and pm_load_curl() or nil
	if curl then
		local body_tmp = os.tmpname()
		local hdr_tmp = os.tmpname()
		local body_file = ffi.C.fopen(body_tmp, "wb")
		local hdr_file = ffi.C.fopen(hdr_tmp, "wb")
		local easy = body_file ~= nil and hdr_file ~= nil and curl.curl_easy_init() or nil
		local multi = easy ~= nil and curl.curl_multi_init() or nil
		if body_file == nil or hdr_file == nil or easy == nil or multi == nil then
			if easy ~= nil then curl.curl_easy_cleanup(easy) end
			if multi ~= nil then curl.curl_multi_cleanup(multi) end
			if body_file ~= nil then ffi.C.fclose(body_file) end
			if hdr_file ~= nil then ffi.C.fclose(hdr_file) end
			pcall(fs.remove, body_tmp)
			pcall(fs.remove, hdr_tmp)
			return nil, "failed to initialize libcurl"
		end

		local slist = nil
		slist = curl.curl_slist_append(slist, "Accept: application/vnd.github+json")
		if clean_etag then
			slist = curl.curl_slist_append(slist, "If-None-Match: " .. clean_etag)
		end

		local err_buf = ffi.new("char[256]")
		local function as_long(v)
			return ffi.cast("long", v)
		end
		curl.curl_easy_setopt(easy, PM_CURLOPT_URL, url)
		curl.curl_easy_setopt(easy, PM_CURLOPT_WRITEDATA, ffi.cast("void *", body_file))
		curl.curl_easy_setopt(easy, PM_CURLOPT_HEADERDATA, ffi.cast("void *", hdr_file))
		curl.curl_easy_setopt(easy, PM_CURLOPT_HTTPHEADER, slist)
		curl.curl_easy_setopt(easy, PM_CURLOPT_ERRORBUFFER, err_buf)
		curl.curl_easy_setopt(easy, PM_CURLOPT_USERAGENT, PM_USER_AGENT)
		curl.curl_easy_setopt(easy, PM_CURLOPT_FOLLOWLOCATION, as_long(1))
		curl.curl_easy_setopt(easy, PM_CURLOPT_MAXREDIRS, as_long(10))
		curl.curl_easy_setopt(easy, PM_CURLOPT_FAILONERROR, as_long(0))
		curl.curl_easy_setopt(easy, PM_CURLOPT_NOSIGNAL, as_long(1))
		curl.curl_easy_setopt(easy, PM_CURLOPT_CONNECTTIMEOUT, as_long(20))
		curl.curl_easy_setopt(easy, PM_CURLOPT_LOW_SPEED_LIMIT, as_long(1024))
		curl.curl_easy_setopt(easy, PM_CURLOPT_LOW_SPEED_TIME, as_long(30))
		if url:sub(1, 8) == "https://" then
			local ca_bundle = pm_find_ca_bundle()
			if ca_bundle then
				curl.curl_easy_setopt(easy, PM_CURLOPT_CAINFO, ca_bundle)
				curl.curl_easy_setopt(easy, PM_CURLOPT_CAPATH, ffi.cast("void *", nil))
			end
		end
		if os.getenv("PLM_TEST_ALLOW_LOCAL_URLS") ~= "1" then
			if curl.curl_easy_setopt(easy, PM_CURLOPT_PROTOCOLS_STR, "https") ~= 0 then
				curl.curl_easy_setopt(easy, PM_CURLOPT_PROTOCOLS, as_long(PM_CURLPROTO_HTTPS))
			end
			if curl.curl_easy_setopt(easy, PM_CURLOPT_REDIR_PROTOCOLS_STR, "https") ~= 0 then
				curl.curl_easy_setopt(easy, PM_CURLOPT_REDIR_PROTOCOLS, as_long(PM_CURLPROTO_HTTPS))
			end
		end
		curl.curl_multi_add_handle(multi, easy)

		local running = ffi.new("int[1]")
		local ready = ffi.new("int[1]")
		local queued = ffi.new("int[1]")
		local status_buf = ffi.new("long[1]")
		local ticker_ok, ticker = pcall(pm_timer_create, PM_TICK_MS, PM_TICK_MS)
		if not ticker_ok then
			curl.curl_multi_remove_handle(multi, easy)
			curl.curl_easy_cleanup(easy)
			curl.curl_multi_cleanup(multi)
			if slist ~= nil then curl.curl_slist_free_all(slist) end
			ffi.C.fclose(body_file)
			ffi.C.fclose(hdr_file)
			pcall(fs.remove, body_tmp)
			pcall(fs.remove, hdr_tmp)
			return nil, "failed to create request timer: " .. tostring(ticker)
		end

		local function perform()
			local deadline = pm_time_ms() + PM_DRAIN_MS
			while true do
				local status = curl.curl_multi_perform(multi, running)
				local remaining = math.min(PM_DRAIN_MS, deadline - pm_time_ms())
				if status == 0 and running[0] ~= 0 and remaining > 0 then
					status = curl.curl_multi_wait(multi, nil, 0, remaining, ready)
				end
				if status ~= 0 then
					return ffi.string(curl.curl_multi_strerror(status)), nil
				end
				if running[0] == 0 or remaining <= 0 then
					return nil, nil
				end
			end
		end

		local function transfer()
			while true do
				local perf_err, perf_code = perform()
				if perf_err then
					return perf_err, perf_code, 0
				end
				if running[0] == 0 then
					local msg = curl.curl_multi_info_read(multi, queued)
					local code = -1
					if msg ~= nil and msg.msg == PM_CURLMSG_DONE then
						code = msg.data.result
					end
					if code == 0 then
						curl.curl_easy_getinfo(easy, PM_CURLINFO_RESPONSE_CODE, status_buf)
						return nil, 0, tonumber(status_buf[0]) or 0
					end
					if err_buf[0] ~= 0 then
						return ffi.string(err_buf), code, 0
					end
					return ffi.string(curl.curl_easy_strerror(code)), code, 0
				end
				pm_wait_timer(ticker)
			end
		end

		local ok, result, curl_code, http_status = pcall(transfer)
		ffi.C.close(ticker)
		curl.curl_multi_remove_handle(multi, easy)
		curl.curl_easy_cleanup(easy)
		curl.curl_multi_cleanup(multi)
		if slist ~= nil then curl.curl_slist_free_all(slist) end
		ffi.C.fclose(body_file)
		ffi.C.fclose(hdr_file)
		local body = (ok and result == nil) and (read_file_bytes(body_tmp) or "") or ""
		local hdr_raw = (ok and result == nil) and (read_file_bytes(hdr_tmp) or "") or ""
		pcall(fs.remove, body_tmp)
		pcall(fs.remove, hdr_tmp)
		if not ok then
			error(result, 0)
		end
		if result then
			local is_ca_err = curl_code == PM_CURLE_SSL_CACERT_BADFILE
				or tostring(result):find("trust anchors", 1, true) ~= nil
				or tostring(result):find("CACERT", 1, true) ~= nil
			if is_ca_err and type(http.get) == "function" then
				logger:warn("libcurl CA bundle error during API fetch (" .. tostring(result) .. "), falling back to Millennium http.get")
			else
				return nil, result
			end
		else
			if http_status == 0 and url:sub(1, 7) == "file://" then
				http_status = 200
			end
			return {
				status = http_status,
				body = body,
				headers = pm_parse_http_headers(hdr_raw),
			}, nil
		end
	end

	local resp, err = http.get(url, {
		timeout = 20,
		follow_redirects = true,
		verify_ssl = true,
		user_agent = PM_USER_AGENT,
		headers = req_headers,
	})
	if not resp then
		return nil, tostring(err or "network error")
	end
	local norm_headers = {}
	if type(resp.headers) == "table" then
		for k, v in pairs(resp.headers) do
			norm_headers[tostring(k):lower()] = tostring(v)
		end
	end
	return {
		status = tonumber(resp.status) or 0,
		body = type(resp.body) == "string" and resp.body or "",
		headers = norm_headers,
	}, nil
end

local function pm_default_settings()
	return {
		autoUpdateGeLatest = true,
		autoUpdateSalkimLatest = true,
		geArch = "auto",
		salkimVariant = "x86_64_v3",
	}
end

local function pm_settings_path()
	local dir, err = get_config_dir()
	if not dir then
		return nil, err
	end
	return dir .. "/proton-manager.json", nil
end

local function pm_load_settings()
	local defaults = pm_default_settings()
	local path = pm_settings_path()
	if not path or not fs.exists(path) then
		return defaults
	end
	local raw = read_file_bytes(path)
	if not raw or raw == "" then
		return defaults
	end
	local ok, decoded = pcall(json.decode, raw)
	if not ok or type(decoded) ~= "table" then
		return defaults
	end
	if type(decoded.autoUpdateGeLatest) == "boolean" then
		defaults.autoUpdateGeLatest = decoded.autoUpdateGeLatest
	end
	if type(decoded.autoUpdateSalkimLatest) == "boolean" then
		defaults.autoUpdateSalkimLatest = decoded.autoUpdateSalkimLatest
	end
	if type(decoded.geArch) == "string" and PM_GE_ARCHES[decoded.geArch] then
		defaults.geArch = decoded.geArch
	end
	if type(decoded.salkimVariant) == "string" and PM_SALKIM_VARIANTS[decoded.salkimVariant] then
		defaults.salkimVariant = decoded.salkimVariant
	end
	return defaults
end

local function pm_get_settings()
	if not pm_settings then
		pm_settings = pm_load_settings()
	end
	return pm_settings
end

local function pm_save_settings(settings)
	local path, err = pm_settings_path()
	if not path then
		return false, err or "Config path unavailable"
	end
	return atomic_write_file(path, json.encode(settings))
end

local function pm_effective_variant(family)
	local cfg = pm_get_settings()
	if family == "ge" then
		if cfg.geArch == "auto" or not PM_GE_CONCRETE_ARCHES[cfg.geArch] then
			return PM_DETECTED_ARCH
		end
		return cfg.geArch
	end
	if PM_SALKIM_VARIANTS[cfg.salkimVariant] then
		return cfg.salkimVariant
	end
	return "x86_64_v3"
end

local function pm_auto_update_enabled(family)
	local cfg = pm_get_settings()
	if family == "ge" then
		return cfg.autoUpdateGeLatest == true
	end
	return cfg.autoUpdateSalkimLatest == true
end

local function pm_steam_dir()
	local from_mil = nil
	if type(millennium.steam_path) == "function" then
		local ok, val = pcall(millennium.steam_path)
		if ok and type(val) == "string" and val ~= "" then
			from_mil = strip_trailing_slashes(val)
		end
	end
	if from_mil and from_mil ~= "" then
		return canonical_path(from_mil)
	end
	local home = get_home_dir() or ""
	local candidates = {
		home .. "/.local/share/Steam",
		home .. "/.steam/steam",
		home .. "/.var/app/com.valvesoftware.Steam/.local/share/Steam",
	}
	for _, base in ipairs(candidates) do
		if base ~= "" and fs.is_directory(base) then
			return canonical_path(base)
		end
	end
	return home .. "/.local/share/Steam"
end

local function pm_compat_dir()
	return pm_steam_dir() .. "/compatibilitytools.d"
end

local function pm_classify_dir_name(name)
	if type(name) ~= "string" or name == "" or name:sub(1, 1) == "." then
		return nil
	end
	if name:find("/", 1, true) or name:find("..", 1, true) then
		return nil
	end
	if name == PM_FAMILIES.ge.latest_name
		or name == PM_FAMILIES.ge.previous_name
		or name:find("GE%-Proton")
		or name:find("Proton%-GE")
		or name:find("%-GE%-")
	then
		return "ge"
	end
	local low = name:lower()
	if name == PM_FAMILIES.salkim.latest_name
		or name == PM_FAMILIES.salkim.previous_name
		or low:find("wineland", 1, true)
		or low:find("salkim", 1, true)
	then
		return "salkim"
	end
	return nil
end

local function pm_role_for_name(family, name)
	local cfg = PM_FAMILIES[family]
	if not cfg then
		return "versioned"
	end
	if name == cfg.latest_name then
		return "latest"
	elseif name == cfg.previous_name then
		return "previous"
	end
	return "versioned"
end

local function pm_vdf_tool_name(vdf)
	return vdf and vdf:match('"compat_tools"%s*{%s*"([^"]+)"')
end

local function pm_guess_variant(family, name)
	if family == "salkim" then
		if name:find("x86_64[_%-]v3") then
			return "x86_64_v3"
		elseif name:find("x86_64[_%-]wow64") then
			return "x86_64_wow64"
		end
		return "x86_64"
	end
	return name:find("aarch64", 1, true) and "aarch64" or "x86_64"
end

local function pm_guess_tag(family, name)
	local role = pm_role_for_name(family, name)
	if role ~= "versioned" then
		return nil
	end
	if family == "ge" then
		return (name:gsub("^Proton%-", ""):gsub("%-x86_64$", ""):gsub("%-aarch64$", ""))
	end
	local t = name:gsub("^[Pp]roton%-", "")
	t = t:gsub("%-x86_64[_%-]v3$", "")
	t = t:gsub("%-x86_64[_%-]wow64$", "")
	t = t:gsub("%-x86_64$", "")
	t = t:gsub("%-aarch64$", "")
	return t
end

local function pm_read_marker(dir_path)
	local raw = read_file_bytes(dir_path .. "/" .. PM_MARKER_FILE)
	if not raw or raw == "" then
		return nil
	end
	local ok, decoded = pcall(json.decode, raw)
	if ok and type(decoded) == "table" then
		return decoded
	end
	return nil
end

local function pm_write_marker(dir_path, family, tag, variant, role)
	return atomic_write_file(dir_path .. "/" .. PM_MARKER_FILE, json.encode({
		family = family,
		tag = tostring(tag or ""),
		variant = tostring(variant or ""),
		role = role,
	}))
end

local function pm_entry_name(entry)
	return entry.name or tostring(entry.path or ""):match("([^/]+)$") or ""
end

local function pm_list_tools()
	local tools = {}
	local dir = pm_compat_dir()
	local entries = fs.list(dir)
	if type(entries) ~= "table" then
		return tools
	end
	for _, entry in ipairs(entries) do
		local ename = pm_entry_name(entry)
		local epath = entry.path or (dir .. "/" .. ename)
		local is_dir = entry.is_directory
		if is_dir == nil then
			is_dir = fs.is_directory(epath)
		end
		if is_dir then
			local family = pm_classify_dir_name(ename)
			if family then
				local vdf = read_file_bytes(epath .. "/compatibilitytool.vdf")
				if vdf then
					local marker = pm_read_marker(epath)
					local role = pm_role_for_name(family, ename)
					local tag = nil
					if marker and type(marker.tag) == "string" and marker.tag ~= "" then
						tag = marker.tag
					else
						tag = pm_guess_tag(family, ename)
					end
					local variant = nil
					if marker and type(marker.variant) == "string" and marker.variant ~= "" then
						variant = marker.variant
					else
						variant = pm_guess_variant(family, ename)
					end
					table.insert(tools, {
						name = ename,
						toolName = pm_vdf_tool_name(vdf) or ename,
						family = family,
						tag = tag,
						variant = variant,
						role = role,
					})
				end
			end
		end
	end
	return tools
end

local function pm_find_tool(name)
	for _, tool in ipairs(pm_list_tools()) do
		if tool.name == name then
			return tool
		end
	end
	return nil
end

local function pm_last_find(text, needle)
	local found, pos = nil, 1
	while true do
		local at = text:find(needle, pos, true)
		if not at then
			return found
		end
		found, pos = at, at + 1
	end
end

local function pm_current_compat_session(logs_dir)
	local marker = "Client version:"
	local current = read_file_bytes(logs_dir .. "/compat_log.txt") or ""
	local start = pm_last_find(current, marker)
	if start then
		return current:sub(start)
	end
	local previous = read_file_bytes(logs_dir .. "/compat_log.previous.txt") or ""
	start = pm_last_find(previous, marker)
	return start and (previous:sub(start) .. current) or nil
end

local function pm_registered_managed_tools()
	local logs_dir = pm_steam_dir() .. "/logs"
	local log_path = logs_dir .. "/compat_log.txt"
	local compat_canon = canonical_path(pm_compat_dir())
	local size = (type(fs.file_size) == "function" and fs.file_size(log_path)) or ""
	local mtime = (type(fs.last_write_time) == "function" and fs.last_write_time(log_path)) or ""
	local stamp = tostring(size) .. ":" .. tostring(mtime)

	if pm_registered_cache.dir == compat_canon
		and pm_registered_cache.stamp == stamp
		and stamp ~= ":"
		and pm_registered_cache.checked
	then
		return pm_registered_cache.names
	end

	local session = pm_current_compat_session(logs_dir)
	if not session then
		pm_registered_cache.dir = compat_canon
		pm_registered_cache.stamp = stamp
		pm_registered_cache.names = nil
		pm_registered_cache.checked = (stamp ~= ":")
		return nil
	end

	local names = {}
	local pending_folder = nil
	local pending_dirname = nil
	local lines_since = 0
	for line in (session .. "\n"):gmatch("(.-)\n") do
		local clean = line:gsub("\r$", "")
		local folder, dirname = clean:match("Processing local tool list at ([^/\r\n]*.*)/([^/\r\n]+)/compatibilitytool%.vdf%.%.%.")
		if folder and dirname then
			pending_folder = folder
			pending_dirname = dirname
			lines_since = 0
		elseif pending_folder then
			lines_since = lines_since + 1
			local tool_name = clean:match("Registering tool ([^\r\n]*), AppID 0")
			if tool_name then
				if canonical_path(pending_folder) == compat_canon and pm_classify_dir_name(pending_dirname) ~= nil then
					names[tool_name] = true
				end
				pending_folder = nil
				pending_dirname = nil
				lines_since = 0
			elseif lines_since > 3 then
				pending_folder = nil
				pending_dirname = nil
				lines_since = 0
			end
		end
	end

	pm_registered_cache.dir = compat_canon
	pm_registered_cache.stamp = stamp
	pm_registered_cache.names = names
	pm_registered_cache.checked = true
	return names
end

local function pm_restart_required(tools)
	local names = pm_registered_managed_tools()
	if not names then
		return pm_session_mutated
	end
	local present = {}
	for _, tool in ipairs(tools) do
		present[tool.toolName] = true
		if not names[tool.toolName] then
			return true
		end
	end
	for name in pairs(names) do
		if not present[name] then
			return true
		end
	end
	return false
end

local function pm_in_use(name)
	local proc_dir = os.getenv("PLM_TEST_PROC_DIR") or "/proc"
	local ok, entries = pcall(fs.list, proc_dir)
	if not ok or type(entries) ~= "table" then
		return true
	end
	local needle = "/compatibilitytools.d/" .. name .. "/"
	for _, entry in ipairs(entries) do
		local ename = pm_entry_name(entry)
		if ename:match("^%d+$") then
			local cmdline = read_file_bytes(proc_dir .. "/" .. ename .. "/cmdline")
			if cmdline and cmdline:find(needle, 1, true) then
				return true
			end
		end
	end
	return false
end

local function pm_brief(output)
	local s = trim_str(output)
	if #s > 300 then
		return s:sub(1, 300) .. "..."
	end
	return s
end

local function pm_clear_work(path)
	pm_remove_tree(path)
	remove_dir_if_empty(pm_compat_dir() .. "/" .. PM_WORK_DIR)
end

local function pm_clean_work_dir()
	local work_root = pm_compat_dir() .. "/" .. PM_WORK_DIR
	if fs.exists(work_root) then
		pm_remove_tree(work_root)
	end
end

local function pm_allow_download_url(family, url)
	if type(url) ~= "string" or url == "" then
		return false
	end
	if url:find("..", 1, true) or url:find("[%s%c]") then
		return false
	end
	local cfg = PM_FAMILIES[family]
	if cfg and url:sub(1, #cfg.download_prefix) == cfg.download_prefix then
		return true
	end
	if os.getenv("PLM_TEST_ALLOW_LOCAL_URLS") == "1" then
		if url:sub(1, 7) == "file://"
			or url:sub(1, 17) == "http://127.0.0.1:"
			or url:sub(1, 17) == "http://localhost:"
		then
			return true
		end
	end
	return false
end

local function pm_parse_ge_variant(name)
	return name:find("aarch64", 1, true) and "aarch64" or "x86_64"
end

local function pm_parse_salkim_variant(name)
	if name:find("x86_64[_%-]v3%.tar%.[gx]z$") then
		return "x86_64_v3"
	end
	if name:find("x86_64[_%-]wow64%.tar%.[gx]z$") then
		return "x86_64_wow64"
	end
	if name:find("x86_64%.tar%.[gx]z$") then
		return "x86_64"
	end
	local low = name:lower()
	if not low:find("aarch64", 1, true)
		and not low:find("arm64", 1, true)
		and not low:find("v3", 1, true)
		and not low:find("wow64", 1, true)
	then
		return "x86_64"
	end
	return nil
end

local function pm_parse_release_builds(family, assets)
	local builds = {}
	local names = {}
	for _, asset in ipairs(assets) do
		local name = asset.name
		if type(name) == "string" and name:find("%.tar%.[gx]z$") then
			local variant = (family == "ge") and pm_parse_ge_variant(name) or pm_parse_salkim_variant(name)
			if variant then
				local prefer = (not builds[variant]) or name:find(variant, 1, true) ~= nil
				if family == "salkim" and variant == "x86_64" and builds[variant] then
					prefer = name:find("x86_64%.tar%.[gx]z$") ~= nil
				end
				if prefer then
					builds[variant] = {
						url = tostring(asset.browser_download_url or ""),
						size = tonumber(asset.size) or 0,
					}
					names[variant] = name
				end
			end
		end
	end
	for variant, build in pairs(builds) do
		local checksum_name = names[variant]:gsub("%.tar%.[gx]z$", "") .. ".sha512sum"
		for _, asset in ipairs(assets) do
			if asset.name == checksum_name then
				build.checksum_url = tostring(asset.browser_download_url or "")
			end
		end
	end
	return builds
end

local function pm_parse_release(family, raw)
	if type(raw) ~= "table" or raw.draft == true or type(raw.tag_name) ~= "string" then
		return nil
	end
	return {
		tag = raw.tag_name,
		published_at = type(raw.published_at) == "string" and raw.published_at or "",
		prerelease = raw.prerelease == true,
		builds = pm_parse_release_builds(family, type(raw.assets) == "table" and raw.assets or {}),
	}
end

local function pm_rate_limit_message()
	local now = os.time()
	if now < pm_rate_limited_until then
		local mins = math.max(1, math.ceil((pm_rate_limited_until - now) / 60))
		return "GitHub API rate limit reached (resets in ~" .. tostring(mins) .. " min)"
	end
	return "GitHub API rate limit reached, try again later"
end

local function pm_family_api_url(family)
	local cfg = PM_FAMILIES[family]
	local api_override = os.getenv(cfg.api_env)
	local base_url = (api_override and api_override ~= "") and api_override or cfg.api_url
	local sep = base_url:find("?", 1, true) and "&" or "?"
	return string.format("%s%sper_page=%d&page=1", base_url, sep, cfg.full_per_page)
end

local function pm_releases_cache_path()
	local dir, err = get_config_dir()
	if not dir then
		return nil, err
	end
	return dir .. "/proton-releases-cache.json", nil
end

local function pm_load_releases_cache()
	local path = pm_releases_cache_path()
	if not path or not fs.exists(path) then
		return
	end
	local raw = read_file_bytes(path)
	if not raw or raw == "" then
		return
	end
	local ok, decoded = pcall(json.decode, raw)
	if not ok or type(decoded) ~= "table" then
		return
	end
	local now = os.time()
	local reset_at = tonumber(decoded.rateLimitResetAt)
	if reset_at and reset_at > now then
		pm_rate_limited_until = math.floor(reset_at)
	end
	if type(decoded.families) ~= "table" then
		return
	end
	for _, family in ipairs({ "salkim", "ge" }) do
		local entry = decoded.families[family]
		local st = pm_releases[family]
		if type(entry) == "table" and entry.apiUrl == pm_family_api_url(family) and type(entry.releases) == "table" and #entry.releases > 0 then
			st.list = entry.releases
			st.fetched_at = tonumber(entry.fetchedAt) or 0
			st.etag = (type(entry.etag) == "string" and entry.etag ~= "") and entry.etag or nil
			st.complete = true
			st.revision = st.revision + 1
		end
	end
end

local function pm_save_releases_cache()
	local path, err = pm_releases_cache_path()
	if not path then
		logger:warn("Could not resolve releases cache path: " .. tostring(err))
		return
	end
	local dir = get_config_dir()
	if dir and not fs.exists(dir) then
		local created = fs.create_directories(dir)
		if not created and not fs.exists(dir) then
			logger:warn("Could not create config dir for releases cache")
			return
		end
	end
	local payload = {
		version = 1,
		rateLimitResetAt = pm_rate_limited_until,
		families = {},
	}
	for _, family in ipairs({ "salkim", "ge" }) do
		local st = pm_releases[family]
		if #st.list > 0 then
			payload.families[family] = {
				apiUrl = pm_family_api_url(family),
				fetchedAt = st.fetched_at,
				etag = st.etag,
				releases = st.list,
			}
		end
	end
	local ok, encoded = pcall(json.encode, payload)
	if not ok or type(encoded) ~= "string" then
		logger:warn("Failed to encode releases cache")
		return
	end
	local wrote, write_err = atomic_write_file(path, encoded)
	if not wrote then
		logger:warn("Failed to write releases cache: " .. tostring(write_err))
	end
end

local function pm_describe_http_err(err)
	local s = tostring(err or "unknown error")
	if s:find("403", 1, true) or s:find("429", 1, true) then
		return pm_rate_limit_message()
	end
	return "Could not reach GitHub: " .. s
end

local function pm_record_rate_limit(headers)
	local now = os.time()
	local reset_at = tonumber(headers and headers["x-ratelimit-reset"])
	if reset_at and reset_at > now then
		reset_at = math.min(math.floor(reset_at) + 5, now + 5400)
	else
		local retry_after = tonumber(headers and headers["retry-after"])
		if retry_after and retry_after > 0 then
			reset_at = math.min(now + math.ceil(retry_after), now + 5400)
		else
			reset_at = now + PM_RATE_LIMIT_FALLBACK_S
		end
	end
	if reset_at > pm_rate_limited_until then
		pm_rate_limited_until = reset_at
	end
end

local function pm_newest_release(family, list, variant)
	local items = list or pm_releases[family].list
	local target_variant = variant or pm_effective_variant(family)
	if family == "ge" then
		for _, rel in ipairs(items) do
			if not rel.prerelease and rel.builds[target_variant] and rel.tag:match("^GE%-Proton%d+%-%d+$") then
				return rel
			end
		end
		return nil
	end

	local function is_rc(tag)
		local low = tostring(tag or ""):lower()
		return low:find("%drc", 1) ~= nil or low:find("%-rc", 1) ~= nil
	end

	local fallback = nil
	for _, rel in ipairs(items) do
		if not rel.prerelease and rel.builds[target_variant] and not is_rc(rel.tag) then
			if rel.tag:match("^wineland%-") then
				return rel
			end
			if not fallback then
				fallback = rel
			end
		end
	end
	return fallback
end

local function pm_load_releases(family, _complete, counted)
	local state = pm_releases[family]
	if not state then
		return nil, "Unknown family"
	end
	if not counted then
		state.fetching = state.fetching + 1
	end
	if os.time() < pm_rate_limited_until then
		state.fetching = math.max(0, state.fetching - 1)
		state.error = pm_rate_limit_message()
		return nil, state.error
	end
	state.last_attempt_at = os.time()
	local url = pm_family_api_url(family)
	local send_etag = (#state.list > 0) and state.etag or nil
	local call_ok, res, err = pcall(pm_fetch_api, url, send_etag)
	state.fetching = math.max(0, state.fetching - 1)
	if not call_ok then
		res, err = nil, tostring(res)
	end
	if not res then
		state.error = pm_describe_http_err(err)
		logger:warn("Fetching " .. family .. " releases failed: " .. state.error)
		return nil, state.error
	end

	local now = os.time()
	if res.status == 304 and #state.list > 0 then
		state.fetched_at = now
		state.complete = true
		state.error = nil
		if res.headers["etag"] and res.headers["etag"] ~= "" then
			state.etag = res.headers["etag"]
		end
		pm_save_releases_cache()
		return pm_newest_release(family), nil
	end

	if res.status == 403 or res.status == 429 then
		pm_record_rate_limit(res.headers)
		pm_save_releases_cache()
		state.error = pm_rate_limit_message()
		logger:warn("Fetching " .. family .. " releases hit rate limit: " .. state.error)
		return nil, state.error
	end

	if res.status ~= 200 then
		state.error = pm_describe_http_err("HTTP " .. tostring(res.status))
		logger:warn("Fetching " .. family .. " releases failed: " .. state.error)
		return nil, state.error
	end

	local ok, raw_list = pcall(json.decode, res.body)
	if not ok or type(raw_list) ~= "table" then
		state.error = "Unexpected response from GitHub"
		logger:warn("Fetching " .. family .. " releases failed: " .. state.error)
		return nil, state.error
	end
	local parsed = {}
	for _, raw in ipairs(raw_list) do
		local rel = pm_parse_release(family, raw)
		if rel then
			table.insert(parsed, rel)
		end
	end
	state.list = parsed
	state.complete = true
	state.fetched_at = now
	if res.headers["etag"] and res.headers["etag"] ~= "" then
		state.etag = res.headers["etag"]
	end
	state.error = nil
	state.revision = state.revision + 1
	if tonumber(res.headers["x-ratelimit-remaining"]) == 0 then
		local reset_at = tonumber(res.headers["x-ratelimit-reset"])
		if reset_at and reset_at > now then
			pm_record_rate_limit(res.headers)
		end
	end
	pm_save_releases_cache()
	return pm_newest_release(family), nil
end

local function pm_find_release(family, tag)
	local state = pm_releases[family]
	if not state then
		return nil
	end
	for _, rel in ipairs(state.list) do
		if rel.tag == tag then
			return rel
		end
	end
	return nil
end

local function pm_rename_tool(dir_path, new_name)
	local vdf_path = dir_path .. "/compatibilitytool.vdf"
	local vdf = read_file_bytes(vdf_path)
	if not vdf or not pm_vdf_tool_name(vdf) then
		return false, "compatibilitytool.vdf has an unexpected format"
	end
	local safe_name = new_name:gsub("%%", "%%%%")
	local updated_vdf, key_count = vdf:gsub('("compat_tools"%s*{%s*)"[^"]+"', '%1"' .. safe_name .. '"', 1)
	if key_count == 0 then
		return false, "compatibilitytool.vdf has an unexpected format"
	end
	updated_vdf = updated_vdf:gsub('("display_name"%s*)"[^"]*"', '%1"' .. safe_name .. '"', 1)
	local wrote_vdf, vdf_err = atomic_write_file(vdf_path, updated_vdf)
	if not wrote_vdf then
		return false, tostring(vdf_err or "Failed to write compatibilitytool.vdf")
	end

	local ver_path = dir_path .. "/version"
	local version = read_file_bytes(ver_path)
	if not version then
		return false, "the build has no version file"
	end
	local ts = version:match("^(%d+)%s")
	local next_ver = (ts and (ts .. " ") or "") .. new_name .. "\n"
	local wrote_ver, ver_err = atomic_write_file(ver_path, next_ver)
	if not wrote_ver then
		return false, tostring(ver_err or "Failed to write version file")
	end
	return true, nil
end

local function pm_restore_file(path, content)
	if content == nil then
		pcall(fs.remove, path)
	else
		atomic_write_file(path, content)
	end
end

local function pm_is_valid_sha512(value)
	return type(value) == "string" and #value == 128 and value:match("^[0-9a-fA-F]+$") ~= nil
end

local function pm_install_build(family, build, job, as_latest)
	local fam = PM_FAMILIES[family]
	if not fam then
		return nil, "Unknown Proton family: " .. tostring(family)
	end
	if not pm_allow_download_url(family, build.url) then
		return nil, "Refusing unexpected download URL: " .. tostring(build.url)
	end
	if build.checksum_url and not pm_allow_download_url(family, build.checksum_url) then
		return nil, "Refusing unexpected checksum URL: " .. tostring(build.checksum_url)
	end

	local dir = pm_compat_dir()
	if not fs.exists(dir) then
		local created, create_err = fs.create_directories(dir)
		if (not created and create_err) or not fs.exists(dir) then
			return nil, "Cannot create " .. dir .. ": " .. tostring(create_err)
		end
	end

	local work = dir .. "/" .. PM_WORK_DIR .. "/job-" .. next_tmp_suffix()
	local function fail(msg)
		local has_backup = fs.is_directory(work .. "/staged_prev")
			or fs.is_directory(work .. "/old_prev")
			or fs.is_directory(work .. "/previous")
		if has_backup then
			local w_entries = fs.list(work) or {}
			for _, ent in ipairs(w_entries) do
				local ename = pm_entry_name(ent)
				local epath = ent.path or (work .. "/" .. ename)
				if ename:match("^archive") or ename == "unpacked" then
					pm_remove_tree(epath)
				end
			end
			logger:warn("Rollback left backup directories preserved in " .. work)
		else
			pm_clear_work(work)
		end
		return nil, msg
	end

	remove_tree(work)
	local created, create_err = fs.create_directories(work)
	if (not created and create_err) or not fs.exists(work) then
		return nil, "Cannot create " .. work .. ": " .. tostring(create_err)
	end

	local function is_symlink_path(p)
		return type(fs.is_symlink) == "function" and fs.is_symlink(p)
	end

	if as_latest then
		if is_symlink_path(dir .. "/" .. fam.latest_name) then
			return fail("Refusing to modify symlink: " .. fam.latest_name)
		end
		if is_symlink_path(dir .. "/" .. fam.previous_name) then
			return fail("Refusing to modify symlink: " .. fam.previous_name)
		end
		if pm_in_use(fam.latest_name) then
			return fail(fam.latest_name .. " is in use by a running game, close it and try again")
		end
		if fs.is_directory(dir .. "/" .. fam.latest_name) and fs.is_directory(dir .. "/" .. fam.previous_name) then
			if pm_in_use(fam.previous_name) then
				return fail(fam.previous_name .. " is in use by a running game, close it and try again")
			end
		end
	end

	if type(fs.space_info) == "function" and build.size and build.size > 0 then
		local space = fs.space_info(dir)
		local needed = build.size * PM_SPACE_FACTOR
		if space and space.available and space.available < needed then
			return fail(string.format("Not enough free disk space: %.1f GB needed, %.1f GB available", needed / 1e9, space.available / 1e9))
		end
	end

	job.stage = "download"
	job.total = build.size or 0
	local ext = build.url:match("%.tar%.[gx]z$") or ".tar.gz"
	local archive = work .. "/archive" .. ext
	local downloaded, dl_err = pm_download(build.url, archive, function(received, expected)
		job.downloaded = received
		if (not build.size or build.size <= 0) and expected and expected > 0 then
			job.total = expected
		end
	end, function()
		return job.cancel
	end)
	if not downloaded then
		return fail(dl_err == "cancelled" and "Cancelled" or ("Download failed: " .. tostring(dl_err)))
	end
	if build.size and build.size > 0 and type(fs.file_size) == "function" then
		local actual_size = fs.file_size(archive)
		if actual_size ~= nil and actual_size ~= build.size then
			return fail("Download incomplete, please try again")
		end
	end

	if build.checksum_url then
		job.stage = "verify"
		local checksum, cs_err = pm_fetch(build.checksum_url, function()
			return job.cancel
		end)
		if not checksum then
			return fail(cs_err == "cancelled" and "Cancelled" or ("Could not download checksum: " .. tostring(cs_err)))
		end
		local expected = checksum:match("^%s*([0-9a-fA-F]+)")
		if not pm_is_valid_sha512(expected) then
			return fail("Invalid SHA-512 checksum file")
		end
		local code, output = pm_run("sha512sum " .. shell_quote(archive))
		if code ~= 0 then
			return fail("SHA-512 verification failed: " .. pm_brief(output))
		end
		local actual = output:match("^([0-9a-fA-F]+)")
		if not pm_is_valid_sha512(actual) or actual:lower() ~= expected:lower() then
			return fail("SHA-512 checksum mismatch, the download is corrupt")
		end
	end

	if job.cancel then
		return fail("Cancelled")
	end

	job.stage = "extract"
	local unpacked = work .. "/unpacked"
	local ucreated, uerr = fs.create_directories(unpacked)
	if (not ucreated and uerr) or not fs.exists(unpacked) then
		return fail("Failed to create extract directory: " .. tostring(uerr))
	end
	local tar_code, tar_out = pm_run("tar -xf " .. shell_quote(archive) .. " -C " .. shell_quote(unpacked))
	if tar_code ~= 0 then
		return fail("Extraction failed: " .. pm_brief(tar_out))
	end

	local entries = fs.list(unpacked) or {}
	if #entries ~= 1 then
		return fail("The archive does not contain a single compatibility tool directory")
	end
	local root_entry = entries[1]
	local root_name = pm_entry_name(root_entry)
	local root_path = root_entry.path or (unpacked .. "/" .. root_name)
	local root_is_dir = root_entry.is_directory
	if root_is_dir == nil then
		root_is_dir = fs.is_directory(root_path)
	end
	if not root_is_dir or not fs.is_file(root_path .. "/compatibilitytool.vdf") then
		return fail("The archive does not contain a compatibility tool")
	end
	if pm_classify_dir_name(root_name) ~= family then
		return fail("Unexpected build name for " .. family .. ": " .. tostring(root_name))
	end

	if job.cancel then
		return fail("Cancelled")
	end

	if not as_latest then
		if pm_role_for_name(family, root_name) ~= "versioned" then
			return fail("Refusing to overwrite managed slot with versioned archive: " .. tostring(root_name))
		end
		local marked, mark_err = pm_write_marker(root_path, family, build.tag, build.variant, "versioned")
		if not marked then
			return fail("Could not write build metadata: " .. tostring(mark_err))
		end

		job.stage = "install"
		local target = dir .. "/" .. root_name
		if is_symlink_path(target) then
			return fail("Refusing to modify symlink: " .. root_name)
		end
		local backup = work .. "/previous"
		local replacing = fs.exists(target)
		if replacing then
			if pm_in_use(root_name) then
				return fail(root_name .. " is in use by a running game, close it and try again")
			end
			local moved, move_err = rename_file(target, backup)
			if not moved then
				return fail("Could not replace " .. root_name .. ": " .. tostring(move_err))
			end
		end
		local placed, place_err = rename_file(root_path, target)
		if not placed then
			if fs.exists(backup) then
				rename_file(backup, target)
			end
			return fail("Could not install " .. root_name .. ": " .. tostring(place_err))
		end
		pm_clear_work(work)
		if not replacing then
			pm_session_mutated = true
		end
		return { name = root_name, replaced = replacing, rotatedPrevious = false }, nil
	end

	local latest_name = fam.latest_name
	local previous_name = fam.previous_name
	local renamed, rename_err = pm_rename_tool(root_path, latest_name)
	if not renamed then
		return fail("Could not prepare " .. latest_name .. ": " .. tostring(rename_err))
	end
	local marked, mark_err = pm_write_marker(root_path, family, build.tag, build.variant, "latest")
	if not marked then
		return fail("Could not write build metadata: " .. tostring(mark_err))
	end

	job.stage = "install"
	local target_latest = dir .. "/" .. latest_name
	local target_prev = dir .. "/" .. previous_name

	if is_symlink_path(target_latest) then
		return fail("Refusing to modify symlink: " .. latest_name)
	end
	if is_symlink_path(target_prev) then
		return fail("Refusing to modify symlink: " .. previous_name)
	end
	if pm_in_use(latest_name) then
		return fail(latest_name .. " is in use by a running game, close it and try again")
	end

	if not fs.exists(target_latest) then
		local placed, place_err = rename_file(root_path, target_latest)
		if not placed then
			return fail("Could not install " .. latest_name .. ": " .. tostring(place_err))
		end
		pm_clear_work(work)
		pm_session_mutated = true
		return { name = latest_name, replaced = false, rotatedPrevious = false }, nil
	end

	local had_prev = fs.exists(target_prev)
	if had_prev and pm_in_use(previous_name) then
		return fail(previous_name .. " is in use by a running game, close it and try again")
	end

	local orig_vdf = read_file_bytes(target_latest .. "/compatibilitytool.vdf")
	local orig_ver = read_file_bytes(target_latest .. "/version")
	local orig_marker = read_file_bytes(target_latest .. "/" .. PM_MARKER_FILE)
	local prev_meta = pm_read_marker(target_latest)
	local prev_tag = (prev_meta and type(prev_meta.tag) == "string") and prev_meta.tag or ""
	local prev_variant = (prev_meta and type(prev_meta.variant) == "string" and prev_meta.variant ~= "")
		and prev_meta.variant
		or pm_guess_variant(family, latest_name)

	local staged_prev = work .. "/staged_prev"
	local old_prev = work .. "/old_prev"
	local moved_latest_out, out_err = rename_file(target_latest, staged_prev)
	if not moved_latest_out then
		return fail("Could not rotate " .. latest_name .. ": " .. tostring(out_err))
	end

	local function rollback_rotation()
		if fs.exists(target_prev) and not fs.exists(staged_prev) then
			rename_file(target_prev, staged_prev)
		end
		if had_prev and fs.exists(old_prev) and not fs.exists(target_prev) then
			rename_file(old_prev, target_prev)
		end
		if fs.exists(staged_prev) and not fs.exists(target_latest) then
			pm_restore_file(staged_prev .. "/compatibilitytool.vdf", orig_vdf)
			pm_restore_file(staged_prev .. "/version", orig_ver)
			pm_restore_file(staged_prev .. "/" .. PM_MARKER_FILE, orig_marker)
			rename_file(staged_prev, target_latest)
		end
	end

	local prev_ok, prev_rename_err = pm_rename_tool(staged_prev, previous_name)
	if not prev_ok then
		rollback_rotation()
		return fail("Could not prepare " .. previous_name .. ": " .. tostring(prev_rename_err))
	end
	local prev_mark_ok, prev_mark_err = pm_write_marker(staged_prev, family, prev_tag, prev_variant, "previous")
	if not prev_mark_ok then
		rollback_rotation()
		return fail("Could not write metadata for " .. previous_name .. ": " .. tostring(prev_mark_err))
	end

	if had_prev then
		local moved_old, old_err = rename_file(target_prev, old_prev)
		if not moved_old then
			rollback_rotation()
			return fail("Could not replace " .. previous_name .. ": " .. tostring(old_err))
		end
	end

	local moved_prev, moved_prev_err = rename_file(staged_prev, target_prev)
	if not moved_prev then
		rollback_rotation()
		return fail("Could not rotate previous build into " .. previous_name .. ": " .. tostring(moved_prev_err))
	end

	local placed, place_err = rename_file(root_path, target_latest)
	if not placed then
		rollback_rotation()
		return fail("Could not install " .. latest_name .. ": " .. tostring(place_err))
	end

	-- Discard old_prev (3rd version) and temporary archive cleanly.
	pm_clear_work(work)
	if not had_prev then
		pm_session_mutated = true
	end
	return {
		name = latest_name,
		replaced = true,
		rotatedPrevious = true,
		createdPrevious = not had_prev,
		previousTag = prev_tag,
	}, nil
end

local function pm_remove_tool(name)
	if not pm_classify_dir_name(name) then
		return false, "Not a managed Proton build: " .. tostring(name)
	end
	local dir = pm_compat_dir()
	local target = dir .. "/" .. name
	if not fs.is_directory(target) then
		return false, name .. " is not installed"
	end
	if pm_in_use(name) then
		return false, name .. " is in use by a running game, close it and try again"
	end
	local work_root = dir .. "/" .. PM_WORK_DIR
	if not fs.exists(work_root) then
		local created, create_err = fs.create_directories(work_root)
		if (not created and create_err) or not fs.exists(work_root) then
			return false, "Cannot prepare removal directory: " .. tostring(create_err)
		end
	end
	local trash = work_root .. "/removed-" .. name .. "-" .. next_tmp_suffix()
	pm_remove_tree(trash)
	local moved, move_err = rename_file(target, trash)
	if not moved then
		return false, "Could not remove " .. name .. ": " .. tostring(move_err)
	end
	pm_clear_work(trash)
	pm_session_mutated = true
	return true, nil
end

local function pm_pending(kind, target)
	if pm_job and not pm_job.internal and pm_job.target == target and (kind == nil or pm_job.kind == kind) then
		return true
	end
	for _, op in ipairs(pm_queue) do
		if not op.internal and op.target == target and (kind == nil or op.kind == kind) then
			return true
		end
	end
	return false
end

local function pm_run_next()
	if pm_unloaded or pm_job or #pm_queue == 0 then
		return
	end
	local current = table.remove(pm_queue, 1)
	pm_job = current
	local spawned = pm_spawn(current.kind .. " " .. current.target, function()
		local called, ok, message = pcall(current.work, current)
		if not called then
			ok, message = false, "Internal error: " .. tostring(ok)
		end
		if not ok then
			log_error(current.target .. ": " .. tostring(message))
		elseif message then
			logger:info(message)
		end
		pm_job = nil
		if current.after and not pm_unloaded then
			pcall(current.after)
		end
		if message and not current.internal then
			pm_last_result = {
				id = (pm_last_result and pm_last_result.id or 0) + 1,
				family = current.family,
				kind = current.kind,
				target = current.target,
				ok = ok == true,
				message = tostring(message),
			}
		end
		pm_run_next()
	end)
	if not spawned then
		pm_job = nil
		if not current.internal then
			pm_last_result = {
				id = (pm_last_result and pm_last_result.id or 0) + 1,
				family = current.family,
				kind = current.kind,
				target = current.target,
				ok = false,
				message = "Failed to schedule operation for " .. current.target,
			}
		end
		pm_run_next()
	end
end

local function pm_enqueue(kind, family, target, tag, work, internal)
	if not internal and pm_pending(nil, target) then
		return target .. " already has a pending operation"
	end
	table.insert(pm_queue, {
		kind = kind,
		family = family,
		target = target,
		tag = tag,
		work = work,
		internal = internal == true,
		stage = "pending",
		downloaded = 0,
		total = 0,
		cancel = false,
	})
	pm_run_next()
	return nil
end

local function pm_build_of(family, release)
	local variant = pm_effective_variant(family)
	local b = release and release.builds and release.builds[variant]
	if not b then
		return nil
	end
	return {
		tag = release.tag,
		variant = variant,
		url = b.url,
		size = b.size,
		checksum_url = b.checksum_url,
	}
end

local function pm_latest_info(family, all_tools)
	local fam = PM_FAMILIES[family]
	local latest_tool = nil
	local prev_tool = nil
	for _, tool in ipairs(all_tools) do
		if tool.family == family then
			if tool.name == fam.latest_name then
				latest_tool = tool
			elseif tool.name == fam.previous_name then
				prev_tool = tool
			end
		end
	end
	local target_variant = pm_effective_variant(family)
	local newest = pm_newest_release(family, nil, target_variant)
	local outdated = latest_tool ~= nil
		and newest ~= nil
		and (latest_tool.tag ~= newest.tag or latest_tool.variant ~= target_variant)
	return latest_tool, prev_tool, newest, outdated
end

local function pm_install_latest_impl(family)
	local fam = PM_FAMILIES[family]
	if not fam then
		return "Unknown Proton family: " .. tostring(family)
	end
	local newest = pm_newest_release(family)
	if not newest then
		return "Newest release is not known yet, refresh the list first"
	end
	return pm_enqueue("install", family, fam.latest_name, newest.tag, function(current)
		local target_variant = pm_effective_variant(family)
		local rel = pm_newest_release(family, nil, target_variant)
		local build = rel and pm_build_of(family, rel)
		if not build then
			return false, "No " .. target_variant .. " build available for " .. fam.label
		end
		current.tag = rel.tag
		local res, err = pm_install_build(family, build, current, true)
		if not res then
			return false, err
		end
		current.after = function()
			if pm_effective_variant(family) ~= build.variant and pm_auto_update_enabled(family) then
				pm_install_latest_impl(family)
			end
		end
		if res.replaced then
			if res.createdPrevious then
				return true, res.name .. " updated to " .. rel.tag .. " (previous saved as " .. fam.previous_name .. "). Restart Steam to see " .. fam.previous_name
			end
			return true, res.name .. " updated to " .. rel.tag .. " (previous kept as " .. fam.previous_name .. ")"
		end
		return true, res.name .. " installed (" .. rel.tag .. "). Restart Steam to use it"
	end)
end

local function pm_check_latest(family, reuse_fresh)
	local fam = PM_FAMILIES[family]
	if not fam then
		return PM_CHECK_INTERVAL_MS
	end
	if not pm_auto_update_enabled(family) then
		return PM_CHECK_INTERVAL_MS
	end
	if not pm_find_tool(fam.latest_name) then
		return PM_CHECK_INTERVAL_MS
	end
	if pm_pending("remove", fam.latest_name) or pm_pending("remove", fam.previous_name) then
		return PM_CHECK_INTERVAL_MS
	end
	if os.time() < pm_rate_limited_until then
		return math.min(PM_CHECK_INTERVAL_MS, math.max(60 * 1000, (pm_rate_limited_until - os.time()) * 1000))
	end
	local st = pm_releases[family]
	local target = nil
	if reuse_fresh and st.complete and #st.list > 0 and (os.time() - st.fetched_at) < PM_RELEASES_TTL_S then
		target = pm_newest_release(family)
	elseif st.fetching > 0 then
		return PM_RETRY_INTERVAL_MS
	else
		target = pm_load_releases(family, true, false)
	end
	if not target then
		if os.time() < pm_rate_limited_until then
			return math.min(PM_CHECK_INTERVAL_MS, math.max(60 * 1000, (pm_rate_limited_until - os.time()) * 1000))
		end
		return PM_RETRY_INTERVAL_MS
	end
	local _, _, _, outdated = pm_latest_info(family, pm_list_tools())
	if not outdated then
		return PM_CHECK_INTERVAL_MS
	end
	if pm_in_use(fam.latest_name) or (pm_find_tool(fam.previous_name) and pm_in_use(fam.previous_name)) then
		logger:info(fam.latest_name .. " update to " .. target.tag .. " postponed (in use)")
		return PM_RETRY_INTERVAL_MS
	end
	pm_install_latest_impl(family)
	return PM_CHECK_INTERVAL_MS
end

local function pm_auto_update_loop()
	pm_sleep(PM_STARTUP_DELAY_MS)
	while not pm_unloaded do
		local next_delay = PM_CHECK_INTERVAL_MS
		for _, family in ipairs({ "salkim", "ge" }) do
			if pm_unloaded then
				return
			end
			local ok, delay = pcall(pm_check_latest, family, true)
			if not ok then
				log_error("Proton update check failed (" .. family .. "): " .. tostring(delay))
				next_delay = math.min(next_delay, PM_RETRY_INTERVAL_MS)
			elseif type(delay) == "number" and delay < next_delay then
				next_delay = delay
			end
		end
		if pm_unloaded then
			return
		end
		pm_sleep(next_delay)
	end
end

local function pm_start()
	if pm_started then
		return
	end
	pm_unloaded = false
	pm_started = true
	pm_settings = pm_load_settings()
	pm_load_releases_cache()
	pm_enqueue("cleanup", "salkim", "cleanup", nil, function()
		pm_clean_work_dir()
		return true
	end, true)
	if pm_has_coroutines() then
		pm_spawn("proton auto update", pm_auto_update_loop)
	end
end

local function pm_public_release(family, rel)
	local variant = pm_effective_variant(family)
	local b = rel.builds and rel.builds[variant]
	return {
		tag = rel.tag,
		publishedAt = rel.published_at,
		size = b and b.size or 0,
		verified = b ~= nil and b.checksum_url ~= nil and b.checksum_url ~= "",
		prerelease = rel.prerelease == true,
	}
end

local function pm_family_state(family, all_tools)
	local fam = PM_FAMILIES[family]
	local rel_state = pm_releases[family]
	local versioned = {}
	for _, tool in ipairs(all_tools) do
		if tool.family == family and tool.role == "versioned" then
			table.insert(versioned, tool)
		end
	end
	local latest_tool, prev_tool, newest, outdated = pm_latest_info(family, all_tools)
	return {
		family = family,
		variant = pm_effective_variant(family),
		latestName = fam.latest_name,
		previousName = fam.previous_name,
		latest = newest and pm_public_release(family, newest) or nil,
		latestInstalled = latest_tool and (latest_tool.tag or "") or nil,
		latestInstalledVariant = latest_tool and latest_tool.variant or nil,
		latestUpdateAvailable = outdated,
		previousInstalled = prev_tool and (prev_tool.tag or "") or nil,
		previousInstalledVariant = prev_tool and prev_tool.variant or nil,
		installed = versioned,
		releasesRevision = rel_state.revision,
		releasesLoading = rel_state.fetching > 0,
		releasesError = rel_state.error,
	}
end

---@ffi
---@return table
function get_proton_manager_state()
	local all_tools = pm_list_tools()
	local waiting = {}
	for _, op in ipairs(pm_queue) do
		if not op.internal then
			table.insert(waiting, {
				kind = op.kind,
				family = op.family,
				target = op.target,
				tag = op.tag,
			})
		end
	end
	return {
		ok = true,
		compatDir = pm_compat_dir(),
		detectedArch = PM_DETECTED_ARCH,
		settings = pm_get_settings(),
		families = {
			salkim = pm_family_state("salkim", all_tools),
			ge = pm_family_state("ge", all_tools),
		},
		job = (pm_job and not pm_job.internal) and {
			kind = pm_job.kind,
			family = pm_job.family,
			target = pm_job.target,
			tag = pm_job.tag,
			stage = pm_job.stage,
			downloaded = pm_job.downloaded,
			total = pm_job.total,
		} or nil,
		queue = waiting,
		lastResult = pm_last_result,
		restartRequired = pm_restart_required(all_tools),
	}
end

---@ffi
---@param payload_json string
---@return table
function get_proton_releases(payload_json)
	local req, req_err = decode_rpc_table(payload_json)
	if not req then
		return { ok = false, error = req_err }
	end
	local family = tostring(req.family or "")
	local state = pm_releases[family]
	if not state then
		return { ok = false, error = "Invalid Proton family: " .. family }
	end
	local out = {}
	for i, rel in ipairs(state.list) do
		out[i] = pm_public_release(family, rel)
	end
	return {
		ok = true,
		family = family,
		revision = state.revision,
		loading = state.fetching > 0,
		error = state.error,
		releases = out,
	}
end

---@ffi
---@param payload_json string
---@return table
function refresh_proton_releases(payload_json)
	local req, req_err = decode_rpc_table(payload_json)
	if not req then
		return { ok = false, error = req_err }
	end
	local fam_req = tostring(req.family or "all")
	local force = req.force == true
	local targets = {}
	if fam_req == "all" or fam_req == "" then
		targets = { "salkim", "ge" }
	elseif PM_FAMILIES[fam_req] then
		targets = { fam_req }
	else
		return { ok = false, error = "Invalid Proton family: " .. fam_req }
	end

	local started = false
	local now = os.time()
	if now < pm_rate_limited_until then
		local msg = pm_rate_limit_message()
		for _, family in ipairs(targets) do
			pm_releases[family].error = msg
		end
		return { ok = true, started = false }
	end
	for _, family in ipairs(targets) do
		local st = pm_releases[family]
		local fresh = st.complete and #st.list > 0 and (now - st.fetched_at) < PM_RELEASES_TTL_S
		local in_backoff = st.last_attempt_at > 0 and (now - st.last_attempt_at) < PM_ERROR_BACKOFF_S
		if st.fetching == 0 and (force or (not fresh and not in_backoff)) then
			st.fetching = st.fetching + 1
			local ok_spawn, spawn_err = pm_spawn("refresh " .. family .. " releases", pm_load_releases, family, true, true)
			if ok_spawn then
				started = true
			else
				st.fetching = math.max(0, st.fetching - 1)
				st.error = tostring(spawn_err or "Failed to start refresh")
			end
		end
	end
	return { ok = true, started = started }
end

---@ffi
---@param payload_json string
---@return table
function update_proton_settings(payload_json)
	local req, req_err = decode_rpc_table(payload_json)
	if not req then
		return { ok = false, error = req_err }
	end
	local current = pm_get_settings()
	local prev_ge_var = pm_effective_variant("ge")
	local prev_salkim_var = pm_effective_variant("salkim")
	local next_cfg = {
		autoUpdateGeLatest = current.autoUpdateGeLatest,
		autoUpdateSalkimLatest = current.autoUpdateSalkimLatest,
		geArch = current.geArch,
		salkimVariant = current.salkimVariant,
	}

	local check_ge = false
	local check_salkim = false

	if req.autoUpdateGeLatest ~= nil then
		if type(req.autoUpdateGeLatest) ~= "boolean" then
			return { ok = false, error = "autoUpdateGeLatest must be a boolean" }
		end
		if req.autoUpdateGeLatest and not current.autoUpdateGeLatest then
			check_ge = true
		end
		next_cfg.autoUpdateGeLatest = req.autoUpdateGeLatest
	end
	if req.autoUpdateSalkimLatest ~= nil then
		if type(req.autoUpdateSalkimLatest) ~= "boolean" then
			return { ok = false, error = "autoUpdateSalkimLatest must be a boolean" }
		end
		if req.autoUpdateSalkimLatest and not current.autoUpdateSalkimLatest then
			check_salkim = true
		end
		next_cfg.autoUpdateSalkimLatest = req.autoUpdateSalkimLatest
	end
	if req.geArch ~= nil then
		if type(req.geArch) ~= "string" or not PM_GE_ARCHES[req.geArch] then
			return { ok = false, error = "Invalid geArch: " .. tostring(req.geArch) }
		end
		next_cfg.geArch = req.geArch
	end
	if req.salkimVariant ~= nil then
		if type(req.salkimVariant) ~= "string" or not PM_SALKIM_VARIANTS[req.salkimVariant] then
			return { ok = false, error = "Invalid salkimVariant: " .. tostring(req.salkimVariant) }
		end
		next_cfg.salkimVariant = req.salkimVariant
	end

	local saved, save_err = pm_save_settings(next_cfg)
	if not saved then
		return { ok = false, error = tostring(save_err or "Failed to save proton-manager.json") }
	end
	pm_settings = next_cfg

	if pm_effective_variant("ge") ~= prev_ge_var then
		pm_releases.ge.revision = pm_releases.ge.revision + 1
		check_ge = true
	end
	if pm_effective_variant("salkim") ~= prev_salkim_var then
		pm_releases.salkim.revision = pm_releases.salkim.revision + 1
		check_salkim = true
	end

	if pm_started and pm_has_coroutines() then
		if check_salkim then
			pm_spawn("update check salkim", pm_check_latest, "salkim", true)
		end
		if check_ge then
			pm_spawn("update check ge", pm_check_latest, "ge", true)
		end
	end

	return { ok = true, settings = next_cfg }
end

---@ffi
---@param payload_json string
---@return table
function install_proton_release(payload_json)
	local req, req_err = decode_rpc_table(payload_json)
	if not req then
		return { ok = false, error = req_err }
	end
	local family = tostring(req.family or "")
	local tag = tostring(req.tag or "")
	local fam = PM_FAMILIES[family]
	if not fam then
		return { ok = false, error = "Invalid Proton family: " .. family }
	end
	local rel = pm_find_release(family, tag)
	if not rel then
		return { ok = false, error = "Unknown release: " .. tag }
	end
	local build = pm_build_of(family, rel)
	if not build then
		return { ok = false, error = tag .. " has no " .. pm_effective_variant(family) .. " build" }
	end
	local qerr = pm_enqueue("install", family, tag, tag, function(current)
		local res, err = pm_install_build(family, build, current, false)
		if not res then
			return false, err
		end
		return true, res.name .. " installed" .. (res.replaced and "" or ". Restart Steam to use it")
	end)
	if qerr then
		return { ok = false, error = qerr }
	end
	return { ok = true }
end

---@ffi
---@param payload_json string
---@return table
function install_proton_latest(payload_json)
	local req, req_err = decode_rpc_table(payload_json)
	if not req then
		return { ok = false, error = req_err }
	end
	local family = tostring(req.family or "")
	local qerr = pm_install_latest_impl(family)
	if qerr then
		return { ok = false, error = qerr }
	end
	return { ok = true }
end

---@ffi
---@param payload_json string
---@return table
function remove_proton_tool(payload_json)
	local req, req_err = decode_rpc_table(payload_json)
	if not req then
		return { ok = false, error = req_err }
	end
	local name = tostring(req.name or "")
	local family = pm_classify_dir_name(name)
	if not family or not pm_find_tool(name) then
		return { ok = false, error = name .. " is not installed" }
	end
	local qerr = pm_enqueue("remove", family, name, nil, function(current)
		current.stage = "remove"
		local ok, err = pm_remove_tool(name)
		if not ok then
			return false, err
		end
		return true, name .. " removed"
	end)
	if qerr then
		return { ok = false, error = qerr }
	end
	return { ok = true }
end

---@ffi
---@param payload_json string
---@return table
function cancel_proton_job(payload_json)
	local req, req_err = decode_rpc_table(payload_json)
	if not req then
		return { ok = false, error = req_err }
	end
	local target = tostring(req.target or "")
	local kind = (type(req.kind) == "string" and req.kind ~= "") and req.kind or nil
	local only_queued = req.queued == true

	if not only_queued and pm_job and not pm_job.internal and pm_job.target == target and (kind == nil or pm_job.kind == kind) then
		pm_job.cancel = true
		return { ok = true, cancelled = true }
	end
	for i, op in ipairs(pm_queue) do
		if not op.internal and op.target == target and (kind == nil or op.kind == kind) then
			table.remove(pm_queue, i)
			return { ok = true, cancelled = true }
		end
	end
	return { ok = true, cancelled = false }
end

pm_hooks.on_load = function()
	if pm_ffi_ready then
		pcall(ffi.C.signal, PM_SIGHUP, ffi.cast("plm_sighandler", 1))
	end
	pm_start()
end

pm_hooks.on_unload = function()
	pm_unloaded = true
	if pm_job then
		pm_job.cancel = true
	end
	pm_queue = {}
end

pm_hooks.on_purge = function()
	pm_settings = nil
	pm_rate_limited_until = 0
	for _, family in ipairs({ "salkim", "ge" }) do
		local st = pm_releases[family]
		st.list = {}
		st.complete = false
		st.fetched_at = 0
		st.last_attempt_at = 0
		st.etag = nil
		st.error = nil
		st.revision = st.revision + 1
	end
	local kept = {}
	for _, op in ipairs(pm_queue) do
		if op.internal then
			table.insert(kept, op)
		end
	end
	pm_queue = kept
	if pm_job then
		pm_job.cancel = true
	else
		pm_clean_work_dir()
	end
end

end)()

local function on_load()
	logger:info("Proton & Gamescope Launch Manager backend loaded (Millennium " .. tostring(millennium.version()) .. ")")
	millennium.ready()
	pm_hooks.on_load()
end

local function on_unload()
	pm_hooks.on_unload()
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
	purge_all_data = purge_all_data,
	get_proton_manager_state = get_proton_manager_state,
	get_proton_releases = get_proton_releases,
	refresh_proton_releases = refresh_proton_releases,
	update_proton_settings = update_proton_settings,
	install_proton_release = install_proton_release,
	install_proton_latest = install_proton_latest,
	remove_proton_tool = remove_proton_tool,
	cancel_proton_job = cancel_proton_job,
}
