import type { TestDefinition, TestExecutionState } from '../types';
import { resolvePercent } from '../utilities/format';
import { useTestingCentre } from './context';

export function TestProgress({ state, definitions }: { state?: TestExecutionState; definitions: TestDefinition[] }) {
  const { labels } = useTestingCentre();
  if (!state || (state.phase !== 'running' && state.phase !== 'cancelling')) return null;
  const p = state.progress;
  const percent = resolvePercent(p);
  const current = p?.currentTestId ? definitions.find((d) => d.id === p.currentTestId)?.title ?? p.currentTestId : undefined;
  const hasInfo = percent !== undefined || p?.completed !== undefined || current || p?.message;
  return (
    <div className="pbtc-card pbtc-progress">
      {state.phase === 'cancelling' && <p>Cancellation requested. Waiting for the host to stop the run.</p>}
      {!hasInfo && <p className="pbtc-muted">{labels.progressUnavailable}</p>}
      {percent !== undefined && (
        <div
          className="pbtc-progress__bar"
          role="progressbar"
          aria-label="Test progress"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percent}
        >
          <span style={{ width: `${percent}%` }} />
        </div>
      )}
      {p?.completed !== undefined && p.total !== undefined && (
        <p>
          {p.completed} of {p.total} tests finished{percent !== undefined ? ` (${percent}%)` : ''}
        </p>
      )}
      {current && <p>Now checking: {current}</p>}
      {p?.message && <p className="pbtc-muted">{p.message}</p>}
    </div>
  );
}
