import type {
  GamescopeDisplayMode,
  GamescopeUpscaleFilter,
  OptiScalerMode,
  OptionSectionId,
  ProtonHudLevel,
} from './types';

export interface HelpEntry {
  title: string;
  whatItDoes: string;
  flag: string;
  whenToUse: string;
  warning?: string;
}

export interface SelectOption<T extends string> {
  value: T;
  label: string;
}

export interface ResolutionPreset {
  id: '' | '1920x1080' | '2560x1440' | '3840x2160' | 'custom';
  label: string;
  width: string;
  height: string;
}

export interface SectionMeta {
  id: OptionSectionId;
  title: string;
  shortTitle: string;
  subtitle: string;
}

export const SECTIONS_META: readonly SectionMeta[] = [
  {
    id: 'salkim',
    title: 'Proton Wineland (Salkim)',
    shortTitle: 'Proton Salkim',
    subtitle: 'Variáveis exclusivas do Proton-Salkim/Wineland (Upscalers, RADV, HUD nativo, OptiScaler e Wayland).',
  },
  {
    id: 'proton',
    title: 'Proton Oficial / GE-Proton & Compatibilidade Geral',
    shortTitle: 'GE-Proton / Geral',
    subtitle: 'Opções de compatibilidade para GE-Proton, Proton Experimental/Oficial e diagnóstico.',
  },
  {
    id: 'performance',
    title: 'Utilitários de Performance e Monitoramento',
    shortTitle: 'Performance',
    subtitle: 'Wrappers de sistema (GameMode, MangoHud), limitador DXVK e cache expandido de shaders.',
  },
  {
    id: 'gamescope',
    title: 'Gamescope (Micro-compositor Valve)',
    shortTitle: 'Gamescope',
    subtitle: 'Controle de resolução interna/saída, taxa de Hz, VRR, baixa latência, HDR e captura de cursor.',
  },
];

export const PROTON_HUD_OPTIONS: readonly SelectOption<ProtonHudLevel>[] = [
  { value: '', label: 'Desativado' },
  { value: '1', label: '1 - Básico (FPS, 1% e 0.1% lows, Wayland/X11)' },
  { value: '2', label: '2 - Intermediário (+ Uso/Temp/Watts GPU e CPU, Driver e API)' },
  { value: '3', label: '3 - Completo (+ Clocks, VRAM, Modo de Apresentação, HDR e VRR)' },
  { value: '4', label: '4 - Avançado (+ Métricas de Latência de Apresentação)' },
  { value: '5', label: '5 - Tudo na esquerda' },
];

export const OPTISCALER_OPTIONS: readonly SelectOption<OptiScalerMode>[] = [
  { value: '', label: 'Desativado' },
  { value: '1', label: '1 - Versão Estável' },
  { value: 'nightly', label: 'nightly - Última Nightly' },
];

export const GAMESCOPE_DISPLAY_OPTIONS: readonly SelectOption<GamescopeDisplayMode>[] = [
  { value: '', label: 'Nenhum (Janela padrão)' },
  { value: 'fullscreen', label: 'Tela Cheia (-f)' },
  { value: 'borderless', label: 'Janela sem bordas (-b)' },
];

export const GAMESCOPE_FILTER_OPTIONS: readonly SelectOption<GamescopeUpscaleFilter>[] = [
  { value: '', label: 'Padrão do Gamescope' },
  { value: 'linear', label: 'linear (Suave / Bilinear)' },
  { value: 'nearest', label: 'nearest (Pixel Art / Vizinho mais próximo)' },
  { value: 'fsr', label: 'fsr (AMD FidelityFX Super Resolution)' },
  { value: 'nis', label: 'nis (NVIDIA Image Scaling)' },
];

export const RESOLUTION_PRESETS: readonly ResolutionPreset[] = [
  { id: '', label: 'Padrão / Não definir', width: '', height: '' },
  { id: '1920x1080', label: '1920x1080 (Full HD)', width: '1920', height: '1080' },
  { id: '2560x1440', label: '2560x1440 (QHD / 1440p)', width: '2560', height: '1440' },
  { id: '3840x2160', label: '3840x2160 (4K UHD)', width: '3840', height: '2160' },
  { id: 'custom', label: 'Personalizado', width: '', height: '' },
];

export const REFRESH_RATE_PRESETS: readonly string[] = ['60', '120', '144', '165', '180', '240'];

export const DXVK_FPS_PRESETS: readonly string[] = ['60', '120', '144', '175'];

export type HelpKey =
  | 'protonUpscalerUpgrade'
  | 'protonUpscalerInfo'
  | 'protonRadv'
  | 'protonHudLevel'
  | 'protonHudHide'
  | 'protonHudGraphs'
  | 'protonUseOptiscaler'
  | 'protonDxvkLowLatency'
  | 'waylandPrimaryMonitor'
  | 'disableWayland'
  | 'disablePipewire'
  | 'protonFsr4Upgrade'
  | 'protonMlfgUpgrade'
  | 'enableWayland'
  | 'enableHdr'
  | 'useNtsync'
  | 'noEsync'
  | 'noFsync'
  | 'protonLog'
  | 'gamemode'
  | 'mangohud'
  | 'dxvkFrameRate'
  | 'unlimitedShaderCache'
  | 'gamescopeEnabled'
  | 'gamescopeInternalResolution'
  | 'gamescopeOutputResolution'
  | 'gamescopeRefreshRate'
  | 'gamescopeDisplayMode'
  | 'gamescopeAdaptiveSync'
  | 'gamescopeImmediateFlips'
  | 'gamescopeHdrEnabled'
  | 'gamescopeFilter'
  | 'gamescopeForceGrabCursor'
  | 'extraArgs'
  | 'customPrefixArgs';

export const OPTION_HELP: Record<HelpKey, HelpEntry> = {
  // Seção A: Proton Wineland (Salkim)
  protonUpscalerUpgrade: {
    title: 'Upgrade Automático de Upscalers (FSR 4 / DLSS / XeSS)',
    whatItDoes:
      'Ativa o download e a substituição automática das DLLs de upscaling e Frame Generation do jogo para as versões mais recentes (incluindo FSR 4 e MLFI em GPUs AMD RDNA 4) usando cache compartilhado, sem alterar os arquivos originais do jogo na Steam.',
    flag: 'PROTON_UPSCALER_UPGRADE=1',
    whenToUse:
      'Ideal no Proton-Salkim para obter versões atualizadas de FSR, DLSS ou XeSS automaticamente sem modificar a pasta do jogo.',
    warning: 'Recursos de FSR 4 e MLFI requerem GPU AMD RDNA 4 e Proton-Salkim/Wineland compatível.',
  },
  protonUpscalerInfo: {
    title: 'Indicador de Diagnóstico do Upscaler na Tela',
    whatItDoes:
      'Exibe um texto sobreposto na tela confirmando em tempo real qual versão do FSR/DLSS, fator de escala e Frame Generation está rodando. Recomendado ativar apenas para testes e desativar depois para jogar.',
    flag: 'PROTON_UPSCALER_INFO=1',
    whenToUse: 'Use pontualmente para validar se o upgrade de DLL (ex: FSR 4) entrou em ação corretamente.',
  },
  protonRadv: {
    title: 'Driver Vulkan RADV Empacotado (Mesa Dev / RDNA 4)',
    whatItDoes:
      'Usa o driver Vulkan RADV compilado pela equipe do Proton-Salkim (baseado no Mesa em desenvolvimento com otimizações extras para RDNA 4 e streaming de texturas) apenas para este jogo, sem alterar o driver do seu sistema Linux. Use se notar engasgos ou bugs visuais no Mesa padrão.',
    flag: 'PROTON_RADV=1',
    whenToUse: 'Ative quando o Mesa padrão do Fedora apresentar stuttering de texturas, artefatos ou falta de recursos recentes de RDNA 4.',
  },
  protonHudLevel: {
    title: 'HUD Nativo do Proton Salkim (PROTON_HUD)',
    whatItDoes:
      'Ativa o HUD de desempenho integrado ao DXVK/VKD3D-Proton. Mostra FPS, telemetria de hardware, status de HDR, VRR e Wayland. Pressione Ctrl+Shift+O durante o jogo para mostrar ou ocultar a barra a qualquer momento.',
    flag: 'PROTON_HUD=<1..5>',
    whenToUse: 'Excelente substituto nativo do MangoHud quando você usa Proton-Salkim e quer checar status de Wayland, HDR e VRR sem wrappers externos.',
    warning: 'Evite usar junto com o MangoHud para não duplicar sobreposições na tela.',
  },
  protonHudHide: {
    title: 'Iniciar HUD Salkim Oculto (,hide)',
    whatItDoes:
      'Adiciona o sufixo ,hide ao PROTON_HUD para carregar toda a telemetria em segundo plano, mantendo o HUD invisível ao abrir o jogo.',
    flag: 'PROTON_HUD=<nível>,hide',
    whenToUse: 'Ative quando quiser manter o atalho Ctrl+Shift+O pronto para inspeções rápidas sem poluir a tela durante a jogatina.',
  },
  protonHudGraphs: {
    title: 'Gráficos de Frametime e Latência no HUD',
    whatItDoes:
      'Adiciona gráficos em tempo real ao HUD nativo do Salkim para analisar estabilidade de quadros (frame pacing) e latência da fila de renderização.',
    flag: 'PROTON_HUD=<nível>,fps.graph,latency.queue.graph,latency.display.graph',
    whenToUse: 'Útil durante ajustes finos de FPS, VRR e baixa latência para identificar micro-stuttering e gargalos de fila.',
  },
  protonUseOptiscaler: {
    title: 'OptiScaler Automático (Injeção de FSR 4 / Frame Gen)',
    whatItDoes:
      'Baixa, instala e mantém o OptiScaler atualizado automaticamente no prefixo do jogo. Ideal para jogos que possuem apenas DLSS ou XeSS nativos, permitindo converter o sinal para FSR 4 na sua placa AMD. Evite em jogos online com Anti-Cheat.',
    flag: 'PROTON_USE_OPTISCALER=1 | nightly',
    whenToUse: 'Use em jogos single-player que só oferecem DLSS/XeSS e não possuem FSR 3.1/4 nativo.',
    warning: 'ALERTA DE ANTI-CHEAT: Evite ativar em jogos online competitivos ou com Anti-Cheat ativo (EAC, BattlEye, Vanguard, etc.).',
  },
  protonDxvkLowLatency: {
    title: 'Baixa Latência Estendida DXVK',
    whatItDoes:
      'Habilita controles avançados de redução de fila de quadros no DXVK e libera métricas extras de latência de renderização e jitter.',
    flag: 'PROTON_DXVK_LOWLATENCY=1',
    whenToUse: 'Recomendado em jogos DirectX 9/10/11 via DXVK quando você busca menor tempo de resposta e análise de jitter no PROTON_HUD.',
  },
  waylandPrimaryMonitor: {
    title: 'Forçar Monitor Principal no Wayland',
    whatItDoes:
      'Define manualmente em qual saída de vídeo o jogo deve abrir em tela cheia caso você use múltiplos monitores no Wayland e o jogo abra na tela errada.',
    flag: 'WAYLANDDRV_PRIMARY_MONITOR=<saída> (ex: DP-1, DP-2, HDMI-A-1)',
    whenToUse: 'Use em setups multi-monitor no Wayland quando o jogo abre em um monitor secundário.',
  },
  disableWayland: {
    title: 'Desativar Wayland Nativo (Voltar para XWayland)',
    whatItDoes:
      'O Proton-Salkim usa Wayland nativo por padrão. Ative esta opção apenas se algum jogo antigo ou launcher apresentar bugs de cursor preso, escala ou janela preta no Wayland.',
    flag: 'PROTON_ENABLE_WAYLAND=0',
    whenToUse: 'Solução de compatibilidade para launchers ou títulos antigos que quebram sob o driver Wine Wayland nativo.',
    warning: 'Incompatível com "Ativar Wayland Nativo" da seção GE-Proton/Oficial; ativar esta opção desmarca a outra automaticamente.',
  },
  disablePipewire: {
    title: 'Desativar Áudio PipeWire Nativo',
    whatItDoes:
      'Força o áudio do Wine a usar o caminho legado PulseAudio/ALSA. Útil apenas se algum jogo específico apresentar chiados ou falha de som no driver PipeWire padrão.',
    flag: 'PROTON_USE_PIPEWIRE=0',
    whenToUse: 'Ative somente para contornar estalos, distorção ou ausência de som no PipeWire nativo do Proton-Salkim.',
  },

  // Seção B: Proton Oficial / GE-Proton & Compatibilidade Geral
  protonFsr4Upgrade: {
    title: 'Upgrade FSR 4 (GE-Proton)',
    whatItDoes:
      'Variável específica para o GE-Proton (não necessária no Salkim) que ativa a atualização das DLLs do FSR 3.1 para o FSR 4 em placas AMD compatíveis.',
    flag: 'PROTON_FSR4_UPGRADE=1',
    whenToUse: 'Ative ao rodar jogos com FSR 3.1 usando GE-Proton em GPUs AMD RDNA 4.',
    warning: 'Exige GPU AMD compatível com FSR 4 (RDNA 4) e versão recente do GE-Proton.',
  },
  protonMlfgUpgrade: {
    title: 'Upgrade Frame Generation MLFG (GE-Proton)',
    whatItDoes:
      'Variável específica para o GE-Proton que ativa o upgrade do gerador de quadros baseado em Machine Learning.',
    flag: 'PROTON_MLFG_UPGRADE=1',
    whenToUse: 'Combine com GE-Proton recente em GPUs suportadas para atualizar o módulo de Frame Generation via ML.',
  },
  enableWayland: {
    title: 'Ativar Wayland Nativo (GE-Proton / Experimental)',
    whatItDoes:
      'Habilita o driver Wayland experimental no GE-Proton ou Proton Experimental para rodar fora do XWayland e liberar HDR nativo.',
    flag: 'PROTON_ENABLE_WAYLAND=1',
    whenToUse: 'Use no GE-Proton ou Proton Experimental quando quiser Wayland nativo, menor latência de composição ou HDR sem Gamescope.',
    warning: 'Alguns launchers ou jogos com DRM/Anti-Cheat antigos podem ter problemas de foco/cursor no driver Wayland experimental.',
  },
  enableHdr: {
    title: 'Habilitar HDR no Wayland',
    whatItDoes:
      'Expõe o suporte a HDR do compositor Wayland para o jogo (requer que o monitor e o desktop estejam com HDR ativado).',
    flag: 'PROTON_ENABLE_HDR=1',
    whenToUse: 'Ative junto ao driver Wayland nativo (ou Gamescope com HDR) em monitores HDR calibrados no desktop.',
  },
  useNtsync: {
    title: 'Sincronização NTSync',
    whatItDoes:
      'Utiliza a primitiva de sincronização NTSync do kernel Linux moderno, reduzindo overhead de CPU e melhorando o frametime em jogos pesados.',
    flag: 'PROTON_USE_NTSYNC=1',
    whenToUse: 'Recomendado no Fedora com kernel recente (6.14+) e módulo ntsync ativo para jogos limitados por CPU.',
  },
  noEsync: {
    title: 'Desativar Esync (Troubleshooting)',
    whatItDoes:
      'Opções de diagnóstico para jogos muito antigos que travam ou apresentam física acelerada devido às sincronizações modernas do Wine.',
    flag: 'PROTON_NO_ESYNC=1',
    whenToUse: 'Use apenas para diagnosticar ou contornar travamentos, deadlocks ou física quebrada em jogos clássicos.',
  },
  noFsync: {
    title: 'Desativar Fsync (Troubleshooting)',
    whatItDoes:
      'Opções de diagnóstico para jogos muito antigos que travam ou apresentam física acelerada devido às sincronizações modernas do Wine.',
    flag: 'PROTON_NO_FSYNC=1',
    whenToUse: 'Use apenas em troubleshooting de jogos antigos que falham ou dessincronizam com futex/fsync.',
  },
  protonLog: {
    title: 'Gerar Log de Diagnóstico do Proton',
    whatItDoes:
      'Salva um arquivo de log detalhado (steam-<ID>.log) na sua pasta pessoal (/home) com informações de erro, carregamento de DLLs e drivers. Desative após diagnosticar.',
    flag: 'PROTON_LOG=1',
    whenToUse: 'Ative temporariamente quando um jogo não abrir ou fechar sozinho para investigar erros de DLL/Vulkan.',
    warning: 'Gera arquivos grandes em /home e pode causar leve impacto de I/O; desligue após investigar o problema.',
  },

  // Seção C: Utilitários de Performance e Monitoramento
  gamemode: {
    title: 'GameMode (gamemoderun)',
    whatItDoes:
      'Ativa o daemon Feral GameMode durante o jogo, ajustando o governador da CPU para desempenho máximo, prioridades de I/O e impedindo a suspensão da tela.',
    flag: 'gamemoderun',
    whenToUse: 'Útil na maioria dos jogos no Fedora desktop para garantir perfil de performance da CPU e evitar descanso de tela.',
  },
  mangohud: {
    title: 'MangoHud (mangohud)',
    whatItDoes:
      'Ativa a sobreposição externa MangoHud para monitorar FPS, frametime, uso de CPU/GPU e temperaturas. Evite usar junto com o PROTON_HUD para não duplicar informações.',
    flag: 'mangohud',
    whenToUse: 'Use quando preferir a estética/configuração personalizada do MangoHud ou fora do Proton-Salkim.',
    warning: 'Se PROTON_HUD também estiver ligado, dois HUDs aparecerão ao mesmo tempo na tela.',
  },
  dxvkFrameRate: {
    title: 'Limitar FPS via DXVK (DXVK_FRAME_RATE)',
    whatItDoes:
      'Limita a taxa de quadros diretamente na camada DXVK/VKD3D-Proton com excelente estabilidade de frametime. Útil para manter o FPS dentro da faixa do FreeSync/VRR.',
    flag: 'DXVK_FRAME_RATE=<número> (ex: 60, 120, 144, 175)',
    whenToUse: 'Ideal para travar o FPS ligeiramente abaixo do limite do monitor (ex: 175 em tela 180Hz) garantindo VRR estável e menor consumo.',
  },
  unlimitedShaderCache: {
    title: 'Cache de Shaders Sem Limite de Tamanho',
    whatItDoes:
      'Expande o limite de armazenamento de shaders compilados do Mesa para 12 GB, evitando que shaders antigos sejam apagados e causem engasgos (stuttering) novamente.',
    flag: '__GL_SHADER_DISK_CACHE_SKIP_CLEANUP=1 MESA_SHADER_CACHE_MAX_SIZE=12G',
    whenToUse: 'Altamente recomendado para usuários com vários jogos modernos instalados ou títulos pesados de mundo aberto.',
  },

  // Seção D: Gamescope (Micro-compositor Valve)
  gamescopeEnabled: {
    title: 'Ativar Gamescope',
    whatItDoes:
      'Executa o jogo dentro do micro-compositor Wayland da Valve. Permite fazer upscaling/downsampling de resolução, forçar tela cheia sem bordas e controlar taxa de atualização e VRR.',
    flag: 'gamescope [FLAGS_GAMESCOPE] -- %command%',
    whenToUse: 'Ative quando quiser isolar a janela do jogo, aplicar super-amostragem (ex: 1440p -> 1080p), forçar VRR/HDR ou prender o cursor.',
    warning: 'Requer o pacote gamescope instalado no Fedora (sudo dnf install gamescope).',
  },
  gamescopeInternalResolution: {
    title: 'Resolução Interna do Jogo (-w e -h)',
    whatItDoes:
      'Define a resolução que o jogo enxerga e renderiza internamente. Colocar um valor maior que o seu monitor (ex: 2560x1440 em tela 1080p) cria super-amostragem (downsampling), aumentando muito a nitidez com FSR 4.',
    flag: '-w <largura> -h <altura>',
    whenToUse: 'Use 2560x1440 para downsampling em monitores 1080p ou uma resolução menor (ex: 1080p) para fazer upscale via Gamescope (-F fsr) para 4K.',
  },
  gamescopeOutputResolution: {
    title: 'Resolução de Saída / Monitor (-W e -H)',
    whatItDoes:
      'Define a resolução real da janela ou do seu monitor onde a imagem final será exibida.',
    flag: '-W <largura> -H <altura>',
    whenToUse: 'Preencha com a resolução nativa do seu monitor (ex: 1920x1080) sempre que definir uma resolução interna diferente ou usar tela cheia.',
  },
  gamescopeRefreshRate: {
    title: 'Taxa de Atualização / Limite de Hz (-r)',
    whatItDoes:
      'Informa ao Gamescope e ao jogo a taxa de atualização máxima em Hz do seu monitor.',
    flag: '-r <valor> (ex: 60, 120, 144, 165, 180, 240)',
    whenToUse: 'Defina exatamente para a taxa máxima suportada pelo seu monitor (ex: 180 Hz) para evitar que o jogo trave em 60 Hz.',
  },
  gamescopeDisplayMode: {
    title: 'Modo de Exibição (-f / -b)',
    whatItDoes:
      '-f força o Gamescope a ocupar a tela inteira de forma exclusiva; -b cria uma janela sem bordas.',
    flag: '-f (Tela Cheia) | -b (Janela sem bordas) | Nenhum',
    whenToUse: 'Prefira -f (Tela Cheia) para menor latência e VRR confiável, ou -b quando alternar janelas frequentemente com Alt+Tab.',
  },
  gamescopeAdaptiveSync: {
    title: 'Adaptive Sync / FreeSync / VRR (--adaptive-sync)',
    whatItDoes:
      'Habilita taxa de atualização variável (FreeSync / G-Sync / VRR) dentro da sessão do Gamescope para eliminar screen tearing sem adicionar lag.',
    flag: '--adaptive-sync',
    whenToUse: 'Ative sempre que seu monitor e cabo DisplayPort/HDMI suportarem FreeSync/VRR.',
  },
  gamescopeImmediateFlips: {
    title: 'Immediate Flips / Baixa Latência (--immediate-flips)',
    whatItDoes:
      'Permite que o Gamescope envie quadros imediatamente para a tela (sem esperar o próximo ciclo de V-Sync quando necessário), reduzindo o input lag.',
    flag: '--immediate-flips',
    whenToUse: 'Recomendado em jogos de ação/competitivos ou em conjunto com VRR para minimizar o atraso de apresentação.',
  },
  gamescopeHdrEnabled: {
    title: 'HDR no Gamescope (--hdr-enabled)',
    whatItDoes:
      'Ativa o repasse de sinal HDR10 dentro do Gamescope (exige que o sistema operacional já esteja em modo HDR).',
    flag: '--hdr-enabled',
    whenToUse: 'Use em sessões Wayland com HDR ativo no KDE Plasma/GNOME para jogos que suportam HDR nativo ou DXVK HDR.',
  },
  gamescopeFilter: {
    title: 'Upscaling Integrado do Gamescope (-F)',
    whatItDoes:
      'Define o filtro espacial usado pelo Gamescope quando a resolução interna (-w/-h) é diferente da resolução do monitor (-W/-H).',
    flag: '-F <linear | nearest | fsr | nis>',
    whenToUse: 'Use fsr ou nis para upscaling mais nítido de resoluções menores, nearest para pixel art e linear para downsampling suave.',
  },
  gamescopeForceGrabCursor: {
    title: 'Forçar Captura de Mouse (--force-grab-cursor)',
    whatItDoes:
      'Impede que o cursor do mouse escape para outro monitor durante jogos em primeira ou terceira pessoa.',
    flag: '--force-grab-cursor',
    whenToUse: 'Essencial em setups com dois ou mais monitores caso o mouse saia da janela do jogo ao girar a câmera.',
  },

  // Extras
  extraArgs: {
    title: 'Argumentos Extras do Jogo (após %command%)',
    whatItDoes:
      'Preserva e anexa parâmetros passados diretamente para o executável do jogo após o token %command%, sem interferência dos wrappers ou variáveis de ambiente.',
    flag: '%command% <argumentos extras>',
    whenToUse: 'Use para flags próprias da engine do jogo (ex: -dx11, -dx12, +fps_max 0, -novid, -windowed).',
  },
  customPrefixArgs: {
    title: 'Argumentos de Prefixo Personalizados (antes do %command%)',
    whatItDoes:
      'Preserva variáveis de ambiente ou wrappers manuais que já existiam antes do %command% e não fazem parte dos controles visuais do plugin.',
    flag: '<variáveis/wrappers extras> ... %command%',
    whenToUse: 'Mantido automaticamente ao importar Launch Options existentes para não apagar ajustes manuais avançados.',
  },
};
