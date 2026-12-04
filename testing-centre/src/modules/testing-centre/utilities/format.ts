export function formatTimestamp(iso: string | undefined): string | undefined {
  if (!iso) return undefined;
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleString();
}

export function formatDuration(ms: number | undefined): string | undefined {
  if (ms === undefined || !Number.isFinite(ms) || ms < 0) return undefined;
  if (ms < 1000) return `${Math.round(ms)} ms`;
  const s = ms / 1000;
  if (s < 60) return `${s.toFixed(1)} s`;
  const m = Math.floor(s / 60);
  return `${m} min ${Math.round(s - m * 60)} s`;
}

/** Percent only from supplied values; never estimated. */
export function resolvePercent(p: { percent?: number; completed?: number; total?: number } | undefined): number | undefined {
  if (!p) return undefined;
  if (typeof p.percent === 'number' && Number.isFinite(p.percent)) return Math.max(0, Math.min(100, p.percent));
  if (typeof p.completed === 'number' && typeof p.total === 'number' && p.total > 0) {
    return Math.max(0, Math.min(100, Math.round((p.completed / p.total) * 100)));
  }
  return undefined;
}

export function safeIdPart(value: string): string {
  return value.replace(/[^A-Za-z0-9_-]/g, (c) => `_${c.charCodeAt(0).toString(16)}`);
}
