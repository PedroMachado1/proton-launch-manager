# Proton & Gamescope Launch Manager

A [Millennium](https://steambrew.app) plugin for the Steam desktop client on Linux that adds a visual **Launch** options editor directly to each game's action bar.

Read in [Português (PT-BR)](README.pt-BR.md).

Setting up `PROTON_*` variables, `gamemoderun`, `mangohud`, and `gamescope` flags inside Steam's single-line Launch Options box quickly gets hard to read and easy to break. This plugin opens a Steam-native settings modal right next to the game's action icons with live search, category/active/mode filters, and expandable inline descriptions, previews the assembled command live, and writes it straight to Steam.

- **Five curated sections**: covers **Proton Wineland (Salkim)** (`PROTON_UPSCALER_UPGRADE`, `PROTON_HUD`, OptiScaler, RADV, DXVK low latency), **Official / GE-Proton** (`PROTON_FSR4_UPGRADE`, `PROTON_FSR4_RDNA3_UPGRADE`, `PROTON_DLSS_UPGRADE`, `PROTON_ENABLE_NVAPI`, `PROTON_XESS_UPGRADE`, `PROTON_ENABLE_WAYLAND`, HDR/WSI, NTSync, WOW64, WineD3D/NoD3D11 fallbacks), **Performance** (`gamemoderun`, `mangohud`, `OBS_VKCAPTURE`, `DXVK_FRAME_RATE`, `VKD3D_FRAME_RATE`, 12 GB shader cache), **Gamescope** (internal/output resolutions, refresh rate & unfocused FPS caps, VRR, immediate flips, HDR/ITM, FSR/NIS filters & sharpness, cursor grab, Wayland socket, MangoApp, real-time priority), and **Mods & DLL Overrides** (`WINEDLLOVERRIDES` mod/ReShade presets).
- **Global, Custom, and Disabled scopes**: share a default global profile across games while preserving per-game extra arguments, override an individual game with one click, or disable managed flags cleanly. Batch-sync updates to all Global-bound games at once.
- **Live search, filters & inline details**: filter by text, section, or active options, view concise inline descriptions and expand usage or conflict/anti-cheat warnings on demand, preview or edit the assembled command live, and use `Discard` / `Apply` safely.
- **English by default with Portuguese (`pt-BR`) toggle**: switch languages on the fly from the modal header or the Millennium plugin panel.
- **Built-in Proton Manager**: download, remove, and keep **GE-Proton** and **Proton Salkim (Wineland)** (`x86_64_v3`, `x86_64`, `x86_64_wow64`) up to date directly from Steam with SHA-512 verification, optional auto-updates, and `*-latest` / `*-previous` rotation (always keeps at most 2 versions).

## Screenshots

![Launch button injected into Steam's game action bar with an active green indicator](docs/screenshots/steam-action-bar.jpg)

*The **Launch** button in Steam's game action bar — the green dot indicates active managed options for the game.*

| Proton Salkim | GE-Proton / General |
| :---: | :---: |
| ![Proton Salkim tab in the Launch Manager modal with live command preview](docs/screenshots/modal-proton-salkim.png) | ![GE-Proton / General tab with FSR 4, MLFG, XeSS, and NVIDIA NVAPI toggles](docs/screenshots/modal-ge-proton.png) |

| Performance | Gamescope |
| :---: | :---: |
| ![Performance tab with GameMode, MangoHud, OBS Vulkan capture, shader cache, and FPS limiters](docs/screenshots/modal-performance.png) | ![Gamescope tab with internal and output resolution presets and numeric dimensions](docs/screenshots/modal-gamescope.png) |

| Mods & DLLs | Extra Arguments |
| :---: | :---: |
| ![Mods & DLLs tab for WINEDLLOVERRIDES with one-click preset chips](docs/screenshots/modal-mods-dlls.png) | ![Extra Arguments tab preserving per-game arguments and custom prefixes](docs/screenshots/modal-extra-args.png) |

| Active Only | All Options |
| :---: | :---: |
| ![Active Only view listing enabled Launch Manager options](docs/screenshots/modal-active-only.png) | ![All Options view with live cross-section search](docs/screenshots/modal-all.png) |

## How it works

The plugin runs a React frontend inside Steam's desktop UI paired with a small LuaJIT backend for profile storage:

1. Injects a **Launch** button into the game details action bar (with a green status dot whenever a global or custom profile is active for that `AppID`).
2. Reads the game's current Steam Launch Options via `SteamClient.Apps` and reverse-parses them with a shell-aware tokenizer, keeping unknown engine flags (`-dx11`, `-dx12`, `+fps_max 0`) and manual prefixes intact.
3. Builds the ordered command string deterministically and applies it back to Steam when you save.
4. Stores profiles atomically in `~/.config/millennium/plugins/launch-manager/profiles.json` through `backend/main.lua` (falling back to `localStorage` if disk writes fail). External network requests happen only on demand (GitHub Releases with SHA-256 verification) when you enable or update the optional ANR FG add-on.

## Installing

Download the release `.zip` archive and extract the `proton-launch-manager` folder into `~/.local/share/millennium/plugins/`:

```sh
unzip proton-launch-manager-v1.6.1.zip -d ~/.local/share/millennium/plugins/
```

Restart Steam completely, open **Millennium -> Plugins**, and enable **Proton & Gamescope Launch Manager**.

> Optional system wrappers such as `gamescope`, `gamemode`, and `mangohud` still need to be installed on your Linux system if you toggle them on.

## Building

```sh
npm install
npm run check      # TypeScript type-check
npm test           # Unit tests
npm run build      # writes .millennium/Dist/index.js
```

On Fedora/Linux, you can also run `./scripts/install-fedora.sh` to build the bundle and copy `plugin.json`, `backend/`, and `.millennium/Dist/` into `~/.local/share/millennium/plugins/proton-launch-manager`.

## AI disclosure

Most of this plugin's code was written with generative AI assistance, then reviewed and tested in the Steam desktop client by the maintainer.

## License

MIT, see [LICENSE](LICENSE).
