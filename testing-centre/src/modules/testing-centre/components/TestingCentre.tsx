import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import type { TestingCentreCallbacks, TestingCentreProps } from '../types';
import { deriveDependencyInsights } from '../utilities/dependencies';
import { safeIdPart } from '../utilities/format';
import { mergeLabels } from '../utilities/labels';
import { computeVerificationSummary, indexResults, runMatchesApplication, toRunTarget } from '../utilities/summary';
import { TestingCentreProvider, useAsyncActions, type TestingCentreContextValue } from './context';
import { ActionButton, Heading } from './primitives';
import { TestChecklist } from './TestChecklist';
import { TestHistory } from './TestHistory';
import { TestingReport } from './TestingReport';
import { TestProgress } from './TestProgress';
import { TestSummary } from './TestSummary';

type Tab = 'checklist' | 'history' | 'report';
const TABS: Tab[] = ['checklist', 'history', 'report'];

export function TestingCentre(props: TestingCentreProps) {
  const { application, definitions, currentRun, history = [], permissions = {}, headingLevel = 2, className } = props;
  const callbacks: TestingCentreCallbacks = props;
  const idBase = `pbtc-${safeIdPart(useId())}`;
  const labels = useMemo(() => mergeLabels(props.labels), [props.labels]);
  const actions = useAsyncActions();
  const [tab, setTab] = useState<Tab>('checklist');
  const tabRefs = useRef<Record<Tab, HTMLButtonElement | null>>({ checklist: null, history: null, report: null });

  const summary = useMemo(
    () => computeVerificationSummary(definitions, currentRun, application, props.migrationCompletionVerified),
    [definitions, currentRun, application, props.migrationCompletionVerified],
  );
  const results = useMemo(() => indexResults(currentRun?.results), [currentRun]);
  const insights = useMemo(() => deriveDependencyInsights(definitions, currentRun?.results), [definitions, currentRun]);
  const target = toRunTarget(application);
  const revisionMatches = runMatchesApplication(currentRun, application);
  const phase = currentRun?.executionState.phase ?? 'idle';

  const [announcement, setAnnouncement] = useState('');
  useEffect(() => {
    setAnnouncement(labels.overall[summary.overall]);
  }, [summary.overall, labels]);

  const ctx: TestingCentreContextValue = {
    labels,
    permissions,
    callbacks,
    idBase,
    headingLevel,
    target,
    runId: currentRun?.id,
    revisionMatches,
    actions,
  };

  const onTabKey = (e: KeyboardEvent) => {
    const i = TABS.indexOf(tab);
    const next = e.key === 'ArrowRight' ? TABS[(i + 1) % 3] : e.key === 'ArrowLeft' ? TABS[(i + 2) % 3] : undefined;
    if (next) {
      e.preventDefault();
      setTab(next);
      tabRefs.current[next]?.focus();
    }
  };
  const tabLabel: Record<Tab, string> = { checklist: labels.tabChecklist, history: labels.tabHistory, report: labels.tabReport };
  const runId = currentRun?.id ?? '';
  const cb = callbacks;

  return (
    <TestingCentreProvider value={ctx}>
      <div className={`pbtc-root${className ? ` ${className}` : ''}`} data-pbtc-instance={idBase}>
        <header className="pbtc-header">
          <Heading>{labels.title}</Heading>
          <p className="pbtc-app">
            {application.name}
            {application.version ? ` ${application.version}` : ''}
            <span className="pbtc-muted"> · revision {application.revision} · working copy {application.workingCopyId}</span>
          </p>
        </header>

        {currentRun && !revisionMatches && (
          <div className="pbtc-notice pbtc-notice--warn" role="note">
            These results were recorded for revision {currentRun.applicationRevision} (working copy {currentRun.workingCopyId}). The
            current application has not been verified. Run the tests again to check it.
          </div>
        )}
        {phase === 'interrupted' && (
          <div className="pbtc-notice pbtc-notice--warn" role="note">
            The test run was interrupted{currentRun?.executionState.interruptionReason ? `: ${currentRun.executionState.interruptionReason}` : '.'}{' '}
            Results so far are kept as they were reported.
          </div>
        )}

        <div className="pbtc-actions pbtc-noprint">
          {phase !== 'running' && phase !== 'cancelling' && (
            <ActionButton actionKey="run" label={labels.runTests} permitted={permissions.canRun} handler={cb.onRunTests && (() => cb.onRunTests!(target))} variant="primary" />
          )}
          {phase === 'running' && revisionMatches && (
            <ActionButton actionKey="cancel" label={labels.cancelRun} permitted={permissions.canCancel} handler={cb.onCancel && (() => cb.onCancel!({ ...target, runId }))} />
          )}
          {phase === 'interrupted' && currentRun?.executionState.canResume === true && revisionMatches && (
            <ActionButton actionKey="resume" label={labels.resumeRun} permitted={permissions.canResume} handler={cb.onResume && (() => cb.onResume!({ ...target, runId }))} variant="primary" />
          )}
        </div>

        <div className="pbtc-sr-only" role="status" aria-live="polite" aria-atomic="true">
          {announcement}
        </div>

        <div className="pbtc-layout">
          <div className="pbtc-layout__side">
            <TestSummary summary={summary} />
            <TestProgress state={currentRun?.executionState} definitions={definitions} />
          </div>
          <div className="pbtc-layout__main">
            <div role="tablist" aria-label="Testing Centre views" className="pbtc-tabs pbtc-noprint" onKeyDown={onTabKey}>
              {TABS.map((t) => (
                <button
                  key={t}
                  ref={(el) => {
                    tabRefs.current[t] = el;
                  }}
                  type="button"
                  role="tab"
                  id={`${idBase}-tab-${t}`}
                  aria-controls={`${idBase}-panel-${t}`}
                  aria-selected={tab === t}
                  tabIndex={tab === t ? 0 : -1}
                  className="pbtc-tab"
                  onClick={() => setTab(t)}
                >
                  {tabLabel[t]}
                </button>
              ))}
            </div>
            {TABS.map((t) => (
              <div key={t} role="tabpanel" id={`${idBase}-panel-${t}`} aria-labelledby={`${idBase}-tab-${t}`} tabIndex={0} hidden={tab !== t}>
                {tab === t && t === 'checklist' && <TestChecklist definitions={definitions} results={results} insights={insights} />}
                {tab === t && t === 'history' && <TestHistory history={history} definitions={definitions} application={application} />}
                {tab === t && t === 'report' && (
                  <TestingReport application={application} definitions={definitions} run={currentRun} results={results} summary={summary} />
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </TestingCentreProvider>
  );
}
