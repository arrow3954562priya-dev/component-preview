import type { DependencyInsight, TestDefinition, TestResult } from '../types';
import { indexResults } from './summary';

/** Explanatory only: never modifies or replaces parent-supplied results. */
export function deriveDependencyInsights(
  definitions: TestDefinition[],
  results: TestResult[] | undefined,
): Map<string, DependencyInsight> {
  const byId = indexResults(results);
  const defs = new Map(definitions.map((d) => [d.id, d]));
  const out = new Map<string, DependencyInsight>();
  for (const def of definitions) {
    const unmet = def.dependencies
      .map((dep) => {
        const depDef = defs.get(dep.testId);
        const status = depDef ? byId.get(dep.testId)?.status ?? 'not_tested' : ('unknown_test' as const);
        return { testId: dep.testId, title: depDef?.title, status, reason: dep.reason };
      })
      .filter((d) => d.status !== 'passed');
    out.set(def.id, { testId: def.id, unmet });
  }
  return out;
}

/** All tests that directly or transitively depend on testId (excluding testId). */
export function getDependents(definitions: TestDefinition[], testId: string): string[] {
  const found = new Set<string>();
  const queue = [testId];
  while (queue.length) {
    const current = queue.shift() as string;
    for (const d of definitions) {
      if (d.id !== testId && !found.has(d.id) && d.dependencies.some((x) => x.testId === current)) {
        found.add(d.id);
        queue.push(d.id);
      }
    }
  }
  return [...found];
}
