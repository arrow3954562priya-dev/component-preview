import { TEST_CATEGORIES, type DependencyInsight, type TestDefinition, type TestResult } from '../types';
import { safeIdPart } from '../utilities/format';
import { useTestingCentre } from './context';
import { FailureDiagnosticCard } from './FailureDiagnosticCard';
import { ManualVerificationPanel } from './ManualVerificationPanel';
import { Disclosure, Heading, SourceTag, TestStatusBadge } from './primitives';
import { TestResultDetails } from './TestResultDetails';

interface Props {
  definitions: TestDefinition[];
  results: Map<string, TestResult>;
  insights: Map<string, DependencyInsight>;
}

const NEEDS_ATTENTION = new Set(['failed', 'blocked', 'cancelled', 'interrupted']);

function TestRow({ definition, result, insight, definitions }: { definition: TestDefinition; result?: TestResult; insight?: DependencyInsight; definitions: TestDefinition[] }) {
  const { idBase } = useTestingCentre();
  const status = result?.status ?? 'not_tested';
  const rowId = `${idBase}-test-${safeIdPart(definition.id)}`;
  return (
    <li className="pbtc-row" data-test-id={definition.id} data-status={status}>
      <div className="pbtc-row__head">
        <TestStatusBadge status={status} />
        <span className="pbtc-row__title">{definition.title}</span>
        <SourceTag source={result?.source} />
      </div>
      {result && NEEDS_ATTENTION.has(status) && (
        <FailureDiagnosticCard definition={definition} result={result} definitions={definitions} />
      )}
      {(status === 'manual_verification_required' || result?.manualVerification) && (
        <ManualVerificationPanel definition={definition} result={result} />
      )}
      <Disclosure id={rowId} summary={`Details for ${definition.title}`}>
        <TestResultDetails definition={definition} result={result} insight={insight} />
      </Disclosure>
    </li>
  );
}

export function TestChecklist({ definitions, results, insights }: Props) {
  const { labels, idBase } = useTestingCentre();
  if (definitions.length === 0) {
    return <p className="pbtc-card">No tests are defined for this application. It is not verified.</p>;
  }
  return (
    <div className="pbtc-checklist">
      {TEST_CATEGORIES.map((cat) => {
        const defs = definitions.filter((d) => d.category === cat);
        if (defs.length === 0) return null;
        const hid = `${idBase}-cat-${cat}`;
        return (
          <section key={cat} className="pbtc-card" aria-labelledby={hid}>
            <Heading offset={1} id={hid}>
              {labels.category[cat]}
            </Heading>
            <ul className="pbtc-rows">
              {defs.map((d) => (
                <TestRow key={d.id} definition={d} result={results.get(d.id)} insight={insights.get(d.id)} definitions={definitions} />
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
