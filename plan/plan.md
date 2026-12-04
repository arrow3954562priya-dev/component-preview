# PB-TestingCentre-Module — Plan

A standalone, reusable Application Testing Centre frontend module (React 19 + TypeScript) that shows and manages verification results for a local-first Windows application ownership platform.
The parent application owns all state, execution, persistence and security. A separate demonstration shell shows the module with labelled, simulated scenarios.

## Who it's for
- **End users of the host platform** (often beginners): they check whether an application they own is actually working, in plain language.
- **Developers of the host platform**: they embed the module with typed props and callbacks, and connect it to real test execution later.

## Core features and experience

### Component architecture (`src/modules/testing-centre/`)
```
testing-centre/
  components/
    TestingCentre/            main container, composes everything below
    TestSummary/              counts by status
    TestProgress/             shows only the progress values it is given
    TestChecklist/            categories → tests, expandable rows
    TestStatusBadge/          icon + text label + screen-reader text (shared)
    TestResultDetails/        what / expected / actual / time / duration / evidence / env / next action / dependencies
    FailureDiagnosticCard/    beginner explanation + Diagnose / Retry / Technical details / Mark manual
    TestHistory/              previous runs, select one to inspect it
    ManualVerificationPanel/  records a manual result through a parent callback
    TestingReport/            consolidated, print-friendly report
    Disclosure/               shared accessible expand/collapse (collapsed by default)
  types/        public contracts (no transport details)
  utilities/    pure functions: summary counts, dependency blocking, status labels, timestamp/duration formatting, success guard
  styles/       testing-centre.css: scoped under .pbtc-root, tokens as --pbtc-* variables
  tests/        component + utility tests
  index.ts      public exports
  README.md     integration guide
```
Demonstration shell lives in `src/demo/` and imports only from `src/modules/testing-centre/index.ts`. Nothing in the module imports from the shell.

### Public TypeScript contracts (summary)
```ts
type TestStatus = 'not_tested' | 'queued' | 'running' | 'passed' | 'failed' | 'blocked'
  | 'cancelled' | 'interrupted' | 'not_applicable' | 'manual_verification_required';

type TestCategory = 'runtime_compatibility' | 'dependency_installation' | 'backend_startup'
  | 'frontend_rendering' | 'api_connectivity' | 'database_identity' | 'authentication'
  | 'business_functionality' | 'data_persistence' | 'restart_recovery';

interface ApplicationReference { id: string; name: string; version?: string; description?: string }

interface TestDependency { testId: string; requiredStatus: 'passed'; reason?: string }

interface TestDefinition {
  id: string; category: TestCategory; title: string; description: string;
  expectedResult: string; dependencies: TestDependency[]; supportsAutomation: boolean;
}

interface TestEvidence { id: string; label: string; content: string; redacted: true; kind: 'log' | 'output' | 'screenshot_ref' | 'note' }

interface TestEnvironmentInfo { label: string; value: string }[]   // e.g. OS, runtime version

interface ManualVerification {
  testId: string; outcome: 'passed' | 'failed' | 'not_applicable';
  verifiedBy: string; recordedAt: string; notes?: string;
}

interface TestResult {
  testId: string; status: TestStatus; source: 'automated' | 'manual';
  actualResult?: string; startedAt?: string; finishedAt?: string; durationMs?: number;
  evidence: TestEvidence[]; environment: TestEnvironmentInfo[];
  failureExplanation?: string; recommendedNextAction?: string;
  blockedBy?: string[]; manualVerification?: ManualVerification;
}

interface TestProgressInfo { completed?: number; total?: number; percent?: number; currentTestId?: string; message?: string }

interface TestExecutionState {
  phase: 'idle' | 'running' | 'cancelling' | 'interrupted' | 'completed';
  progress?: TestProgressInfo; canResume: boolean; interruptionReason?: string;
}

interface TestRun {
  id: string; startedAt: string; finishedAt?: string; trigger: 'user' | 'scheduled' | 'resume';
  results: TestResult[]; executionState: TestExecutionState;
}

interface VerificationSummary {
  counts: Record<TestStatus, number>; total: number; applicable: number;
  allApplicableAutomatedPassed: boolean;
  migrationCompletionVerified: boolean;   // only ever set by the parent
}

interface DiagnosticRequest   { runId: string; testId: string; requestedAt: string }
interface RetryRequest        { runId: string; testIds: string[]; includeDependents: boolean; requestedAt: string }
interface CancellationRequest { runId: string; reason?: string; requestedAt: string }
interface ResumeRequest       { runId: string; fromTestId?: string; requestedAt: string }

interface TestingCentreCallbacks {
  onRunTests?(): void;
  onRetry?(r: RetryRequest): void;
  onDiagnose?(r: DiagnosticRequest): void;
  onCancel?(r: CancellationRequest): void;
  onResume?(r: ResumeRequest): void;
  onViewTechnicalDetails?(testId: string): void;
  onMarkForManualVerification?(testId: string): void;
  onRecordManualVerification?(v: ManualVerification): void;
  onSelectHistoryRun?(runId: string): void;
  onPrintReport?(): void;
}

interface TestingCentreProps extends TestingCentreCallbacks {
  application: ApplicationReference;
  definitions: TestDefinition[];
  currentRun?: TestRun;
  history?: TestRun[];
  migrationCompletionVerified?: boolean;   // default false
  permissions?: { canRun?: boolean; canRetry?: boolean; canRecordManual?: boolean };
  labels?: Partial<Record<string, string>>; // optional text overrides
}
```
Callbacks may return `void` or `Promise<void>`; the module shows a pending state on the button while a promise is open and never changes results itself.

### Behaviour rules built into the module
- "Not tested" is shown as neutral grey, never as pass or fail, and is not counted as either.
- Green appears only for `passed`. Every status has an icon and a text label as well as a colour.
- A frontend rendering pass never implies migration success. The report says "Migration not confirmed" unless the parent passes `migrationCompletionVerified = true`.
- `allApplicableAutomatedPassed` is false whenever anything is not tested, queued, running, interrupted, or waiting for manual verification.
- Progress shows only the values supplied. With no values, it shows "Progress information not available" and no percentage.
- Manual and automated results are labelled differently ("Recorded manually by …" vs "Automated check") in the checklist, details and report.
- Technical details and evidence stay collapsed by default.
- No network calls, no endpoints, no localStorage or IndexedDB, no global store. Only local UI state (which rows are open, the manual form draft).

### Demonstration shell (`src/demo/`)
- A scenario picker with the 9 required scenarios for a fictional app, "Sprout Ledger" style (e.g. "Fernway Budget Book"), with a permanent "Simulated demonstration data" banner.
- Simulated callbacks (retry, cancel, resume, manual record) change demo state only and are labelled "Simulated".
- Scenario wording follows the rules: Windows security issues advise checking with an administrator or using a signed/allowed module, never disabling protection; unavailable dependencies advise checking where they are used first; failed sign-in shows the observed symptom and states the cause is not yet known.

### Tests
Component and utility tests for: all 10 statuses, summary counts, failed/blocked dependency chains, expandable details, manual verification, retry/diagnose/cancel/resume callbacks, interrupted runs, narrow-width rendering, live-region status announcements, and the misleading-success guard. A TypeScript type check (`tsc --noEmit`) runs as part of verification.

## User flow
1. The host app opens the Testing Centre for one application.
2. The user sees a summary ("6 passed, 1 failed, 2 blocked, 1 not tested") and the actual progress, if a run is active.
3. The user opens a failed or blocked item and reads a plain explanation, then chooses Diagnose, Retry, View technical details or Mark for manual verification. Each choice goes to the parent.
4. For checks that need a person, the user records a manual result with notes. It appears with a "Manual" label.
5. If a run was interrupted, a notice explains what happened and offers Resume, sent to the parent.
6. The user opens history to compare earlier runs, then opens or prints the report.

## UI/UX feel
- Calm, professional and beginner-friendly. Uses the supplied tokens: navy #142846 headings, blue #2563EB for the single recommended action, light #F4F6FA background, white 12–16px cards, Segoe UI.
- Large primary buttons (min 60px, 20–22px semibold) and 44px secondary buttons. Spacing of 8/16/24/32 and rem-based type so it scales with enlarged text.
- No gradients, decorative graphics or crowded dashboards. A single-column layout on mobile, with summary and checklist side by side on wide screens. No module-level global navigation; history and report use in-module tabs.
- Keyboard-first: visible focus ring, proper `aria-expanded` disclosures, semantic headings (with a configurable starting level so they fit the host page), a polite live region for status changes, and print styles for the report.

## Implementation phases
**Phase 1 — MVP (built now)**
All nine components plus the shared badge and disclosure, the public types, utilities and scoped styles, `index.ts`, a README integration guide with embedding examples, the demo shell with all 9 scenarios, the automated tests and the type check. At the end, a report covering components, interfaces, dependencies, test results, integration steps, limitations and the work left to connect real execution.

**Phase 2 — Host integration (later, in the parent platform)**
Wire the callbacks to the platform's real test runner and storage. Map the platform's permission model to `permissions`. Add the platform's own text and translations through `labels`.

**Phase 3 — Refinement (later)**
Run comparison between history entries, report export to PDF through the host, and extra categories if the platform needs them.

## Dependencies
- **Runtime (peer only):** `react` and `react-dom` ^19. The module has no other runtime dependencies. Icons are small inline SVGs.
- **Dev only (demo and tests):** `vite`, `@vitejs/plugin-react`, `typescript`, `@types/react`, `@types/react-dom`, `vitest`, `jsdom`, `@testing-library/react`, `@testing-library/user-event`, `@testing-library/jest-dom`.
- No Tailwind, no UI kit, no state library, no Emergent packages are used inside the module.

## Estimated credit consumption
- This is a medium-sized, frontend-only build: about 25–30 source files, 9 scenario data sets and about 10 test files, plus one automated test-and-fix pass.
- Expected cost is roughly the same as one standard MVP build session plus one testing cycle. The exact credit amount depends on your plan's rates and shows in your Emergent usage panel. It cannot be guaranteed in advance.
- There is no AI key usage, no paid services, no deployment and no ongoing cost. Each later change request adds a smaller incremental cost.

## Assumptions
- The workspace's existing frontend is a Create-React-App/JavaScript template. It will be replaced with a Vite + TypeScript setup so the demo really runs on Vite. The template backend stays unused and untouched.
- The module is delivered as a source folder (`src/modules/testing-centre/`) that you can copy or turn into a package later. No npm publishing.
- Fictional app name: "Fernway Budget Book". All data is synthetic.
- Timestamps are ISO-8601 strings supplied by the parent. They are shown in the user's local time format.
- Evidence arrives already redacted from the parent. The module labels it "Redacted" and never tries to un-redact it.
- `percent` progress is shown only if the parent supplies it, or if it supplies both `completed` and `total`. It is never estimated.
- Retry is offered on failed, blocked, cancelled and interrupted tests. Blocked tests show which dependency must pass first.
- Manual outcomes are limited to passed, failed and not applicable. "Requires manual verification" stays a status set by the parent.
- Printing uses the browser's print dialog through print-only CSS, with `onPrintReport` as an optional hook.
- English UI text only, with overridable labels.
- The demo shell is for local preview only and will not be published.
