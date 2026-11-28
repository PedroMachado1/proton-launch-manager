<h1 align="center">Proton &amp; Gamescope Launch Manager</h1>

<p align="center"><strong>Visual Steam Launch Options, without the guesswork.</strong><br>Millennium v3 plugin for managing Proton-Salkim (Wineland), GE-Proton, Official Proton, and Gamescope flags on Linux.</p>

<p align="center">
  <a href="#install"><strong>Install</strong></a> ·
  <a href="#configuration-and-profiles">Configuration</a> ·
  <a href="#usage-and-workflow">Usage &amp; Workflow</a> ·
  <a href="#guides-and-architecture">Architecture</a> ·
  <a href="README.pt-BR.md">Português (PT-BR)</a>
</p>

<p align="center">
  <a href="package.json"><img src="https://img.shields.io/badge/Built_with-TypeScript_%2B_React-3584e4" alt="Built with TypeScript and React"></a>
  <a href="plugin.json"><img src="https://img.shields.io/badge/Millennium_v3-Lua_Backend-24292f" alt="Millennium v3 with Lua backend"></a>
  <a href="#install"><img src="https://img.shields.io/badge/Platform-Linux_(Steam_Desktop)-4f9a65" alt="Linux Steam Desktop"></a>
</p>

Proton &amp; Gamescope Launch Manager injects a **Launch** button directly into each game's action bar in the Steam Desktop Client via **Millennium v3**. It parses existing Steam Launch Options in reverse, lets you toggle curated flags with built-in Portuguese (`?`) help popovers, previews the resulting command live, and persists global or per-game profiles atomically using a LuaJIT backend.

Documentation is available in **English** and [Português (PT-BR)](README.pt-BR.md).

<details>
<summary><strong>See plugin architecture</strong></summary>

```mermaid
flowchart TD
    A[Steam Game Details Page] -->|actionBarInjector.ts| B[Launch Button + Active Badge]
    B -->|modalHost.ts| C[LaunchManagerModal.tsx]

    C --> D1[commandParser.ts: Reverse Parse Steam Args]
    C --> D2[profiles.ts: Resolve Global / Custom / Disabled]
    C --> D3[commandBuilder.ts: Strict Command Assembly]

    D3 -->|steamApps.ts| E1[SteamClient.Apps Launch Options]
    D2 -->|profileStorage.ts RPC| E2[backend/main.lua]
    E2 -->|Atomic Write| E3["~/.config/millennium/plugins/launch-manager/profiles.json"]
```

</details>

[Features](#your-steam-library-in-control) · [Install](#install) · [Configuration](#configuration-and-profiles) · [Usage & Workflow](#usage-and-workflow) · [Guides and Architecture](#guides-and-architecture)

## Your Steam library, in control

| Feature | What Launch Manager does |
|---|---|
| **Action bar integration** | Injects a **Launch** button next to the right-side controls (Gear, `i`, Heart) on every game page, with a green status dot when a global or custom profile is active. |
| **Global vs. per-game scopes** | Supports **Global Default** (inherits global flags while keeping per-game `extraArgs`), **Custom for this Game** (per-`AppID` profile, with one-click global clone), and **Disabled for this Game** (clears managed flags while preserving game args). |
| **Batch synchronization** | Includes an **Apply Global Profile to all configured games** action to propagate updates across your library at once. |
| **4-section curated catalog** | Covers **Proton Wineland (Salkim)** (`PROTON_UPSCALER_UPGRADE`, `PROTON_HUD`, OptiScaler, RADV, Low Latency), **GE-Proton / Official** (`PROTON_FSR4_UPGRADE`, `PROTON_ENABLE_WAYLAND`, HDR, NTSync), **Performance** (`gamemoderun`, `mangohud`, `DXVK_FRAME_RATE`, unlimited shader cache), and **Gamescope** (resolutions, refresh rate, adaptive sync, immediate flips, HDR, FSR/NIS). |
| **Built-in `?` help & warnings** | Every option and field includes a `?` popover in Portuguese explaining the exact variable/flag, recommended usage, and conflict warnings (such as Anti-Cheat with OptiScaler or `PROTON_HUD` + `mangohud`). |
| **Shell-aware reverse parser** | Opening a game with existing manual Launch Options automatically detects supported flags and preserves unknown arguments (`-dx11`, `-dx12`, `+fps_max 0`, custom prefixes/Gamescope flags). |
| **Atomic LuaJIT persistence** | Stores profiles in `~/.config/millennium/plugins/launch-manager/profiles.json` via Millennium v3's Lua backend (`backend/main.lua`), with `localStorage` fallback if disk writes fail. |

## Install

Clone the repository and run the automated installer to build the frontend bundle (`.millennium/Dist/index.js`) and install the plugin into `~/.local/share/millennium/plugins/proton-launch-manager`:

```sh
git clone https://github.com/PedroMachado1/proton-launch-manager.git && cd proton-launch-manager && chmod +x scripts/install-fedora.sh && ./scripts/install-fedora.sh
```

| Requirement / Step | Command / Details |
|---|---|
| **Steam & Millennium** | Steam Desktop Client (native RPM/package recommended for `gamescope` and `gamemode`) + **Millennium v3.4+** |
| **Node.js >= 20 & npm** *(Fedora)* | `sudo dnf install -y nodejs npm` |
| **Optional wrappers** *(Fedora)* | `sudo dnf install -y gamescope gamemode mangohud` |
| **Manual build & install** | `npm install && npm run check && npm test && npm run build` then copy `plugin.json`, `backend/`, and `.millennium/Dist/` to `~/.local/share/millennium/plugins/proton-launch-manager/` |

## Configuration and profiles

Profiles are stored in `~/.config/millennium/plugins/launch-manager/profiles.json` using versioned JSON (`version: 1`):

```json
{
  "version": 1,
  "global": {
    "gamemode": true,
    "gamescopeEnabled": false
  },
  "apps": {
    "123456": {
      "mode": "custom",
      "options": {
        "protonUpscalerUpgrade": true,
        "protonHudLevel": "3"
      },
      "extraArgs": "-dx12"
    }
  }
}
```

Each `AppID` resolves through one of three modes: **`global`** (merges global `options` with game-specific `extraArgs`), **`custom`** (uses the game's own `options` and `extraArgs`), or **`disabled`** (outputs only `extraArgs` without managed flags).

## Usage and workflow

1. Restart the Steam Desktop Client completely (`steam -shutdown` or exit from the system tray).
2. Open **Millennium -> Plugins** in Steam and enable **Proton & Gamescope Launch Manager**.
3. Open any game in your Library and click the **Launch** button next to the right-side action bar icons.
4. Toggle your desired options (for example `PROTON_UPSCALER_UPGRADE=1`, `PROTON_HUD=3`, `gamemoderun`, or `gamescope`) and click **Salvar e Aplicar na Steam**.
5. Verify the generated string under **Game Properties -> General -> Launch Options** or inspect disk persistence:

```sh
cat ~/.config/millennium/plugins/launch-manager/profiles.json
```

## Guides and architecture

| You want to… | Path / Module |
|---|---|
| Inspect the Millennium plugin entrypoint | [`frontend/index.tsx`](frontend/index.tsx) |
| Review Launch Options assembly & quoting | [`frontend/domain/commandBuilder.ts`](frontend/domain/commandBuilder.ts) |
| Understand shell-aware reverse parsing & presets | [`frontend/domain/commandParser.ts`](frontend/domain/commandParser.ts) |
| Browse the option catalog & `?` help texts | [`frontend/domain/catalog.ts`](frontend/domain/catalog.ts) |
| Check Global / Custom / Disabled profile resolution | [`frontend/domain/profiles.ts`](frontend/domain/profiles.ts) · [`frontend/domain/types.ts`](frontend/domain/types.ts) |
| Inspect Steam action bar injection & modal host | [`frontend/steam/actionBarInjector.ts`](frontend/steam/actionBarInjector.ts) · [`frontend/steam/appRoute.ts`](frontend/steam/appRoute.ts) · [`frontend/steam/modalHost.ts`](frontend/steam/modalHost.ts) |
| Review Lua RPC client & SteamApps bridge | [`frontend/services/profileStorage.ts`](frontend/services/profileStorage.ts) · [`frontend/services/steamApps.ts`](frontend/services/steamApps.ts) |
| Explore UI components & scoped styles | [`frontend/components/LaunchManagerModal.tsx`](frontend/components/LaunchManagerModal.tsx) · [`frontend/components/PluginSettingsPanel.tsx`](frontend/components/PluginSettingsPanel.tsx) · [`frontend/components/OptionControls.tsx`](frontend/components/OptionControls.tsx) · [`frontend/components/HelpButton.tsx`](frontend/components/HelpButton.tsx) · [`frontend/components/styles.ts`](frontend/components/styles.ts) |
| Inspect atomic LuaJIT profile persistence | [`backend/main.lua`](backend/main.lua) |
| Review the Fedora build & install script | [`scripts/install-fedora.sh`](scripts/install-fedora.sh) |

## Development and testing

Run TypeScript type-checking, the unit test suite, and the production Millennium bundle build locally:

```sh
npm install
npm run check
npm test
npm run build
```

## Star History

<a href="https://www.star-history.com/?repos=PedroMachado1%2Fproton-launch-manager&type=date&legend=top-left">
 <picture>
   <source media="(prefers-color-scheme: dark)" srcset="https://api.star-history.com/chart?repos=PedroMachado1/proton-launch-manager&type=date&theme=dark&legend=top-left" />
   <source media="(prefers-color-scheme: light)" srcset="https://api.star-history.com/chart?repos=PedroMachado1/proton-launch-manager&type=date&legend=top-left" />
   <img alt="Star History Chart" src="https://api.star-history.com/chart?repos=PedroMachado1/proton-launch-manager&type=date&legend=top-left" />
 </picture>
</a>
