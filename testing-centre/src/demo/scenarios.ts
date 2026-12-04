import type { ApplicationReference, TestDefinition, TestResult, TestRun, TestStatus } from '../modules/testing-centre';

export const DEMO_APP: ApplicationReference = {
  id: 'app-fernway',
  workingCopyId: 'wc-01',
  revision: 'r42',
  name: 'Fernway Budget Book',
  version: '2.3',
};

const def = (id: string, category: TestDefinition['category'], title: string, deps: string[] = []): TestDefinition => ({
  id,
  category,
  title,
  description: `Checks: ${title.toLowerCase()}.`,
  expectedResult: 'The check completes without errors.',
  dependencies: deps.map((testId) => ({ testId })),
  supportsAutomation: true,
});

export const DEMO_DEFINITIONS: TestDefinition[] = [
  def('runtime', 'runtime_compatibility', 'Runtime version is supported'),
  def('deps', 'dependency_installation', 'Dependencies installed', ['runtime']),
  def('backend', 'backend_startup', 'Backend starts', ['deps']),
  def('frontend', 'frontend_rendering', 'Main window renders', ['deps']),
  def('api', 'api_connectivity', 'Frontend reaches the backend', ['backend', 'frontend']),
  def('db', 'database_identity', 'Uses the expected database', ['backend']),
  def('auth', 'authentication', 'Sign-in works', ['api']),
  def('budget', 'business_functionality', 'Create a budget entry', ['auth', 'db']),
  def('persist', 'data_persistence', 'Entries survive a reload', ['budget']),
  def('restart', 'restart_recovery', 'App recovers after restart', ['persist']),
];

const env = [
  { label: 'Operating system', value: 'Windows 11 (simulated)' },
  { label: 'Runtime', value: 'Node 20.11 (simulated)' },
];

const res = (testId: string, status: TestStatus, extra: Partial<TestResult> = {}): TestResult => ({
  testId,
  status,
  source: 'automated',
  environment: env,
  startedAt: '2026-12-01T09:00:00Z',
  durationMs: 1200,
  actualResult: status === 'passed' ? 'Completed as expected.' : undefined,
  ...extra,
});

const run = (id: string, results: TestResult[], phase: TestRun['executionState']['phase'], extra: Partial<TestRun> = {}): TestRun => ({
  id,
  applicationId: DEMO_APP.id,
  workingCopyId: DEMO_APP.workingCopyId,
  applicationRevision: DEMO_APP.revision,
  startedAt: '2026-12-01T09:00:00Z',
  trigger: 'user',
  results,
  executionState: { phase },
  ...extra,
});

const allPassed = DEMO_DEFINITIONS.map((d) => res(d.id, 'passed'));
const ids = DEMO_DEFINITIONS.map((d) => d.id);

export interface Scenario {
  key: string;
  name: string;
  run?: TestRun;
  history: TestRun[];
  definitions: TestDefinition[];
}

export const SCENARIOS: Scenario[] = [
  { key: 'untested', name: '1. Not tested yet', run: undefined, history: [], definitions: DEMO_DEFINITIONS },
  {
    key: 'running',
    name: '2. Run in progress',
    definitions: DEMO_DEFINITIONS,
    history: [],
    run: run(
      'run-2',
      ids.map((id, i) => res(id, i < 4 ? 'passed' : i === 4 ? 'running' : 'queued')),
      'running',
      { executionState: { phase: 'running', progress: { completed: 4, total: 10, currentTestId: 'api' } } },
    ),
  },
  { key: 'passed', name: '3. All passed (automated)', definitions: DEMO_DEFINITIONS, history: [], run: run('run-3', allPassed, 'completed') },
  {
    key: 'failed',
    name: '4. Failure with blocked dependents',
    definitions: DEMO_DEFINITIONS,
    history: [],
    run: run(
      'run-4',
      ids.map((id, i) =>
        i < 6
          ? res(id, 'passed')
          : id === 'auth'
            ? res(id, 'failed', {
                actualResult: 'The sign-in screen returned to the start page after submitting valid details.',
                failureExplanation: 'Sign-in did not complete. The cause is not yet known.',
                recommendedNextAction: 'Choose Diagnose to collect more information.',
                evidence: [{ id: 'e1', label: 'Sign-in log (redacted)', kind: 'log', content: 'POST /login -> 302\n<script>alert(1)</script> [shown as text]\ntoken=[REDACTED]' }],
              })
            : res(id, 'blocked', { blockedBy: ['auth'] }),
      ),
      'completed',
    ),
  },
  {
    key: 'interrupted',
    name: '5. Interrupted run',
    definitions: DEMO_DEFINITIONS,
    history: [],
    run: run(
      'run-5',
      ids.map((id, i) => (i < 3 ? res(id, 'passed') : i === 3 ? res(id, 'interrupted') : res(id, 'not_tested'))),
      'interrupted',
      { executionState: { phase: 'interrupted', canResume: true, interruptionReason: 'the computer went to sleep' } },
    ),
  },
  {
    key: 'manual',
    name: '6. Manual verification needed',
    definitions: DEMO_DEFINITIONS,
    history: [],
    run: run('run-6', ids.map((id) => (id === 'restart' ? res(id, 'manual_verification_required', { actualResult: undefined }) : res(id, 'passed'))), 'completed'),
  },
  {
    key: 'cancelled',
    name: '7. Cancelled run',
    definitions: DEMO_DEFINITIONS,
    history: [],
    run: run('run-7', ids.map((id, i) => (i < 2 ? res(id, 'passed') : res(id, 'cancelled'))), 'cancelled'),
  },
  {
    key: 'security',
    name: '8. Blocked by Windows security',
    definitions: DEMO_DEFINITIONS,
    history: [],
    run: run(
      'run-8',
      ids.map((id) =>
        id === 'runtime'
          ? res(id, 'passed')
          : id === 'deps'
            ? res(id, 'failed', {
                actualResult: 'Windows security prevented a downloaded module from running.',
                failureExplanation:
                  'Windows blocked a component. Do not turn off your protection. Ask your administrator, or use a signed or allowed version of the module.',
              })
            : res(id, 'blocked'),
      ),
      'completed',
    ),
  },
  {
    key: 'stale',
    name: '9. Results from an earlier revision',
    definitions: DEMO_DEFINITIONS,
    run: run('run-9', allPassed, 'completed', { applicationRevision: 'r41' }),
    history: [run('run-9', allPassed, 'completed', { applicationRevision: 'r41' }), run('run-8b', allPassed, 'completed', { applicationRevision: 'r40', startedAt: '2026-11-20T10:00:00Z' })],
  },
  { key: 'empty', name: '10. Empty test suite', definitions: [], history: [], run: run('run-10', [], 'completed') },
];
