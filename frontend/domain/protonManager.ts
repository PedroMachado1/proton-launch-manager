import type { UiLanguage } from './types';

export type ProtonFamily = 'salkim' | 'ge';

export type GeArchSetting = 'auto' | 'x86_64' | 'aarch64';

export type SalkimVariantSetting = 'x86_64_v3' | 'x86_64' | 'x86_64_wow64';

export interface ProtonManagerSettings {
  autoUpdateGeLatest: boolean;
  autoUpdateSalkimLatest: boolean;
  geArch: GeArchSetting;
  salkimVariant: SalkimVariantSetting;
}

export interface ProtonRelease {
  tag: string;
  publishedAt: string;
  size: number;
  verified: boolean;
  prerelease: boolean;
}

export interface ProtonInstalledTool {
  name: string;
  toolName: string;
  family: ProtonFamily;
  tag: string | null;
  variant: string;
  role: 'versioned' | 'latest' | 'previous';
}

export interface ProtonFamilyState {
  family: ProtonFamily;
  variant: string;
  latestName: string;
  previousName: string;
  latest: ProtonRelease | null;
  latestInstalled: string | null;
  latestInstalledVariant: string | null;
  latestUpdateAvailable: boolean;
  previousInstalled: string | null;
  previousInstalledVariant: string | null;
  installed: ProtonInstalledTool[];
  releasesRevision: number;
  releasesLoading: boolean;
  releasesError: string | null;
}

export interface ProtonJob {
  kind: 'install' | 'remove';
  family: ProtonFamily;
  target: string;
  tag: string | null;
  stage: 'pending' | 'download' | 'verify' | 'extract' | 'install' | 'remove';
  downloaded: number;
  total: number;
}

export interface ProtonQueuedJob {
  kind: 'install' | 'remove';
  family: ProtonFamily;
  target: string;
  tag: string | null;
}

export interface ProtonJobResult {
  id: number;
  family: ProtonFamily;
  kind: 'install' | 'remove';
  target: string;
  ok: boolean;
  message: string;
}

export interface ProtonManagerState {
  ok: boolean;
  compatDir: string;
  detectedArch: string;
  settings: ProtonManagerSettings;
  families: {
    salkim: ProtonFamilyState;
    ge: ProtonFamilyState;
  };
  job: ProtonJob | null;
  queue: ProtonQueuedJob[];
  lastResult: ProtonJobResult | null;
  restartRequired: boolean;
  error?: string;
}

export interface ProtonReleasesResponse {
  ok: boolean;
  family: ProtonFamily;
  revision: number;
  loading: boolean;
  error: string | null;
  releases: ProtonRelease[];
}

export interface ProtonActionResponse {
  ok: boolean;
  error?: string;
  started?: boolean;
  cancelled?: boolean;
  settings?: ProtonManagerSettings;
}

export function asList<T>(value: T[] | null | undefined | Record<string, never>): T[] {
  return Array.isArray(value) ? value : [];
}

export function formatProtonBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 MB';
  if (bytes >= 1e9) return `${(bytes / 1e9).toFixed(1)} GB`;
  return `${Math.max(1, Math.round(bytes / 1e6))} MB`;
}

export function formatReleaseDate(iso: string, lang: UiLanguage = 'en'): string {
  if (!iso) return lang === 'pt-BR' ? 'Data desconhecida' : 'Unknown date';
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  return parsed.toLocaleDateString(lang === 'pt-BR' ? 'pt-BR' : 'en-US');
}

export function getProtonOperationStatus(
  state: ProtonManagerState | null | undefined,
  kind: 'install' | 'remove',
  target: string,
): 'running' | 'queued' | undefined {
  if (!state) return undefined;
  if (state.job?.kind === kind && state.job.target === target) return 'running';
  return asList(state.queue).some((item) => item.kind === kind && item.target === target)
    ? 'queued'
    : undefined;
}

export function sortInstalledTools(
  tools: ProtonInstalledTool[] | null | undefined,
): ProtonInstalledTool[] {
  return [...asList(tools)].sort((a, b) =>
    b.name.localeCompare(a.name, undefined, { numeric: true }),
  );
}

export function hasAnyProtonUpdate(state: ProtonManagerState | null | undefined): boolean {
  if (!state?.ok || !state.families) return false;
  return Boolean(
    state.families.salkim?.latestUpdateAvailable || state.families.ge?.latestUpdateAvailable,
  );
}

export function countManagedProtons(state: ProtonManagerState | null | undefined): {
  ge: number;
  salkim: number;
  total: number;
} {
  if (!state?.ok || !state.families) return { ge: 0, salkim: 0, total: 0 };
  const countFamily = (fam: ProtonFamilyState | undefined): number => {
    if (!fam) return 0;
    const latest = fam.latestInstalled !== null && fam.latestInstalled !== undefined ? 1 : 0;
    const prev = fam.previousInstalled !== null && fam.previousInstalled !== undefined ? 1 : 0;
    return latest + prev + asList(fam.installed).length;
  };
  const salkim = countFamily(state.families.salkim);
  const ge = countFamily(state.families.ge);
  return { ge, salkim, total: salkim + ge };
}
