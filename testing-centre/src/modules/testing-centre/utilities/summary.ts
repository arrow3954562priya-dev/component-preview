import {
  TEST_STATUSES,
  type ApplicationReference,
  type OverallVerificationStatus,
  type RunTarget,
  type TestDefinition,
  type TestResult,
  type TestRun,
  type TestStatus,
  type VerificationSummary,
} from '../types';

export function toRunTarget(app: ApplicationReference): RunTarget {
  return { applicationId: app.id, workingCopyId: app.workingCopyId, applicationRevision: app.revision };
}

export function runMatchesApplication(run: RunTarget | undefined, app: ApplicationReference): boolean {
  return (
    !!run &&
    run.applicationId === app.id &&
    run.workingCopyId === app.workingCopyId &&
    run.applicationRevision === app.revision
  );
}

/** Last result per testId wins. */
export function indexResults(results: TestResult[] | undefined): Map<string, TestResult> {
  const map = new Map<string, TestResult>();
  for (const r of results ?? []) map.set(r.testId, r);
  return map;
}

function emptyCounts(): Record<TestStatus, number> {
  return TEST_STATUSES.reduce((acc, s) => ({ ...acc, [s]: 0 }), {} as Record<TestStatus, number>);
}

const IN_PROGRESS: TestStatus[] = ['queued', 'running'];
const INCOMPLETE: TestStatus[] = ['blocked', 'cancelled', 'interrupted', 'not_tested'];

export function computeVerificationSummary(
  definitions: TestDefinition[],
  run: TestRun | undefined,
  app: ApplicationReference,
  migrationCompletionVerified = false,
): VerificationSummary {
  const counts = emptyCounts();
  const byId = indexResults(run?.results);
  const defIds = new Set(definitions.map((d) => d.id));
  const unknownResultIds = [...byId.keys()].filter((id) => !defIds.has(id));
  let missingResults = 0;
  let automatedPassed = 0;
  let manualPassed = 0;
  let unconfirmedManualPass = false;

  for (const def of definitions) {
    const r = byId.get(def.id);
    if (!r) {
      missingResults++;
      counts.not_tested++;
      continue;
    }
    counts[r.status]++;
    if (r.status === 'passed') {
      if (r.source === 'manual') {
        if (r.manualVerification?.outcome === 'passed') manualPassed++;
        else unconfirmedManualPass = true;
      } else automatedPassed++;
    }
  }

  const total = definitions.length;
  const applicable = total - counts.not_applicable;
  const revisionMatches = runMatchesApplication(run, app);
  const phase = run?.executionState.phase ?? 'idle';
  const has = (list: TestStatus[]) => list.some((s) => counts[s] > 0);

  let overall: OverallVerificationStatus;
  if (applicable <= 0) overall = 'no_tests';
  else if (run && !revisionMatches) overall = 'revision_mismatch';
  else if (!run || counts.not_tested === applicable) overall = phase === 'running' ? 'in_progress' : 'not_started';
  else if (counts.failed > 0) overall = 'failed';
  else if (has(IN_PROGRESS) || phase === 'running' || phase === 'cancelling') overall = 'in_progress';
  else if (counts.manual_verification_required > 0 || unconfirmedManualPass) overall = 'awaiting_manual';
  else if (has(INCOMPLETE) || missingResults > 0 || phase !== 'completed') overall = 'incomplete';
  else if (automatedPassed + manualPassed !== applicable) overall = 'incomplete';
  else overall = manualPassed > 0 ? 'passed_with_manual' : 'passed_automated';

  return {
    counts,
    total,
    applicable,
    missingResults,
    unknownResultIds,
    automatedPassed,
    manualPassed,
    revisionMatches,
    overall,
    isVerified: overall === 'passed_automated' || overall === 'passed_with_manual',
    migrationCompletionVerified: migrationCompletionVerified === true,
  };
}
