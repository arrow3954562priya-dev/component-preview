import { useState } from 'react';
import { TestingCentre, type ManualVerificationRecordRequest, type TestRun } from '../modules/testing-centre';
import { DEMO_APP, SCENARIOS } from './scenarios';

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function DemoApp() {
  const [key, setKey] = useState(SCENARIOS[0].key);
  const [runs, setRuns] = useState<Record<string, TestRun | undefined>>({});
  const [log, setLog] = useState<string[]>([]);
  const scenario = SCENARIOS.find((s) => s.key === key)!;
  const run = key in runs ? runs[key] : scenario.run;
  const note = (msg: string) => setLog((l) => [`Simulated: ${msg}`, ...l].slice(0, 6));

  const recordManual = async (r: ManualVerificationRecordRequest) => {
    await wait(400);
    if (!run) return;
    // Parent assigns identity and timestamp.
    const results = run.results.map((x) =>
      x.testId === r.testId
        ? { ...x, status: r.outcome, source: 'manual' as const, manualVerification: { outcome: r.outcome, notes: r.notes, verifiedBy: 'Demo user', recordedAt: new Date().toISOString() } }
        : x,
    );
    setRuns((m) => ({ ...m, [key]: { ...run, results } }));
    note(`manual result "${r.outcome}" recorded for ${r.testId}`);
  };

  return (
    <div style={{ maxWidth: 1280, margin: '0 auto', padding: 16, fontFamily: 'Segoe UI, system-ui, sans-serif' }}>
      <p role="note" style={{ background: '#142846', color: '#fff', padding: '8px 16px', borderRadius: 8 }}>
        Simulated demonstration data. Nothing is executed; actions only change this page.
      </p>
      <label htmlFor="demo-scenario" style={{ fontWeight: 600, marginRight: 8 }}>
        Scenario
      </label>
      <select id="demo-scenario" value={key} onChange={(e) => setKey(e.target.value)} style={{ minHeight: 44, fontSize: 16 }}>
        {SCENARIOS.map((s) => (
          <option key={s.key} value={s.key}>
            {s.name}
          </option>
        ))}
      </select>
      <ul aria-label="Simulated callback log" style={{ fontSize: 14, color: '#5b6474' }}>
        {log.map((l, i) => (
          <li key={i}>{l}</li>
        ))}
      </ul>
      <TestingCentre
        application={DEMO_APP}
        definitions={scenario.definitions}
        currentRun={run}
        history={scenario.history}
        permissions={{
          canRun: true,
          canRetry: true,
          canDiagnose: true,
          canCancel: true,
          canResume: true,
          canViewTechnicalDetails: true,
          canMarkForManualVerification: true,
          canRecordManualVerification: true,
          canPrintReport: true,
        }}
        onRunTests={() => note('run requested')}
        onRetry={(r) => note(`retry requested for ${r.testIds.join(', ')}`)}
        onDiagnose={async (r) => {
          await wait(400);
          note(`diagnosis requested for ${r.testId}`);
        }}
        onCancel={() => note('cancel requested')}
        onResume={() => note('resume requested')}
        onViewTechnicalDetails={async () => {
          await wait(300);
          throw new Error('Simulated failure');
        }}
        onMarkForManualVerification={(r) => note(`marked ${r.testId} for manual verification`)}
        onRecordManualVerification={recordManual}
        onPrintReport={() => window.print()}
      />
    </div>
  );
}
