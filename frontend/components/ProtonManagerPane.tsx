import { Dropdown, Spinner } from '@steambrew/client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { getUiStrings } from '../domain/i18n';
import {
  asList,
  formatProtonBytes,
  formatReleaseDate,
  getProtonOperationStatus,
  hasAnyProtonUpdate,
  sortInstalledTools,
  type GeArchSetting,
  type ProtonFamily,
  type ProtonJob,
  type ProtonManagerState,
  type ProtonRelease,
  type SalkimVariantSetting,
} from '../domain/protonManager';
import type { UiLanguage } from '../domain/types';
import {
  acquireProtonManagerActivePoll,
  cancelProtonJob,
  fetchProtonReleases,
  getCachedProtonManagerError,
  getCachedProtonManagerState,
  installProtonLatest,
  installProtonRelease,
  removeProtonTool,
  restartSteamClient,
  subscribeProtonManagerState,
  triggerProtonReleasesRefresh,
  updateProtonManagerSettings,
} from '../services/protonManager';
import { ErrorIcon, RefreshIcon } from './Icons';

export interface ProtonManagerPaneProps {
  language: UiLanguage;
  parentWindow?: Window;
  closeModal?: () => void;
}

const INITIAL_RELEASES = 15;

function TwoStepRemoveButton({
  state,
  name,
  labels,
  onError,
}: {
  state: ProtonManagerState;
  name: string;
  labels: { remove: string; confirm: string; removing: string; queued: string };
  onError: (msg: string) => void;
}) {
  const [armed, setArmed] = useState(false);
  const removalStatus = getProtonOperationStatus(state, 'remove', name);

  useEffect(() => {
    setArmed(false);
  }, [name]);

  useEffect(() => {
    if (!armed) return undefined;
    const timer = setTimeout(() => setArmed(false), 4000);
    return () => clearTimeout(timer);
  }, [armed]);

  const handleClick = () => {
    if (!armed) {
      setArmed(true);
      return;
    }
    setArmed(false);
    void removeProtonTool(name).then((res) => {
      if (!res.ok && res.error) {
        onError(res.error);
      }
    });
  };

  return (
    <button
      type="button"
      className={`plm-pm-btn ${armed ? 'plm-pm-btn--armed' : 'plm-pm-btn--danger'}`.trim()}
      disabled={Boolean(removalStatus)}
      onClick={handleClick}
    >
      {removalStatus === 'running'
        ? labels.removing
        : removalStatus === 'queued'
          ? labels.queued
          : armed
            ? labels.confirm
            : labels.remove}
    </button>
  );
}

function JobProgressBanner({
  job,
  strings,
  onError,
}: {
  job: ProtonJob;
  strings: ReturnType<typeof getUiStrings>['protonManager'];
  onError: (msg: string) => void;
}) {
  const downloading = job.stage === 'download';
  const determinate = downloading && job.total > 0;
  const stageText =
    job.stage === 'download'
      ? job.total > 0
        ? strings.stages.download(formatProtonBytes(job.downloaded), formatProtonBytes(job.total))
        : strings.stages.downloadUnknown(formatProtonBytes(job.downloaded))
      : strings.stages[job.stage] ?? job.stage;
  const pct = determinate ? Math.min(100, (job.downloaded / job.total) * 100) : 0;
  const canCancel =
    job.kind === 'install' &&
    (job.stage === 'pending' || job.stage === 'download' || job.stage === 'verify');

  return (
    <div>
      <div className="plm-pm-job-head">
        <span className="plm-pm-job-title">
          {job.kind === 'remove'
            ? strings.jobLabelRemove(job.target)
            : strings.jobLabelInstall(job.target)}
        </span>
        <span className="plm-pm-job-meta">{stageText}</span>
      </div>
      <div className="plm-pm-progress-row" style={{ marginTop: 6 }}>
        <div className="plm-pm-progress-track">
          <div
            className={`plm-pm-progress-fill ${determinate ? '' : 'plm-pm-progress-fill--indeterminate'}`.trim()}
            style={determinate ? { width: `${pct}%` } : undefined}
          />
        </div>
        {canCancel && (
          <button
            type="button"
            className="plm-pm-btn"
            onClick={() => {
              void cancelProtonJob(job.target, { kind: job.kind, queued: false }).then((res) => {
                if (!res.ok && res.error) onError(res.error);
              });
            }}
          >
            {strings.cancelBtn}
          </button>
        )}
      </div>
    </div>
  );
}

export function ProtonManagerPane({
  language,
  parentWindow,
  closeModal,
}: ProtonManagerPaneProps) {
  const paneRef = useRef<HTMLDivElement | null>(null);
  const mountedRef = useRef(true);
  const [state, setState] = useState<ProtonManagerState | null>(() =>
    getCachedProtonManagerState(),
  );
  const [backendError, setBackendError] = useState<string | null>(() =>
    getCachedProtonManagerError(),
  );
  const [activeFamily, setActiveFamily] = useState<ProtonFamily>('salkim');
  const [releasesByFamily, setReleasesByFamily] = useState<Record<ProtonFamily, ProtonRelease[]>>({
    salkim: [],
    ge: [],
  });
  const [releaseQuery, setReleaseQuery] = useState('');
  const [showAllByFamily, setShowAllByFamily] = useState<Record<ProtonFamily, boolean>>({
    salkim: false,
    ge: false,
  });
  const [actionError, setActionError] = useState('');
  const [restarting, setRestarting] = useState(false);

  const strings = useMemo(() => getUiStrings(language).protonManager, [language]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    const releasePoll = acquireProtonManagerActivePoll();
    const unsubscribe = subscribeProtonManagerState((nextState, nextError) => {
      setState(nextState);
      setBackendError(nextError);
    });
    return () => {
      unsubscribe();
      releasePoll();
    };
  }, []);

  useEffect(() => {
    void triggerProtonReleasesRefresh(activeFamily, false);
  }, [activeFamily]);

  const salkimRev = state?.families?.salkim?.releasesRevision ?? 0;
  const geRev = state?.families?.ge?.releasesRevision ?? 0;

  useEffect(() => {
    if (!state?.ok) return;
    let cancelled = false;
    void fetchProtonReleases('salkim').then((res) => {
      if (!cancelled && res.ok) {
        setReleasesByFamily((prev) => ({ ...prev, salkim: res.releases }));
      }
    });
    return () => {
      cancelled = true;
    };
  }, [state?.ok, salkimRev]);

  useEffect(() => {
    if (!state?.ok) return;
    let cancelled = false;
    void fetchProtonReleases('ge').then((res) => {
      if (!cancelled && res.ok) {
        setReleasesByFamily((prev) => ({ ...prev, ge: res.releases }));
      }
    });
    return () => {
      cancelled = true;
    };
  }, [state?.ok, geRev]);

  const salkimVariantOptions = useMemo(
    () => [
      { data: 'x86_64_v3' as SalkimVariantSetting, label: strings.salkimVariants.x86_64_v3 },
      { data: 'x86_64' as SalkimVariantSetting, label: strings.salkimVariants.x86_64 },
      { data: 'x86_64_wow64' as SalkimVariantSetting, label: strings.salkimVariants.x86_64_wow64 },
    ],
    [strings.salkimVariants],
  );

  const geArchOptions = useMemo(
    () => [
      {
        data: 'auto' as GeArchSetting,
        label: strings.geArchAuto(state?.detectedArch || 'x86_64'),
      },
      { data: 'x86_64' as GeArchSetting, label: strings.geArchX86 },
      { data: 'aarch64' as GeArchSetting, label: strings.geArchArm },
    ],
    [strings.geArchAuto, strings.geArchX86, strings.geArchArm, state?.detectedArch],
  );

  if (!state && backendError) {
    return (
      <div className="plm-pm-pane">
        <div className="plm-category-header">
          <h3 className="plm-category-title">{strings.title}</h3>
          <p className="plm-category-sub">{strings.subtitle}</p>
        </div>
        <div className="plm-banner plm-banner--error">
          <ErrorIcon className="plm-banner-icon" />
          <span className="plm-banner-text">
            {strings.backendErrorTitle}: {backendError}
          </span>
        </div>
      </div>
    );
  }

  if (!state) {
    return (
      <div className="plm-loading-state">
        <Spinner className="plm-modal-spinner" />
        <span>{strings.loadingState}</span>
      </div>
    );
  }

  const familyState = state.families[activeFamily];
  const installedTools = sortInstalledTools(familyState.installed);
  const allFamilyReleases = releasesByFamily[activeFamily];
  const normalizedQuery = releaseQuery.trim().toLowerCase();
  const filteredReleases = normalizedQuery
    ? allFamilyReleases.filter((rel) => rel.tag.toLowerCase().includes(normalizedQuery))
    : allFamilyReleases;
  const showAll = showAllByFamily[activeFamily];
  const visibleReleases =
    showAll || normalizedQuery ? filteredReleases : filteredReleases.slice(0, INITIAL_RELEASES);

  const installedTagsForVariant = new Set(
    installedTools
      .filter((tool) => tool.variant === familyState.variant && tool.tag)
      .map((tool) => tool.tag as string),
  );

  const latestInstalled = familyState.latestInstalled;
  const newestTag = familyState.latest?.tag ?? null;
  const latestOp = getProtonOperationStatus(state, 'install', familyState.latestName);
  const updatable = latestInstalled !== null && familyState.latestUpdateAvailable;
  const currentContents = latestInstalled || strings.unknownTag;

  const variantChanged =
    Boolean(familyState.latestInstalledVariant) &&
    familyState.latestInstalledVariant !== familyState.variant;
  let latestStatusText: string;
  if (latestInstalled === null) {
    latestStatusText = strings.statusNotInstalled;
  } else if (updatable && newestTag) {
    const newestLabel = variantChanged ? `${newestTag} (${familyState.variant})` : newestTag;
    const currentLabel = variantChanged
      ? `${currentContents} (${familyState.latestInstalledVariant})`
      : currentContents;
    latestStatusText = strings.statusUpdateAvailable(newestLabel, currentLabel);
  } else if (latestInstalled && newestTag) {
    latestStatusText = strings.statusUpToDate(latestInstalled);
  } else if (latestInstalled) {
    latestStatusText = strings.statusContains(latestInstalled);
  } else {
    latestStatusText = strings.statusInstalledUnknown;
  }

  const latestBtnLabel =
    latestOp === 'running'
      ? strings.installingBtn
      : latestOp === 'queued'
        ? strings.queuedBtn
        : latestInstalled === null
          ? strings.installBtn
          : updatable
            ? strings.updateBtn
            : strings.upToDateBtn;

  const autoUpdateEnabled =
    activeFamily === 'ge'
      ? state.settings.autoUpdateGeLatest
      : state.settings.autoUpdateSalkimLatest;

  const queue = asList(state.queue);
  const showStatusBar = Boolean(state.job || queue.length > 0 || state.restartRequired);
  const removeLabels = {
    remove: strings.removeBtn,
    confirm: strings.confirmRemoveBtn,
    removing: strings.removingBtn,
    queued: strings.queuedBtn,
  };

  const countFamilyTotal = (fam: ProtonFamily) => {
    const f = state.families[fam];
    return (
      (f.latestInstalled !== null ? 1 : 0) +
      (f.previousInstalled !== null ? 1 : 0) +
      asList(f.installed).length
    );
  };

  const getReleaseButtonLabel = (rel: ProtonRelease) => {
    const op = getProtonOperationStatus(state, 'install', rel.tag);
    if (op === 'running') return strings.installingBtn;
    if (op === 'queued') return strings.queuedBtn;
    if (installedTagsForVariant.has(rel.tag)) return strings.installedBtn;
    if (rel.size <= 0) return strings.noBuildBtn;
    return strings.installBtn;
  };

  const handleToggleAutoUpdate = () => {
    setActionError('');
    const patch =
      activeFamily === 'ge'
        ? { autoUpdateGeLatest: !state.settings.autoUpdateGeLatest }
        : { autoUpdateSalkimLatest: !state.settings.autoUpdateSalkimLatest };
    void updateProtonManagerSettings(patch).then((res) => {
      if (!res.ok && res.error) setActionError(res.error);
    });
  };

  const handleRefresh = () => {
    setActionError('');
    void triggerProtonReleasesRefresh(activeFamily, true).then((res) => {
      if (!res.ok && res.error) setActionError(res.error);
    });
  };

  const handleInstallLatest = () => {
    setActionError('');
    void installProtonLatest(activeFamily).then((res) => {
      if (!res.ok && res.error) setActionError(res.error);
    });
  };

  const handleInstallRelease = (tag: string) => {
    setActionError('');
    void installProtonRelease(activeFamily, tag).then((res) => {
      if (!res.ok && res.error) setActionError(res.error);
    });
  };

  const handleRestartSteam = () => {
    setActionError('');
    setRestarting(true);
    const targetWindow = paneRef.current?.ownerDocument?.defaultView ?? undefined;
    void restartSteamClient({ targetWindow, parentWindow }).then((res) => {
      if (!mountedRef.current) return;
      setRestarting(false);
      if (res.ok) {
        closeModal?.();
        return;
      }
      if (res.reason === 'unavailable') {
        setActionError(strings.restartUnavailableError);
      } else if (res.reason === 'blocked') {
        setActionError(strings.restartBlockedError);
      } else if (res.reason === 'no_response') {
        setActionError(strings.restartNoResponseError);
      } else {
        setActionError(strings.restartFailedError(res.error || 'unknown error'));
      }
    });
  };

  return (
    <div ref={paneRef} className="plm-pm-pane">
      <div className="plm-category-header">
        <h3 className="plm-category-title">{strings.title}</h3>
        <p className="plm-category-sub">{strings.subtitle}</p>
      </div>

      {showStatusBar && (
        <div className="plm-pm-status-bar">
          {state.job && (
            <JobProgressBanner job={state.job} strings={strings} onError={setActionError} />
          )}
          {queue.map((item) => (
            <div key={`${item.kind}-${item.target}`} className="plm-pm-job-head">
              <div>
                <div className="plm-pm-job-title">{item.target}</div>
                <div className="plm-pm-job-meta">
                  {item.kind === 'remove' ? strings.queuedRemoveDesc : strings.queuedInstallDesc}
                </div>
              </div>
              <button
                type="button"
                className="plm-pm-btn"
                onClick={() => {
                  void cancelProtonJob(item.target, { kind: item.kind, queued: true }).then((res) => {
                    if (!res.ok && res.error) setActionError(res.error);
                  });
                }}
              >
                {strings.cancelBtn}
              </button>
            </div>
          ))}
          {state.restartRequired && (
            <div className="plm-pm-restart-row">
              <div className="plm-pm-restart-text">
                <span className="plm-pm-restart-title">{strings.restartTitle}</span>
                <span className="plm-pm-restart-desc">{strings.restartDesc}</span>
              </div>
              <button
                type="button"
                className="plm-pm-btn plm-pm-btn--primary"
                disabled={Boolean(state.job || queue.length > 0 || restarting)}
                onClick={handleRestartSteam}
              >
                {restarting ? strings.restartingBtn : strings.restartBtn}
              </button>
            </div>
          )}
        </div>
      )}

      {(actionError || backendError) && (
        <div className="plm-banner plm-banner--error">
          <ErrorIcon className="plm-banner-icon" />
          <span className="plm-banner-text">{actionError || backendError}</span>
          {actionError && (
            <button
              type="button"
              className="plm-banner-close"
              onClick={() => setActionError('')}
            >
              ×
            </button>
          )}
        </div>
      )}

      <div className="plm-pm-toolbar">
        <div className="plm-pm-family-bar" role="tablist">
          {(['salkim', 'ge'] as ProtonFamily[]).map((fam) => {
            const count = countFamilyTotal(fam);
            const hasUpdate = state.families[fam].latestUpdateAvailable;
            return (
              <button
                key={fam}
                type="button"
                role="tab"
                aria-selected={activeFamily === fam}
                className="plm-pm-family-tab"
                data-active={activeFamily === fam ? 'true' : 'false'}
                onClick={() => {
                  setActiveFamily(fam);
                  setReleaseQuery('');
                  setActionError('');
                }}
              >
                <span>{fam === 'salkim' ? strings.familySalkim : strings.familyGe}</span>
                <span className="plm-pm-badge">{count}</span>
                {hasUpdate && <span className="plm-pm-dot" />}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          className="plm-pm-btn"
          disabled={familyState.releasesLoading}
          onClick={handleRefresh}
        >
          <RefreshIcon className="plm-ghost-btn-icon" />
          <span>{familyState.releasesLoading ? strings.refreshingList : strings.refreshList}</span>
        </button>
      </div>

      {/* Always up to date (max 2 versions: latest + previous) */}
      <div className="plm-pm-section">
        <div className="plm-pm-section-head">
          <h4 className="plm-pm-section-title">
            {strings.alwaysUpdatedTitle(familyState.latestName)}
          </h4>
          {hasAnyProtonUpdate(state) && familyState.latestUpdateAvailable && (
            <span className="plm-pm-badge plm-pm-badge--ok">{strings.updateBtn}</span>
          )}
        </div>

        <div className="plm-pm-latest-box">
          <div className="plm-pm-latest-row">
            <div className="plm-pm-row-info">
              <div className="plm-pm-row-title">{latestStatusText}</div>
              <div className="plm-pm-row-sub">{strings.alwaysUpdatedDesc}</div>
            </div>
            <div className="plm-pm-row-actions">
              <button
                type="button"
                className={`plm-pm-btn ${latestInstalled === null || updatable ? 'plm-pm-btn--primary' : ''}`.trim()}
                disabled={
                  Boolean(latestOp) || !newestTag || (latestInstalled !== null && !updatable)
                }
                onClick={handleInstallLatest}
              >
                {latestBtnLabel}
              </button>
              {latestInstalled !== null && (
                <TwoStepRemoveButton
                  key={familyState.latestName}
                  state={state}
                  name={familyState.latestName}
                  labels={removeLabels}
                  onError={setActionError}
                />
              )}
            </div>
          </div>

          <div className="plm-pm-latest-row">
            <div className="plm-pm-row-info">
              <div className="plm-pm-row-title">
                {strings.previousSlotTitle(familyState.previousName)}
              </div>
              <div className="plm-pm-row-sub">
                {familyState.previousInstalled !== null
                  ? strings.previousSlotContains(
                      familyState.previousInstalled || strings.unknownTag,
                      familyState.previousInstalledVariant || '',
                    )
                  : strings.previousSlotEmpty}
              </div>
            </div>
            {familyState.previousInstalled !== null && (
              <div className="plm-pm-row-actions">
                <TwoStepRemoveButton
                  key={familyState.previousName}
                  state={state}
                  name={familyState.previousName}
                  labels={removeLabels}
                  onError={setActionError}
                />
              </div>
            )}
          </div>

          <div className="plm-pm-latest-row">
            <div className="plm-pm-row-info">
              <div className="plm-pm-row-title">{strings.autoUpdateLabel}</div>
              <div className="plm-pm-row-sub">{strings.autoUpdateDesc}</div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={autoUpdateEnabled}
              className="plm-pm-toggle"
              data-checked={autoUpdateEnabled ? 'true' : 'false'}
              onClick={handleToggleAutoUpdate}
            />
          </div>

          <div className="plm-pm-latest-row">
            <div className="plm-pm-row-info">
              <div className="plm-pm-row-title">
                {activeFamily === 'salkim' ? strings.variantLabel : strings.archLabel}
              </div>
              <div className="plm-pm-row-path">
                {strings.installLocationLabel}: {state.compatDir}
              </div>
            </div>
            <div className="plm-pm-dropdown-wrap">
              {activeFamily === 'salkim' ? (
                <Dropdown
                  rgOptions={salkimVariantOptions}
                  selectedOption={state.settings.salkimVariant}
                  onChange={(opt) => {
                    setActionError('');
                    void updateProtonManagerSettings({
                      salkimVariant: opt.data as SalkimVariantSetting,
                    }).then((res) => {
                      if (!res.ok && res.error) setActionError(res.error);
                    });
                  }}
                />
              ) : (
                <Dropdown
                  rgOptions={geArchOptions}
                  selectedOption={state.settings.geArch}
                  onChange={(opt) => {
                    setActionError('');
                    void updateProtonManagerSettings({
                      geArch: opt.data as GeArchSetting,
                    }).then((res) => {
                      if (!res.ok && res.error) setActionError(res.error);
                    });
                  }}
                />
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Installed numbered builds */}
      <div className="plm-pm-section">
        <div className="plm-pm-section-head">
          <h4 className="plm-pm-section-title">
            {strings.installedSectionTitle(installedTools.length)}
          </h4>
        </div>

        <div className="plm-pm-latest-box">
          {installedTools.length === 0 ? (
            <div className="plm-pm-empty">{strings.installedEmpty}</div>
          ) : (
            installedTools.map((tool) => (
              <div key={tool.name} className="plm-pm-row">
                <div className="plm-pm-row-info">
                  <div className="plm-pm-row-title">
                    <span>{tool.name}</span>
                    {tool.variant && <span className="plm-pm-badge">{tool.variant}</span>}
                  </div>
                  {tool.tag && tool.tag !== tool.name && (
                    <div className="plm-pm-row-sub">{tool.tag}</div>
                  )}
                </div>
                <div className="plm-pm-row-actions">
                  <TwoStepRemoveButton
                    state={state}
                    name={tool.name}
                    labels={removeLabels}
                    onError={setActionError}
                  />
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Available GitHub releases */}
      <div className="plm-pm-section">
        <div className="plm-pm-section-head">
          <h4 className="plm-pm-section-title">
            {strings.availableSectionTitle(allFamilyReleases.length)}
          </h4>
          <span className="plm-pm-section-desc">{strings.availableDesc}</span>
        </div>

        {familyState.releasesError && (
          <div className="plm-banner plm-banner--error">
            <ErrorIcon className="plm-banner-icon" />
            <span className="plm-banner-text">{familyState.releasesError}</span>
          </div>
        )}

        <input
          type="text"
          className="plm-pm-search"
          value={releaseQuery}
          placeholder={strings.searchPlaceholder}
          aria-label={strings.searchPlaceholder}
          onChange={(e) => setReleaseQuery(e.target.value)}
        />

        <div className="plm-pm-latest-box">
          {familyState.releasesLoading && allFamilyReleases.length === 0 ? (
            <div className="plm-pm-empty">{strings.loadingReleases}</div>
          ) : visibleReleases.length === 0 ? (
            <div className="plm-pm-empty">
              {normalizedQuery
                ? strings.noReleasesMatch(releaseQuery.trim())
                : strings.noReleasesAvailable}
            </div>
          ) : (
            visibleReleases.map((rel) => {
              const btnLabel = getReleaseButtonLabel(rel);
              const metaParts = [
                formatReleaseDate(rel.publishedAt, language),
                rel.size > 0 ? formatProtonBytes(rel.size) : null,
              ].filter(Boolean);
              return (
                <div key={rel.tag} className="plm-pm-row">
                  <div className="plm-pm-row-info">
                    <div className="plm-pm-row-title">
                      <span>{rel.tag}</span>
                      {rel.prerelease && (
                        <span className="plm-pm-badge plm-pm-badge--warn">
                          {strings.prereleaseBadge}
                        </span>
                      )}
                      {rel.size > 0 && !rel.verified && (
                        <span className="plm-pm-badge plm-pm-badge--warn">
                          {strings.noChecksumBadge}
                        </span>
                      )}
                    </div>
                    <div className="plm-pm-row-sub">{metaParts.join(' · ')}</div>
                  </div>
                  <div className="plm-pm-row-actions">
                    <button
                      type="button"
                      className={`plm-pm-btn ${btnLabel === strings.installBtn ? 'plm-pm-btn--primary' : ''}`.trim()}
                      disabled={btnLabel !== strings.installBtn}
                      onClick={() => handleInstallRelease(rel.tag)}
                    >
                      {btnLabel}
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {!showAll && !normalizedQuery && filteredReleases.length > INITIAL_RELEASES && (
          <div className="plm-pm-more-row">
            <button
              type="button"
              className="plm-pm-btn"
              onClick={() =>
                setShowAllByFamily((prev) => ({ ...prev, [activeFamily]: true }))
              }
            >
              {strings.showAllBtn(filteredReleases.length - INITIAL_RELEASES)}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
