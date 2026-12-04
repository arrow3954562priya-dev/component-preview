import type { DependencyInsight, TestDefinition, TestResult } from '../types';
import { formatDuration, formatTimestamp, safeIdPart } from '../utilities/format';
import { useTestingCentre } from './context';
import { Disclosure } from './primitives';

interface Props {
  definition: TestDefinition;
  result?: TestResult;
  insight?: DependencyInsight;
}

export function TestResultDetails({ definition, result, insight }: Props) {
  const { labels, idBase } = useTestingCentre();
  const rows: [string, string | undefined][] = [
    ['What is checked', definition.description],
    ['Expected result', definition.expectedResult],
    ['Actual result', result?.actualResult ?? (result ? undefined : 'No result yet')],
    ['Started', formatTimestamp(result?.startedAt)],
    ['Finished', formatTimestamp(result?.finishedAt)],
    ['Duration', formatDuration(result?.durationMs)],
    ['Recommended next action', result?.recommendedNextAction],
  ];
  const base = `${idBase}-${safeIdPart(definition.id)}`;
  return (
    <div className="pbtc-details">
      <dl>
        {rows
          .filter(([, v]) => v)
          .map(([k, v]) => (
            <div key={k} className="pbtc-details__row">
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        <div className="pbtc-details__row">
          <dt>Result source</dt>
          <dd>{result ? (result.source === 'manual' ? labels.sourceManual : labels.sourceAutomated) : '—'}</dd>
        </div>
      </dl>
      {insight && insight.unmet.length > 0 && (
        <div className="pbtc-deps">
          <p>This check depends on:</p>
          <ul>
            {insight.unmet.map((d) => (
              <li key={d.testId}>
                {d.title ?? d.testId} — currently{' '}
                {d.status === 'unknown_test' ? 'not defined' : labels.status[d.status].toLowerCase()}
                {d.reason ? ` (${d.reason})` : ''}
              </li>
            ))}
          </ul>
        </div>
      )}
      {result?.environment && result.environment.length > 0 && (
        <Disclosure id={`${base}-env`} summary="Environment">
          <dl>
            {result.environment.map((e, i) => (
              <div key={`${e.label}-${i}`} className="pbtc-details__row">
                <dt>{e.label}</dt>
                <dd>{e.value}</dd>
              </div>
            ))}
          </dl>
        </Disclosure>
      )}
      {result?.evidence && result.evidence.length > 0 && (
        <Disclosure id={`${base}-evidence`} summary={`Evidence (${result.evidence.length})`}>
          {result.evidence.map((ev) => (
            <figure key={ev.id} className="pbtc-evidence">
              <figcaption>
                {ev.label} · {ev.kind === 'screenshot_ref' ? 'Screenshot reference (not loaded)' : ev.kind}
              </figcaption>
              <pre>{ev.content}</pre>
            </figure>
          ))}
        </Disclosure>
      )}
    </div>
  );
}
