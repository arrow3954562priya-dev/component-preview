import { useState, type ReactNode } from 'react';
import type { MaybePromise, TestStatus, VerificationSource } from '../types';
import { useTestingCentre } from './context';

export function Heading({ offset = 0, id, children }: { offset?: number; id?: string; children: ReactNode }) {
  const { headingLevel } = useTestingCentre();
  const Tag = `h${Math.min(6, headingLevel + offset)}` as 'h2';
  return (
    <Tag id={id} className={`pbtc-heading pbtc-heading--${offset}`}>
      {children}
    </Tag>
  );
}

const ICONS: Record<TestStatus, ReactNode> = {
  passed: <path d="M4 10.5l4 4 8-9" />,
  failed: <path d="M5 5l10 10M15 5L5 15" />,
  blocked: <path d="M4 10h12M10 3a7 7 0 100 14 7 7 0 000-14z" />,
  not_tested: <path d="M5 10h10" />,
  queued: <path d="M10 5v5l3 2M10 3a7 7 0 100 14 7 7 0 000-14z" />,
  running: <path d="M10 3a7 7 0 107 7" />,
  cancelled: <path d="M5 15L15 5M10 3a7 7 0 100 14 7 7 0 000-14z" />,
  interrupted: <path d="M7 5v10M13 5v10" />,
  not_applicable: <path d="M6 14L14 6" />,
  manual_verification_required: <path d="M10 3a3 3 0 110 6 3 3 0 010-6zM4 17c0-3 3-5 6-5s6 2 6 5" />,
};

export function TestStatusBadge({ status }: { status: TestStatus }) {
  const { labels } = useTestingCentre();
  return (
    <span className={`pbtc-badge pbtc-badge--${status}`} data-status={status}>
      <svg className="pbtc-icon" viewBox="0 0 20 20" aria-hidden="true" focusable="false">
        {ICONS[status]}
      </svg>
      <span>{labels.status[status]}</span>
    </span>
  );
}

export function SourceTag({ source }: { source?: VerificationSource }) {
  const { labels } = useTestingCentre();
  if (!source) return null;
  return (
    <span className={`pbtc-source pbtc-source--${source}`} data-source={source}>
      {source === 'manual' ? labels.sourceManual : labels.sourceAutomated}
    </span>
  );
}

export function Disclosure({ id, summary, children }: { id: string; summary: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const panelId = `${id}-panel`;
  return (
    <div className="pbtc-disclosure">
      <button
        type="button"
        className="pbtc-btn pbtc-btn--link"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((o) => !o)}
      >
        <span aria-hidden="true">{open ? '▾' : '▸'}</span> {summary}
      </button>
      <div id={panelId} hidden={!open} className="pbtc-disclosure__panel">
        {open ? children : null}
      </div>
    </div>
  );
}

interface ActionButtonProps {
  actionKey: string;
  label: string;
  permitted: boolean | undefined;
  handler?: () => MaybePromise;
  variant?: 'primary' | 'secondary';
}

/** Renders nothing unless the parent granted permission and supplied the callback. */
export function ActionButton({ actionKey, label, permitted, handler, variant = 'secondary' }: ActionButtonProps) {
  const { actions, labels, idBase } = useTestingCentre();
  if (permitted !== true || !handler) return null;
  const pending = !!actions.pending[actionKey];
  const failed = !!actions.errors[actionKey];
  const errId = `${idBase}-err-${actionKey}`;
  return (
    <span className="pbtc-action">
      <button
        type="button"
        className={`pbtc-btn pbtc-btn--${variant}`}
        aria-busy={pending || undefined}
        aria-describedby={failed ? errId : undefined}
        disabled={pending}
        onClick={() => actions.trigger(actionKey, handler)}
      >
        {pending ? labels.requestPending : label}
      </button>
      {failed && (
        <span id={errId} role="alert" className="pbtc-action__error">
          {labels.requestFailed}
        </span>
      )}
    </span>
  );
}
