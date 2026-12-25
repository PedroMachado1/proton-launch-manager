# Proton & Gamescope Launch Manager

Um plugin para [Millennium](https://steambrew.app) no cliente desktop da Steam para Linux que adiciona um editor visual de **Launch Options** diretamente na barra de ações de cada jogo.

Read in [English](README.md).

Montar variáveis `PROTON_*`, `gamemoderun`, `mangohud` e flags do `gamescope` na caixa de texto de uma única linha da Steam fica difícil de ler e fácil de quebrar rapidamente. Este plugin abre um modal nativo da Steam ao lado dos ícones do jogo com busca ao vivo, filtros por categoria/ativas/modo e descrições inline expansíveis, exibe o comando montado em tempo real e aplica diretamente na Steam.

- **Cinco seções curadas**: cobre **Proton Wineland (Salkim)** (`PROTON_UPSCALER_UPGRADE`, `PROTON_HUD`, OptiScaler, RADV, baixa latência DXVK), **Proton Oficial / GE-Proton** (`PROTON_FSR4_UPGRADE`, `PROTON_FSR4_RDNA3_UPGRADE`, `PROTON_DLSS_UPGRADE`, `PROTON_ENABLE_NVAPI`, `PROTON_XESS_UPGRADE`, `PROTON_ENABLE_WAYLAND`, HDR/WSI, NTSync, WOW64, fallbacks WineD3D/NoD3D11), **Performance** (`gamemoderun`, `mangohud`, `OBS_VKCAPTURE`, `DXVK_FRAME_RATE`, `VKD3D_FRAME_RATE`, cache de shaders de 12 GB), **Gamescope** (resoluções interna/saída, limites de Hz e FPS sem foco, VRR, immediate flips, HDR/ITM, filtros FSR/NIS e nitidez, captura de cursor, socket Wayland, MangoApp e prioridade real-time) e **Mods & Overrides de DLL** (presets de `WINEDLLOVERRIDES` para mods/ReShade).
- **Escopos Global, Personalizado e Desativado**: compartilhe um perfil global padrão mantendo argumentos extras por jogo, personalize um jogo específico com um clique ou desative as flags gerenciadas de forma limpa. Sincronize alterações globais em lote para todos os jogos vinculados.
- **Busca ao vivo, filtros e detalhes expansíveis**: filtre por texto, seção ou opções ativas, leia descrições concisas na linha e expanda orientações de uso ou alertas de conflito/Anti-Cheat sob demanda, com preview/edição manual do comando e botões `Descartar` / `Aplicar`.
- **Inglês por padrão com opção em Português (`pt-BR`)**: troque o idioma na hora pelo cabeçalho do modal ou pelo painel do plugin no Millennium.
- **Gerenciador de Proton integrado**: baixe, remova e mantenha o **GE-Proton** e o **Proton Salkim (Wineland)** (`x86_64_v3`, `x86_64`, `x86_64_wow64`) atualizados direto na Steam com verificação SHA-512, auto-update opcional e rotação `*-latest` / `*-previous` (mantém sempre no máximo 2 versões).

## Capturas de tela

![Botão Launch injetado na barra de ações da Steam com indicador verde ativo](docs/screenshots/steam-action-bar.jpg)

*Botão **Launch** integrado à barra de ações do jogo na Steam — o ponto verde indica opções gerenciadas ativas.*

| Proton Salkim | GE-Proton / Geral |
| :---: | :---: |
| ![Aba Proton Salkim no modal do Launch Manager com preview do comando ao vivo](docs/screenshots/modal-proton-salkim.png) | ![Aba GE-Proton / Geral com toggles de FSR 4, MLFG, XeSS e NVIDIA NVAPI](docs/screenshots/modal-ge-proton.png) |

| Performance | Gamescope |
| :---: | :---: |
| ![Aba Performance com GameMode, MangoHud, captura OBS Vulkan, cache de shaders e limitadores de FPS](docs/screenshots/modal-performance.png) | ![Aba Gamescope com presets de resolução interna/saída e dimensões numéricas](docs/screenshots/modal-gamescope.png) |

| Mods & DLLs | Argumentos Extras |
| :---: | :---: |
| ![Aba Mods & DLLs para WINEDLLOVERRIDES com chips de presets rápidos](docs/screenshots/modal-mods-dlls.png) | ![Aba Argumentos Extras preservando argumentos do jogo e prefixos manuais](docs/screenshots/modal-extra-args.png) |

| Somente ativas | Todas as opções |
| :---: | :---: |
| ![Visão Somente ativas exibindo opções configuradas no Launch Manager](docs/screenshots/modal-active-only.png) | ![Visão Todas as opções com busca ao vivo entre seções](docs/screenshots/modal-all.png) |

## Como funciona

O plugin executa uma interface React dentro da Steam Desktop junto a um backend leve em LuaJIT para persistência dos perfis:

1. Injeta o botão **Launch** na barra de ações da página do jogo (com indicador verde sempre que há um perfil global ou personalizado ativo para aquele `AppID`).
2. Lê as Launch Options atuais via `SteamClient.Apps` e faz parsing reverso shell-aware, preservando flags próprias do jogo (`-dx11`, `-dx12`, `+fps_max 0`) e prefixos manuais.
3. Monta o comando final em ordem determinística e aplica na Steam ao salvar.
4. Salva os perfis atomicamente em `~/.config/millennium/plugins/launch-manager/profiles.json` via `backend/main.lua` (com fallback em `localStorage` caso haja erro em disco). Requisições externas ocorrem apenas sob demanda (GitHub Releases com validação SHA-256) quando você ativa ou atualiza o add-on opcional ANR FG.

## Instalação

Baixe o `.zip` da release e extraia a pasta `proton-launch-manager` em `~/.local/share/millennium/plugins/`:

```sh
unzip proton-launch-manager-v1.6.1.zip -d ~/.local/share/millennium/plugins/
```

Reinicie a Steam por completo, abra **Millennium -> Plugins** e ative **Proton & Gamescope Launch Manager**.

> Wrappers opcionais do sistema como `gamescope`, `gamemode` e `mangohud` continuam precisando estar instalados no seu sistema Linux caso sejam ativados.

## Compilação

```sh
npm install
npm run check      # Checagem de tipos TypeScript
npm test           # Testes unitários
npm run build      # Gera .millennium/Dist/index.js
```

No Fedora/Linux, você também pode executar `./scripts/install-fedora.sh` para compilar o bundle e copiar `plugin.json`, `backend/` e `.millennium/Dist/` para `~/.local/share/millennium/plugins/proton-launch-manager`.

## Aviso sobre IA

A maior parte do código deste plugin foi escrita com auxílio de IA generativa e revisada/testada no cliente desktop da Steam pelo mantenedor.

## Licença

MIT, veja [LICENSE](LICENSE).
