import type { ApplicationReference, TestDefinition, TestResult, TestRun, VerificationSummary } from '../types';
import { formatTimestamp } from '../utilities/format';
import { useTestingCentre } from './context';
import { ActionButton, Heading, TestStatusBadge } from './primitives';

interface Props {
  application: ApplicationReference;
  definitions: TestDefinition[];
  run?: TestRun;
  results: Map<string, TestResult>;
  summary: VerificationSummary;
}

export function TestingReport({ application, definitions, run, results, summary }: Props) {
  const { labels, permissions, callbacks } = useTestingCentre();
  return (
    <section className="pbtc-card pbtc-report" aria-label="Testing report">
      <Heading offset={1}>Testing report: {application.name}</Heading>
      <p>
        Application {application.id} · working copy {application.workingCopyId} · revision {application.revision}
      </p>
      <p>{run ? `Run ${run.id} (revision ${run.applicationRevision}) · started ${formatTimestamp(run.startedAt) ?? 'unknown'}` : 'No run'}</p>
      <p className="pbtc-verdict">{labels.overall[summary.overall]}</p>
      <p>{summary.migrationCompletionVerified ? labels.migrationConfirmed : labels.migrationNotConfirmed}</p>
      <div className="pbtc-table-wrap">
        <table className="pbtc-table">
          <thead>
            <tr>
              <th scope="col">Test</th>
              <th scope="col">Category</th>
              <th scope="col">Status</th>
              <th scope="col">Source</th>
              <th scope="col">Actual result</th>
            </tr>
          </thead>
          <tbody>
            {definitions.map((d) => {
              const r = results.get(d.id);
              return (
                <tr key={d.id}>
                  <th scope="row">{d.title}</th>
                  <td>{labels.category[d.category]}</td>
                  <td>
                    <TestStatusBadge status={r?.status ?? 'not_tested'} />
                  </td>
                  <td>
                    {r?.source === 'manual'
                      ? `${labels.sourceManual}${r.manualVerification ? ` by ${r.manualVerification.verifiedBy}` : ''}`
                      : r
                        ? labels.sourceAutomated
                        : '—'}
                  </td>
                  <td>{r?.actualResult ?? '—'}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="pbtc-actions pbtc-noprint">
        <ActionButton actionKey="print" label={labels.printReport} permitted={permissions.canPrintReport} handler={callbacks.onPrintReport} />
      </div>
    </section>
  );
}
