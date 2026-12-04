import { render, screen, within, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { TestingCentre, TEST_STATUSES, type TestDefinition, type TestRun, type TestingCentreProps, type TestStatus } from '..';

const app = { id: 'a', workingCopyId: 'w', revision: 'r1', name: 'Fernway' };
const defs: TestDefinition[] = TEST_STATUSES.map((s, i) => ({
  id: `t-${s}`,
  category: 'business_functionality',
  title: `Test ${s}`,
  description: 'desc',
  expectedResult: 'ok',
  dependencies: i > 0 ? [{ testId: 't-not_tested' }] : [],
  supportsAutomation: true,
}));
const makeRun = (overrides: Partial<TestRun> = {}): TestRun => ({
  id: 'run1',
  applicationId: 'a',
  workingCopyId: 'w',
  applicationRevision: 'r1',
  executionState: { phase: 'completed' },
  results: TEST_STATUSES.map((s) => ({
    testId: `t-${s}`,
    status: s,
    source: 'automated',
    evidence: s === 'failed' ? [{ id: 'e', label: 'Log', kind: 'log', content: '<img src=x onerror=alert(1)><b>bold</b>' }] : undefined,
  })),
  ...overrides,
});
const allPerms = {
  canRun: true, canRetry: true, canDiagnose: true, canCancel: true, canResume: true,
  canViewTechnicalDetails: true, canMarkForManualVerification: true, canRecordManualVerification: true, canPrintReport: true,
};
const setup = (p: Partial<TestingCentreProps> = {}) =>
  render(<TestingCentre application={app} definitions={defs} currentRun={makeRun()} {...p} />);
const row = (status: TestStatus) => document.querySelector(`[data-test-id="t-${status}"]`) as HTMLElement;

describe('TestingCentre', () => {
  it('renders every status with a text label and does not claim verification', () => {
    setup();
    for (const s of TEST_STATUSES) expect(row(s).getAttribute('data-status')).toBe(s);
    expect(within(row('not_tested')).getByText('Not tested')).toBeInTheDocument();
    expect(screen.getByTestId('pbtc-verdict')).toHaveTextContent(/not verified/i);
    expect(screen.getByText('Migration not confirmed')).toBeInTheDocument();
  });

  it('hides every action without permission, and without callbacks', () => {
    const fn = vi.fn();
    const { unmount } = setup({ onRetry: fn, onDiagnose: fn, onRunTests: fn });
    expect(screen.queryByRole('button', { name: 'Retry' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Run tests' })).toBeNull();
    unmount();
    setup({ permissions: allPerms });
    expect(screen.queryByRole('button', { name: 'Retry' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Diagnose' })).toBeNull();
  });

  it('sends retry with exact run target and dependents', async () => {
    const onRetry = vi.fn();
    setup({ permissions: allPerms, onRetry });
    await userEvent.click(within(row('failed')).getByRole('button', { name: 'Retry' }));
    expect(onRetry).toHaveBeenCalledWith(
      expect.objectContaining({ runId: 'run1', applicationId: 'a', workingCopyId: 'w', applicationRevision: 'r1', testIds: ['t-failed'] }),
    );
  });

  it('handles rejected callbacks gracefully without changing results', async () => {
    const onDiagnose = vi.fn().mockRejectedValue(new Error('boom'));
    setup({ permissions: allPerms, onDiagnose });
    await userEvent.click(within(row('failed')).getByRole('button', { name: 'Diagnose' }));
    expect(await within(row('failed')).findByRole('alert')).toHaveTextContent(/results have not changed/i);
    expect(row('failed').getAttribute('data-status')).toBe('failed');
  });

  it('expands details and shows evidence as plain text', async () => {
    setup();
    const toggle = within(row('failed')).getByRole('button', { name: /Details for/ });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await userEvent.click(within(row('failed')).getByRole('button', { name: /Evidence/ }));
    expect(within(row('failed')).getByText(/<img src=x/)).toBeInTheDocument();
    expect(document.querySelector('.pbtc-root img, .pbtc-root b')).toBeNull();
  });

  it('records manual verification as a request without identity or timestamp', async () => {
    const onRecordManualVerification = vi.fn().mockResolvedValue(undefined);
    setup({ permissions: allPerms, onRecordManualVerification });
    const r = row('manual_verification_required');
    await userEvent.click(within(r).getByLabelText('It works as expected'));
    await userEvent.type(within(r).getByLabelText(/Notes/), 'Checked by hand');
    await userEvent.click(within(r).getByRole('button', { name: 'Submit manual result' }));
    const req = onRecordManualVerification.mock.calls[0][0];
    expect(req).toEqual({ applicationId: 'a', workingCopyId: 'w', applicationRevision: 'r1', runId: 'run1', testId: 't-manual_verification_required', outcome: 'passed', notes: 'Checked by hand' });
    expect(row('manual_verification_required').getAttribute('data-status')).toBe('manual_verification_required');
  });

  it('labels manual results distinctly from automated ones', () => {
    const run = makeRun({
      results: defs.map((d) => ({ testId: d.id, status: 'passed', source: d.id === 't-passed' ? 'manual' : 'automated', manualVerification: d.id === 't-passed' ? { outcome: 'passed', verifiedBy: 'Ann', recordedAt: '2026-01-01T00:00:00Z' } : undefined })),
    });
    setup({ currentRun: run });
    expect(within(row('passed')).getByText('Manual verification')).toBeInTheDocument();
    expect(within(row('passed')).getByTestId('pbtc-manual-record')).toHaveTextContent('Ann');
    expect(within(row('failed')).getByText('Automated check')).toBeInTheDocument();
    expect(screen.getByTestId('pbtc-verdict')).toHaveTextContent(/including manually verified/);
  });

  it('flags results from a different revision and disables run-specific actions', () => {
    setup({ currentRun: makeRun({ applicationRevision: 'r0' }), permissions: allPerms, onRetry: vi.fn() });
    expect(screen.getByText(/recorded for revision r0/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Retry' })).toBeNull();
    expect(screen.getByTestId('pbtc-verdict')).toHaveTextContent(/different application revision/);
  });

  it('shows interrupted notice and resume only when allowed', async () => {
    const onResume = vi.fn();
    setup({ currentRun: makeRun({ executionState: { phase: 'interrupted', canResume: true, interruptionReason: 'power loss' } }), permissions: allPerms, onResume });
    expect(screen.getByText(/interrupted: power loss/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Resume run' }));
    expect(onResume).toHaveBeenCalledWith({ applicationId: 'a', workingCopyId: 'w', applicationRevision: 'r1', runId: 'run1' });
  });

  it('shows progress unavailable when no values supplied, and cancel', async () => {
    const onCancel = vi.fn();
    setup({ currentRun: makeRun({ executionState: { phase: 'running' } }), permissions: allPerms, onCancel });
    expect(screen.getByText('Progress information not available')).toBeInTheDocument();
    expect(screen.queryByRole('progressbar')).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'Cancel run' }));
    expect(onCancel).toHaveBeenCalled();
  });

  it('announces status through a polite live region', () => {
    setup();
    expect(screen.getByRole('status')).toHaveTextContent(/not verified/);
  });

  it('never passes an empty suite', () => {
    setup({ definitions: [], currentRun: makeRun({ results: [] }) });
    expect(screen.getByTestId('pbtc-verdict')).toHaveTextContent(/No applicable tests/);
  });

  it('keeps element ids unique across multiple instances', async () => {
    render(
      <>
        <TestingCentre application={app} definitions={defs} currentRun={makeRun()} />
        <TestingCentre application={app} definitions={defs} currentRun={makeRun()} />
      </>,
    );
    const ids = [...document.querySelectorAll('[id]')].map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const el of document.querySelectorAll('[aria-controls]')) {
      expect(ids).toContain(el.getAttribute('aria-controls'));
    }
  });

  it('supports keyboard tab navigation and history isolation', async () => {
    setup({ history: [makeRun({ id: 'old', applicationRevision: 'r0' })] });
    screen.getByRole('tab', { name: 'Checklist' }).focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(screen.getByRole('tab', { name: 'History' })).toHaveAttribute('aria-selected', 'true');
    await waitFor(() => expect(screen.getByText(/Earlier revision/)).toBeInTheDocument());
  });
});
