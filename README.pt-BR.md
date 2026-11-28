<h1 align="center">Proton &amp; Gamescope Launch Manager</h1>

<p align="center"><strong>Launch Options da Steam no Linux, sem tentativa e erro.</strong><br>Plugin Millennium v3 para gerenciar flags do Proton-Salkim (Wineland), GE-Proton, Proton Oficial e Gamescope.</p>

<p align="center">
  <a href="#instalação"><strong>Instalação</strong></a> ·
  <a href="#configuração-e-perfis">Configuração</a> ·
  <a href="#uso-e-fluxo-na-steam">Uso &amp; Fluxo</a> ·
  <a href="#guias-e-arquitetura">Arquitetura</a> ·
  <a href="README.md">English</a>
</p>

<p align="center">
  <a href="package.json"><img src="https://img.shields.io/badge/Built_with-TypeScript_%2B_React-3584e4" alt="Built with TypeScript and React"></a>
  <a href="plugin.json"><img src="https://img.shields.io/badge/Millennium_v3-Lua_Backend-24292f" alt="Millennium v3 with Lua backend"></a>
  <a href="#instalação"><img src="https://img.shields.io/badge/Platform-Linux_(Steam_Desktop)-4f9a65" alt="Linux Steam Desktop"></a>
</p>

O Proton &amp; Gamescope Launch Manager injeta um botão **Launch** diretamente na barra de ações de cada jogo no cliente desktop da Steam via **Millennium v3**. Ele faz parsing reverso das Launch Options já configuradas, oferece catálogo completo com ajuda contextual (`?`), exibe preview em tempo real do comando final e persiste perfis globais ou por jogo atomicamente via backend LuaJIT.

A documentação está disponível em [English](README.md) e **Português (PT-BR)**.

<details>
<summary><strong>Ver arquitetura do plugin</strong></summary>

```mermaid
flowchart TD
    A[Página do Jogo na Steam] -->|actionBarInjector.ts| B[Botão Launch + Indicador Ativo]
    B -->|modalHost.ts| C[LaunchManagerModal.tsx]

    C --> D1[commandParser.ts: Parser Reverso]
    C --> D2[profiles.ts: Resolução Global / Custom / Disabled]
    C --> D3[commandBuilder.ts: Montagem Estrita do Comando]

    D3 -->|steamApps.ts| E1[SteamClient.Apps Launch Options]
    D2 -->|profileStorage.ts RPC| E2[backend/main.lua]
    E2 -->|Escrita Atômica| E3["~/.config/millennium/plugins/launch-manager/profiles.json"]
```

</details>

[Funcionalidades](#sua-biblioteca-steam-sob-controle) · [Instalação](#instalação) · [Configuração](#configuração-e-perfis) · [Uso & Fluxo](#uso-e-fluxo-na-steam) · [Guias e Arquitetura](#guias-e-arquitetura)

## Sua biblioteca Steam, sob controle

| Funcionalidade | O que o Launch Manager faz |
|---|---|
| **Botão na barra do jogo** | Injeta o botão **Launch** ao lado dos controles da direita (Engrenagem, `i`, Coração) na página de detalhes do jogo, com ponto verde indicador quando há configuração ativa. |
| **Escopo Global vs. por Jogo** | Suporta **Padrão Global** (herda o perfil global mantendo `extraArgs` do jogo), **Personalizado para este Jogo** (perfil por `AppID`, com opção de clonar o Global) e **Desativado para este Jogo** (remove flags gerenciadas preservando argumentos extras). |
| **Sincronização em lote** | Botão **Aplicar Perfil Global a todos os jogos configurados** para atualizar vários jogos de uma vez. |
| **Catálogo em 4 seções** | Cobre **Proton Wineland (Salkim)** (`PROTON_UPSCALER_UPGRADE`, `PROTON_HUD`, OptiScaler, RADV, Low Latency), **GE-Proton / Oficial** (`PROTON_FSR4_UPGRADE`, `PROTON_ENABLE_WAYLAND`, HDR, NTSync), **Performance** (`gamemoderun`, `mangohud`, `DXVK_FRAME_RATE`, cache ilimitado) e **Gamescope** (resoluções, taxa de atualização, adaptive sync, immediate flips, HDR, FSR/NIS). |
| **Ajuda `?` e alertas** | Cada opção possui popover `?` em Português com variável/flag exata, recomendação prática e alertas (ex: Anti-Cheat no OptiScaler, RDNA 4, conflito `PROTON_HUD` + `mangohud`). |
| **Parser reverso shell-aware** | Ao abrir um jogo com argumentos manuais na Steam, reconhece automaticamente as flags suportadas e preserva argumentos desconhecidos (`-dx11`, `-dx12`, `+fps_max 0`, prefixos customizados). |
| **Persistência atômica em LuaJIT** | Salva perfis em `~/.config/millennium/plugins/launch-manager/profiles.json` via backend Lua do Millennium v3 (`backend/main.lua`), com backup automático em `localStorage` em caso de erro em disco. |

## Instalação

Clone o repositório e execute o script de instalação para compilar o frontend (`.millennium/Dist/index.js`) e copiar o plugin para `~/.local/share/millennium/plugins/proton-launch-manager`:

```sh
git clone https://github.com/PedroMachado1/proton-launch-manager.git && cd proton-launch-manager && chmod +x scripts/install-fedora.sh && ./scripts/install-fedora.sh
```

| Requisito / Passo | Comando / Detalhes |
|---|---|
| **Steam & Millennium** | Cliente Steam Desktop (RPM/pacote nativo recomendado para `gamescope` e `gamemode`) + **Millennium v3.4+** |
| **Node.js >= 20 & npm** *(Fedora)* | `sudo dnf install -y nodejs npm` |
| **Wrappers opcionais** *(Fedora)* | `sudo dnf install -y gamescope gamemode mangohud` |
| **Build e instalação manual** | `npm install && npm run check && npm test && npm run build` e copie `plugin.json`, `backend/` e `.millennium/Dist/` para `~/.local/share/millennium/plugins/proton-launch-manager/` |

## Configuração e perfis

Os perfis são gravados em `~/.config/millennium/plugins/launch-manager/profiles.json` no formato JSON versionado (`version: 1`):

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

Cada `AppID` é resolvido em um de três modos: **`global`** (combina `options` globais com `extraArgs` do jogo), **`custom`** (usa `options` e `extraArgs` próprios do jogo) ou **`disabled`** (aplica apenas `extraArgs` sem flags gerenciadas).

## Uso e fluxo na Steam

1. Reinicie completamente o cliente desktop da Steam (`steam -shutdown` ou feche pela bandeja).
2. Abra **Millennium -> Plugins** na Steam e ative **Proton & Gamescope Launch Manager**.
3. Acesse qualquer jogo na Biblioteca e clique no botão **Launch** ao lado dos ícones à direita da barra de ações.
4. Marque as opções desejadas (ex: `PROTON_UPSCALER_UPGRADE=1`, `PROTON_HUD=3`, `gamemoderun`, `gamescope`) e clique em **Salvar e Aplicar na Steam**.
5. Confira a string gerada em **Propriedades do Jogo -> Geral -> Opções de Inicialização** ou inspecione o arquivo salvo em disco:

```sh
cat ~/.config/millennium/plugins/launch-manager/profiles.json
```

## Guias e arquitetura

| Você quer… | Caminho / Módulo |
|---|---|
| Inspecionar o entrypoint do plugin Millennium | [`frontend/index.tsx`](frontend/index.tsx) |
| Ver a montagem e escaping das Launch Options | [`frontend/domain/commandBuilder.ts`](frontend/domain/commandBuilder.ts) |
| Entender o parser reverso shell-aware e presets | [`frontend/domain/commandParser.ts`](frontend/domain/commandParser.ts) |
| Consultar o catálogo completo e textos de ajuda `?` | [`frontend/domain/catalog.ts`](frontend/domain/catalog.ts) |
| Conferir resolução Global / Custom / Disabled | [`frontend/domain/profiles.ts`](frontend/domain/profiles.ts) · [`frontend/domain/types.ts`](frontend/domain/types.ts) |
| Ver injeção na barra da Steam e host de modal | [`frontend/steam/actionBarInjector.ts`](frontend/steam/actionBarInjector.ts) · [`frontend/steam/appRoute.ts`](frontend/steam/appRoute.ts) · [`frontend/steam/modalHost.ts`](frontend/steam/modalHost.ts) |
| Analisar cliente RPC Lua e integração SteamApps | [`frontend/services/profileStorage.ts`](frontend/services/profileStorage.ts) · [`frontend/services/steamApps.ts`](frontend/services/steamApps.ts) |
| Explorar componentes de UI e estilos escopados | [`frontend/components/LaunchManagerModal.tsx`](frontend/components/LaunchManagerModal.tsx) · [`frontend/components/PluginSettingsPanel.tsx`](frontend/components/PluginSettingsPanel.tsx) · [`frontend/components/OptionControls.tsx`](frontend/components/OptionControls.tsx) · [`frontend/components/HelpButton.tsx`](frontend/components/HelpButton.tsx) · [`frontend/components/styles.ts`](frontend/components/styles.ts) |
| Inspecionar a persistência atômica em LuaJIT | [`backend/main.lua`](backend/main.lua) |
| Ver o script de build e instalação no Fedora | [`scripts/install-fedora.sh`](scripts/install-fedora.sh) |

## Desenvolvimento e testes

Execute a verificação de tipos TypeScript, os testes unitários e o build de produção localmente:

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
