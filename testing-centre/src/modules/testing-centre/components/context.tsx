import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import type {
  MaybePromise,
  RunTarget,
  TestingCentreCallbacks,
  TestingCentreLabels,
  TestingCentrePermissions,
} from '../types';

export interface AsyncActions {
  trigger: (key: string, fn: () => MaybePromise) => void;
  pending: Record<string, boolean>;
  errors: Record<string, boolean>;
}

export interface TestingCentreContextValue {
  labels: TestingCentreLabels;
  permissions: TestingCentrePermissions;
  callbacks: TestingCentreCallbacks;
  idBase: string;
  headingLevel: 2 | 3 | 4;
  target: RunTarget;
  runId?: string;
  revisionMatches: boolean;
  actions: AsyncActions;
}

const Ctx = createContext<TestingCentreContextValue | null>(null);

export function TestingCentreProvider({ value, children }: { value: TestingCentreContextValue; children: ReactNode }) {
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useTestingCentre(): TestingCentreContextValue {
  const v = useContext(Ctx);
  if (!v) throw new Error('Testing Centre components must be rendered inside <TestingCentre>.');
  return v;
}

/** Runs parent callbacks; shows pending/error state; rejections never alter results. */
export function useAsyncActions(): AsyncActions {
  const [pending, setPending] = useState<Record<string, boolean>>({});
  const [errors, setErrors] = useState<Record<string, boolean>>({});
  const inFlight = useRef(new Set<string>());
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const trigger = useCallback((key: string, fn: () => MaybePromise) => {
    if (inFlight.current.has(key)) return;
    const fail = () => mounted.current && setErrors((e) => ({ ...e, [key]: true }));
    setErrors((e) => ({ ...e, [key]: false }));
    let out: MaybePromise;
    try {
      out = fn();
    } catch {
      fail();
      return;
    }
    if (out && typeof (out as Promise<void>).then === 'function') {
      inFlight.current.add(key);
      setPending((p) => ({ ...p, [key]: true }));
      Promise.resolve(out)
        .catch(fail)
        .finally(() => {
          inFlight.current.delete(key);
          if (mounted.current) setPending((p) => ({ ...p, [key]: false }));
        });
    }
  }, []);

  return { trigger, pending, errors };
}
