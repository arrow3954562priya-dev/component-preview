import { useState } from 'react';
import type { ApplicationReference, TestDefinition, TestRun } from '../types';
import { formatTimestamp } from '../utilities/format';
import { computeVerificationSummary, indexResults } from '../utilities/summary';
import { useTestingCentre } from './context';
import { Heading, SourceTag, TestStatusBadge } from './primitives';

interface Props {
  history: TestRun[];
  definitions: TestDefinition[];
  application: ApplicationReference;
}

export function TestHistory({ history, definitions, application }: Props) {
  const { labels, callbacks, actions } = useTestingCentre();
  const [selected, setSelected] = useState<string | undefined>();
  if (history.length === 0) return <p className="pbtc-card">No earlier runs.</p>;
  const run = history.find((r) => r.id === selected);
  const select = (id: string) => {
    setSelected(id);
    if (callbacks.onSelectHistoryRun) actions.trigger(`history-${id}`, () => callbacks.onSelectHistoryRun!({ runId: id }));
  };
  return (
    <div className="pbtc-card">
      <Heading offset={1}>Earlier runs</Heading>
      <p className="pbtc-muted">Earlier results describe the revision they ran against. They never verify a later change.</p>
      <ul className="pbtc-rows">
        {history.map((r) => {
          const s = computeVerificationSummary(definitions, r, application);
          return (
            <li key={r.id} className="pbtc-row">
              <button type="button" className="pbtc-btn pbtc-btn--link" aria-pressed={selected === r.id} onClick={() => select(r.id)}>
                {formatTimestamp(r.startedAt) ?? r.id} · revision {r.applicationRevision}
              </button>
              <span className="pbtc-muted">
                {s.revisionMatches ? labels.overall[s.overall] : `Earlier revision: ${labels.overall.revision_mismatch}`}
              </span>
            </li>
          );
        })}
      </ul>
      {run && (
        <div className="pbtc-history-detail" aria-live="polite">
          <Heading offset={2}>Run {run.id}</Heading>
          <p className="pbtc-muted">
            Application {run.applicationId} · working copy {run.workingCopyId} · revision {run.applicationRevision}
          </p>
          <ul className="pbtc-rows">
            {definitions.map((d) => {
              const res = indexResults(run.results).get(d.id);
              return (
                <li key={d.id} className="pbtc-row__head">
                  <TestStatusBadge status={res?.status ?? 'not_tested'} /> {d.title} <SourceTag source={res?.source} />
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
