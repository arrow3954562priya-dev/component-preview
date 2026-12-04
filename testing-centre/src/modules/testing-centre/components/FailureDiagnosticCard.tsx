import type { TestDefinition, TestResult } from '../types';
import { getDependents } from '../utilities/dependencies';
import { safeIdPart } from '../utilities/format';
import { useTestingCentre } from './context';
import { ActionButton } from './primitives';

interface Props {
  definition: TestDefinition;
  result: TestResult;
  definitions: TestDefinition[];
}

const DEFAULT_EXPLANATION: Partial<Record<TestResult['status'], string>> = {
  failed: 'This check did not produce the expected result.',
  blocked: 'This check could not run because something it depends on has not passed.',
  cancelled: 'This check was cancelled before it finished.',
  interrupted: 'This check stopped before it finished.',
};

export function FailureDiagnosticCard({ definition, result, definitions }: Props) {
  const { labels, permissions, callbacks, target, runId, revisionMatches } = useTestingCentre();
  const key = safeIdPart(definition.id);
  const canAct = !!runId && revisionMatches;
  const base = { ...target, runId: runId ?? '', testId: definition.id };
  const cb = callbacks;
  return (
    <div className="pbtc-diagnostic" role="group" aria-label={`Next steps for ${definition.title}`}>
      <p>{result.failureExplanation ?? DEFAULT_EXPLANATION[result.status]}</p>
      {canAct && (
        <div className="pbtc-actions">
          <ActionButton
            actionKey={`diagnose-${key}`}
            label={labels.diagnose}
            permitted={permissions.canDiagnose}
            handler={cb.onDiagnose && (() => cb.onDiagnose!(base))}
            variant="primary"
          />
          <ActionButton
            actionKey={`retry-${key}`}
            label={labels.retry}
            permitted={permissions.canRetry}
            handler={
              cb.onRetry &&
              (() =>
                cb.onRetry!({
                  ...target,
                  runId: base.runId,
                  testIds: [definition.id, ...getDependents(definitions, definition.id)],
                  includeDependents: true,
                }))
            }
          />
          <ActionButton
            actionKey={`tech-${key}`}
            label={labels.technicalDetails}
            permitted={permissions.canViewTechnicalDetails}
            handler={cb.onViewTechnicalDetails && (() => cb.onViewTechnicalDetails!(base))}
          />
          <ActionButton
            actionKey={`mark-${key}`}
            label={labels.markManual}
            permitted={permissions.canMarkForManualVerification}
            handler={cb.onMarkForManualVerification && (() => cb.onMarkForManualVerification!(base))}
          />
        </div>
      )}
    </div>
  );
}
