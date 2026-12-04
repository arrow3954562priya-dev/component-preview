import { describe, expect, it } from 'vitest';
import type { ApplicationReference, TestDefinition, TestResult, TestRun, TestStatus } from '../types';
import { computeVerificationSummary } from '../utilities/summary';
import { deriveDependencyInsights, getDependents } from '../utilities/dependencies';
import { resolvePercent } from '../utilities/format';

const app: ApplicationReference = { id: 'a', workingCopyId: 'w', revision: 'r1', name: 'A' };
const defs: TestDefinition[] = ['t1', 't2', 't3'].map((id, i) => ({
  id,
  category: 'backend_startup',
  title: id,
  description: '',
  expectedResult: '',
  dependencies: i > 0 ? [{ testId: `t${i}` }] : [],
  supportsAutomation: true,
}));
const r = (testId: string, status: TestStatus, extra: Partial<TestResult> = {}): TestResult => ({ testId, status, source: 'automated', ...extra });
const run = (results: TestResult[], extra: Partial<TestRun> = {}): TestRun => ({
  id: 'run',
  applicationId: 'a',
  workingCopyId: 'w',
  applicationRevision: 'r1',
  results,
  executionState: { phase: 'completed' },
  ...extra,
});
const all = (s: TestStatus) => defs.map((d) => r(d.id, s));

describe('computeVerificationSummary', () => {
  it('verifies only when every applicable test passed for the exact revision', () => {
    const s = computeVerificationSummary(defs, run(all('passed')), app);
    expect(s.isVerified).toBe(true);
    expect(s.overall).toBe('passed_automated');
  });

  it.each<TestStatus>(['failed', 'blocked', 'cancelled', 'interrupted', 'queued', 'running', 'not_tested', 'manual_verification_required'])(
    'never verifies when one test is %s',
    (status) => {
      const s = computeVerificationSummary(defs, run([r('t1', 'passed'), r('t2', 'passed'), r('t3', status)]), app);
      expect(s.isVerified).toBe(false);
    },
  );

  it('never verifies with missing results', () => {
    const s = computeVerificationSummary(defs, run([r('t1', 'passed'), r('t2', 'passed')]), app);
    expect(s.isVerified).toBe(false);
    expect(s.missingResults).toBe(1);
  });

  it('never verifies an empty suite or an all not-applicable suite', () => {
    expect(computeVerificationSummary([], run([]), app).isVerified).toBe(false);
    expect(computeVerificationSummary([], run([]), app).overall).toBe('no_tests');
    expect(computeVerificationSummary(defs, run(all('not_applicable')), app).isVerified).toBe(false);
  });

  it('never verifies without a run or while the run is not completed', () => {
    expect(computeVerificationSummary(defs, undefined, app).isVerified).toBe(false);
    for (const phase of ['running', 'cancelling', 'interrupted', 'cancelled', 'idle'] as const) {
      expect(computeVerificationSummary(defs, run(all('passed'), { executionState: { phase } }), app).isVerified).toBe(false);
    }
  });

  it.each(['applicationId', 'workingCopyId', 'applicationRevision'] as const)('rejects results when %s differs', (field) => {
    const s = computeVerificationSummary(defs, run(all('passed'), { [field]: 'other' }), app);
    expect(s.isVerified).toBe(false);
    expect(s.overall).toBe('revision_mismatch');
  });

  it('separates manual from automated passes and requires a manual record', () => {
    const manual = r('t3', 'passed', { source: 'manual', manualVerification: { outcome: 'passed', verifiedBy: 'Ann', recordedAt: '2026-01-01' } });
    const s = computeVerificationSummary(defs, run([r('t1', 'passed'), r('t2', 'passed'), manual]), app);
    expect(s.overall).toBe('passed_with_manual');
    expect(s.manualPassed).toBe(1);
    expect(s.automatedPassed).toBe(2);
    const unrecorded = computeVerificationSummary(defs, run([r('t1', 'passed'), r('t2', 'passed'), r('t3', 'passed', { source: 'manual' })]), app);
    expect(unrecorded.isVerified).toBe(false);
  });

  it('counts statuses and ignores results for unknown tests', () => {
    const s = computeVerificationSummary(defs, run([r('t1', 'passed'), r('t2', 'failed'), r('t3', 'blocked'), r('x', 'passed')]), app);
    expect(s.counts.passed).toBe(1);
    expect(s.counts.failed).toBe(1);
    expect(s.counts.blocked).toBe(1);
    expect(s.unknownResultIds).toEqual(['x']);
    expect(s.overall).toBe('failed');
  });

  it('echoes migration completion only when parent sets it true', () => {
    expect(computeVerificationSummary(defs, run(all('passed')), app).migrationCompletionVerified).toBe(false);
    expect(computeVerificationSummary(defs, run(all('passed')), app, true).migrationCompletionVerified).toBe(true);
  });
});

describe('dependency utilities', () => {
  it('derives unmet dependencies without mutating results', () => {
    const results = [r('t1', 'failed'), r('t2', 'passed')];
    const snapshot = JSON.stringify(results);
    const insights = deriveDependencyInsights(defs, results);
    expect(insights.get('t2')?.unmet.map((u) => u.status)).toEqual(['failed']);
    expect(insights.get('t3')?.unmet).toEqual([]);
    expect(JSON.stringify(results)).toBe(snapshot);
  });

  it('finds transitive dependents', () => {
    expect(getDependents(defs, 't1').sort()).toEqual(['t2', 't3']);
  });
});

describe('resolvePercent', () => {
  it('uses only supplied values', () => {
    expect(resolvePercent(undefined)).toBeUndefined();
    expect(resolvePercent({ completed: 2 })).toBeUndefined();
    expect(resolvePercent({ completed: 1, total: 4 })).toBe(25);
    expect(resolvePercent({ percent: 140 })).toBe(100);
  });
});
