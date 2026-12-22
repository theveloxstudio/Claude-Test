import type { Span } from "../data/traces";

export type Interval = { service: string; start: number; end: number; failed: boolean };

/**
 * The stretches of time each span held up the request, in time order. Walking
 * back from the end of a span, the child that finished last owns its own time
 * and the gaps belong to the parent, so the intervals add up to the root span
 * even when children run in parallel.
 */
export function criticalPath(spans: Span[]): Interval[] {
  const path: Interval[] = [];

  function walk(span: Span) {
    const own = (start: number, end: number) => {
      if (end > start) {
        path.push({ service: span.service, start, end, failed: Boolean(span.failure) });
      }
    };
    const children = spans
      .filter((child) => child.parent === span.service)
      .sort((a, b) => b.offset + b.duration - (a.offset + a.duration));
    let cursor = span.offset + span.duration;

    for (const child of children) {
      const end = child.offset + child.duration;
      if (end > cursor) continue;
      own(end, cursor);
      walk(child);
      cursor = child.offset;
    }
    own(span.offset, cursor);
  }

  const root = spans.find((span) => !span.parent);
  if (root) walk(root);
  return path.sort((a, b) => a.start - b.start);
}

export function timeOn(path: Interval[], service: string): number {
  return path
    .filter((interval) => interval.service === service)
    .reduce((total, interval) => total + interval.end - interval.start, 0);
}

export function depthOf(spans: Span[], span: Span): number {
  const parent = spans.find((candidate) => candidate.service === span.parent);
  return parent ? depthOf(spans, parent) + 1 : 0;
}
