import { TEST_STATUSES, type VerificationSummary } from '../types';
import { useTestingCentre } from './context';
import { Heading, TestStatusBadge } from './primitives';

export function TestSummary({ summary }: { summary: VerificationSummary }) {
  const { labels, idBase } = useTestingCentre();
  const headingId = `${idBase}-summary`;
  return (
    <section className="pbtc-card" aria-labelledby={headingId} data-overall={summary.overall}>
      <Heading offset={1} id={headingId}>
        Summary
      </Heading>
      <p className={`pbtc-verdict ${summary.isVerified ? 'pbtc-verdict--ok' : 'pbtc-verdict--no'}`} data-testid="pbtc-verdict">
        {labels.overall[summary.overall]}
      </p>
      <p className="pbtc-muted">
        {summary.applicable} applicable of {summary.total} tests
        {summary.manualPassed > 0 && ` · ${summary.automatedPassed} automated passes, ${summary.manualPassed} manual passes`}
        {summary.missingResults > 0 && ` · ${summary.missingResults} without a result`}
      </p>
      <p className={`pbtc-migration ${summary.migrationCompletionVerified ? 'pbtc-migration--ok' : ''}`}>
        {summary.migrationCompletionVerified ? labels.migrationConfirmed : labels.migrationNotConfirmed}
      </p>
      <ul className="pbtc-counts">
        {TEST_STATUSES.filter((s) => summary.counts[s] > 0).map((s) => (
          <li key={s}>
            <TestStatusBadge status={s} /> <strong data-count={s}>{summary.counts[s]}</strong>
          </li>
        ))}
      </ul>
    </section>
  );
}
