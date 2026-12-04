import { useState } from 'react';
import type { ManualOutcome, TestDefinition, TestResult } from '../types';
import { formatTimestamp, safeIdPart } from '../utilities/format';
import { useTestingCentre } from './context';

const OUTCOMES: { value: ManualOutcome; label: string }[] = [
  { value: 'passed', label: 'It works as expected' },
  { value: 'failed', label: 'It does not work' },
  { value: 'not_applicable', label: 'Not applicable to this application' },
];

export function ManualVerificationPanel({ definition, result }: { definition: TestDefinition; result?: TestResult }) {
  const { labels, permissions, callbacks, target, runId, revisionMatches, idBase, actions } = useTestingCentre();
  const [outcome, setOutcome] = useState<ManualOutcome | ''>('');
  const [notes, setNotes] = useState('');
  const base = `${idBase}-manual-${safeIdPart(definition.id)}`;
  const actionKey = `record-${safeIdPart(definition.id)}`;
  const record = result?.manualVerification;
  const canRecord =
    result?.status === 'manual_verification_required' &&
    permissions.canRecordManualVerification === true &&
    !!callbacks.onRecordManualVerification &&
    !!runId &&
    revisionMatches;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!outcome || !runId || !callbacks.onRecordManualVerification) return;
    const trimmed = notes.trim();
    const request = { ...target, runId, testId: definition.id, outcome, ...(trimmed ? { notes: trimmed } : {}) };
    actions.trigger(actionKey, () => callbacks.onRecordManualVerification!(request));
  };

  return (
    <div className="pbtc-manual">
      {record && (
        <p className="pbtc-manual__record" data-testid="pbtc-manual-record">
          {labels.sourceManual}: recorded by {record.verifiedBy} on {formatTimestamp(record.recordedAt)} —{' '}
          {OUTCOMES.find((o) => o.value === record.outcome)?.label}
          {record.notes ? `. Notes: ${record.notes}` : ''}
        </p>
      )}
      {canRecord && (
        <form onSubmit={submit} aria-labelledby={`${base}-legend`}>
          <fieldset>
            <legend id={`${base}-legend`}>Record a manual result for “{definition.title}”</legend>
            {OUTCOMES.map((o) => (
              <label key={o.value} className="pbtc-radio">
                <input
                  type="radio"
                  name={`${base}-outcome`}
                  value={o.value}
                  checked={outcome === o.value}
                  onChange={() => setOutcome(o.value)}
                />
                {o.label}
              </label>
            ))}
            <label htmlFor={`${base}-notes`} className="pbtc-label">
              Notes (optional)
            </label>
            <textarea id={`${base}-notes`} value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} />
            <button type="submit" className="pbtc-btn pbtc-btn--primary" disabled={!outcome || !!actions.pending[actionKey]}>
              {actions.pending[actionKey] ? labels.requestPending : labels.recordManual}
            </button>
            {actions.errors[actionKey] && (
              <span role="alert" className="pbtc-action__error">
                {labels.requestFailed}
              </span>
            )}
          </fieldset>
        </form>
      )}
    </div>
  );
}
