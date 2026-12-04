# @pb/testing-centre — Application Testing Centre module

A standalone React 19 + TypeScript UI module for showing and managing verification results. Its only runtime dependencies are the peer dependencies `react` and `react-dom` (^19).

The module doesn't run tests, store data, call the network or use browser storage. It renders the data the parent passes in and sends typed requests back to the parent through callbacks.

## Install (source distribution)
Copy `src/modules/testing-centre/` into the host repository, or add it as a workspace package. It has its own `package.json`, which lists only the peer dependencies. The host bundler must handle TypeScript/TSX and a CSS import. `index.ts` imports `styles/testing-centre.css`.

```tsx
import { TestingCentre } from '@pb/testing-centre';

<TestingCentre
  application={{ id, workingCopyId, revision, name }}
  definitions={definitions}
  currentRun={run}
  history={runs}
  migrationCompletionVerified={hostConfirmedMigration}
  permissions={{ canRun: user.can('test.run'), canRetry: user.can('test.retry') }}
  onRunTests={(req) => runner.start(req)}
  onRetry={(req) => runner.retry(req)}
  onRecordManualVerification={(req) => api.recordManual({ ...req, verifiedBy: user.id, recordedAt: serverNow() })}
  headingLevel={2}
/>
```

## Contracts and responsibilities
| Concern | Owner |
| --- | --- |
| Test execution, persistence, authoritative results | Parent |
| Verifier identity, timestamps, permissions | Parent |
| Redaction of evidence | Parent |
| Migration completion (`migrationCompletionVerified`) | Parent (echoed only, never derived) |
| Displaying results, dependency explanations, requests | Module |

- **Permissions are denied by default.** A control appears only when its permission is `true` **and** its callback is supplied.
- **Callbacks** can return `void` or `Promise<void>`. While a promise is pending, the control shows a pending state. If the callback throws or the promise is rejected, the module shows "The request could not be completed. Test results have not changed." Results only change when the parent passes new props.
- **Run identity.** Every `TestRun` carries `applicationId`, `workingCopyId` and `applicationRevision`. All three must match `application.id`, `application.workingCopyId` and `application.revision`, or the summary is `revision_mismatch`. Run-specific actions (retry, diagnose, manual record, cancel, resume) are hidden in that case. History entries are always labelled with their revision.
- **Verification guard.** `computeVerificationSummary` returns `isVerified: true` only when all of these hold:
  - at least one applicable test exists;
  - the run matches the application exactly;
  - the run `phase` is `completed`;
  - every applicable definition has a result, and that result is `passed`;
  - every manual pass carries a parent-supplied `manualVerification` record with outcome `passed`.

  Failed, blocked, cancelled, interrupted, queued, running, not tested, missing and awaiting-manual results all prevent success. So do empty suites and all-not-applicable suites.
- **Manual and automated verification** are labelled separately in the checklist, details, history and report (`passed_with_manual` vs `passed_automated`). `onRecordManualVerification` receives a `ManualVerificationRecordRequest` with no identity or timestamp. The parent adds those and returns the authoritative `TestResult` with `source: 'manual'` and `manualVerification`.
- **Dependencies.** `deriveDependencyInsights` and `getDependents` are pure and explanatory. They never modify or replace parent results.
- **Evidence** is untrusted plain text. It is rendered inside `<pre>` through React text nodes. Raw HTML is never rendered. `screenshot_ref` evidence is shown as text and is never loaded.
- **Progress** is shown only from the values supplied. The percentage is never estimated.

## Multiple instances, CSS and accessibility
- All styles are scoped under `.pbtc-root` with `pbtc-` class names and `--pbtc-*` variables. There are no global selectors.
- Element IDs come from React `useId()`, so several instances can sit on the same page.
- The module uses semantic headings with a configurable `headingLevel` (2–4), `aria-expanded` disclosures and keyboard tabs (arrow keys). A polite live region announces changes to the overall status. All controls are at least 44px. The module includes print styles for the report.
- Text can be overridden through `labels` (partial, including `status`, `category` and `overall`).

## Public exports
`TestingCentre`, all types from `types/index.ts`, `TEST_STATUSES`, `TEST_CATEGORIES`, `computeVerificationSummary`, `runMatchesApplication`, `toRunTarget`, `indexResults`, `deriveDependencyInsights`, `getDependents`, `formatTimestamp`, `formatDuration`, `resolvePercent`, `DEFAULT_LABELS`, `mergeLabels`.

## Development (in this repository)
```
yarn install
yarn typecheck   # tsc --noEmit
yarn test        # vitest + jsdom
yarn dev         # simulated demonstration shell (src/demo), local preview only
```
The demonstration shell imports only from `src/modules/testing-centre/index.ts`. The module never imports from the shell.
