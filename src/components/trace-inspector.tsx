import { routes, traces, workspace, type Span, type Trace } from "@/data/traces";
import { criticalPath, depthOf, timeOn, type Interval } from "@/lib/critical-path";
import styles from "./trace-inspector.module.css";

const count = new Intl.NumberFormat("en-US");
const percent = new Intl.NumberFormat("en-US", {
  style: "percent",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const requests = routes.reduce((total, route) => total + route.requests, 0);
const errors = routes.reduce((total, route) => total + route.errors, 0);
const figures = [
  { label: "Requests", value: count.format(requests) },
  { label: "p95 latency", value: `${workspace.p95LatencyMs} ms` },
  { label: "Error rate", value: percent.format(errors / requests) },
];
const slowest = Math.max(...traces.map((trace) => trace.duration));

const position = (start: number, end: number, total: number) => ({
  x: `${(start / total) * 100}%`,
  width: `${((end - start) / total) * 100}%`,
});

const solid = (interval: Interval) => (interval.failed ? "fill-error" : "fill-accent");

/** The critical path as one bar. Its parts add up to the whole request. */
function Ruler({ path, total }: { path: Interval[]; total: number }) {
  return (
    <svg width="100%" height="8" aria-hidden="true" className="relative block">
      {path.map((interval) => (
        <rect
          key={interval.start}
          {...position(interval.start, interval.end, total)}
          height="8"
          rx="2"
          strokeWidth="1"
          className={`${solid(interval)} stroke-panel`}
        />
      ))}
    </svg>
  );
}

/** The same time in a list row, one solid bar with any failed stretch marked. */
function TraceBar({ trace }: { trace: Trace }) {
  return (
    <svg
      width={`${(trace.duration / slowest) * 100}%`}
      height="6"
      aria-hidden="true"
      className="block rounded-bar"
    >
      <rect width="100%" height="6" className="fill-accent" />
      {criticalPath(trace.spans)
        .filter((interval) => interval.failed)
        .map((interval) => (
          <rect
            key={interval.start}
            {...position(interval.start, interval.end, trace.duration)}
            height="6"
            className="fill-error"
          />
        ))}
    </svg>
  );
}

function SpanRow({ span, trace, path }: { span: Span; trace: Trace; path: Interval[] }) {
  const own = timeOn(path, span.service);
  const failed = Boolean(span.failure);

  return (
    <li className={`${styles.columns} ${styles.span} font-mono text-data`}>
      <span
        className={`${styles.depth} whitespace-nowrap ${failed ? "text-error" : "text-ink-secondary"}`}
        style={{ "--depth": depthOf(trace.spans, span) } as React.CSSProperties}
      >
        {span.service}
        <span className="sr-only">
          {failed && ", failed"}, ran {span.duration} ms from {span.offset} ms
        </span>
      </span>
      <svg width="100%" height="12" aria-hidden="true" className="relative block">
        <rect
          {...position(span.offset, span.offset + span.duration, trace.duration)}
          height="12"
          rx="2"
          className={failed ? "fill-none" : "fill-accent-tint"}
        />
        {path
          .filter((interval) => interval.service === span.service)
          .map((interval) => (
            <rect
              key={interval.start}
              {...position(interval.start, interval.end, trace.duration)}
              height="12"
              rx="2"
              className={solid(interval)}
            />
          ))}
      </svg>
      <span className={`pr-panel text-right ${failed ? "text-error" : "text-ink"}`}>
        <span className="sr-only">time on the critical path </span>
        {own} ms
      </span>
    </li>
  );
}

function Detail({ trace }: { trace: Trace }) {
  const path = criticalPath(trace.spans);
  const failure = trace.spans.find((span) => span.failure);

  return (
    <div className={styles.detail}>
      <div
        className={`${styles.header} grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 px-panel`}
      >
        <h3 className="whitespace-nowrap font-mono text-data text-ink">
          {trace.method} {trace.path}
        </h3>
        <p className="col-start-2 row-start-1 text-right font-mono text-figure [word-spacing:-0.25em] tablet:row-span-2">
          <span className="sr-only">Total duration </span>
          {trace.duration} ms
        </p>
        <p className="col-span-2 text-data text-ink-secondary tablet:col-span-1">
          {workspace.name} · {workspace.environment} · last {workspace.windowMinutes} minutes
        </p>
      </div>

      <div className="relative">
        <div aria-hidden="true" className={styles.divisions} />
        <div className={`${styles.columns} ${styles.ruler}`}>
          <div className="col-start-2">
            <Ruler path={path} total={trace.duration} />
          </div>
        </div>
        <ol aria-label="Services, with time on the critical path" className="relative">
          {trace.spans.map((span) => (
            <SpanRow key={span.service} span={span} trace={trace} path={path} />
          ))}
        </ol>
      </div>

      {failure && (
        <p className="mt-2 flex flex-1 items-center gap-2 border-t border-edge-faint px-panel py-4 text-data text-ink-secondary">
          <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true" className="shrink-0 fill-error">
            <path d="M6 0a6 6 0 1 1 0 12A6 6 0 0 1 6 0ZM5.1 3v3.6h1.8V3Zm0 4.5v1.8h1.8V7.5Z" />
          </svg>
          <span className="text-balance">
            The {failure.service} call {failure.failure} after {failure.duration}
            {"\u00a0"}ms, so the request returned {trace.status}.
          </span>
        </p>
      )}
    </div>
  );
}

function TraceRow({ trace, selected }: { trace: Trace; selected: boolean }) {
  const failed = trace.status >= 500;

  return (
    <li
      aria-current={selected || undefined}
      className={`${styles.columns} ${styles.trace} font-mono text-data ${selected ? "bg-well" : ""}`}
    >
      <span
        className={`whitespace-nowrap pl-panel ${selected ? "text-ink" : "text-ink-secondary"}`}
      >
        {trace.method} {trace.path}
      </span>
      <span className="flex items-center gap-4">
        <span className="min-w-0 flex-1">
          <TraceBar trace={trace} />
        </span>
        <span className="w-20 shrink-0 text-right text-ink-tertiary">
          {trace.startedAgo} s ago
        </span>
        <span className={`w-8 shrink-0 text-right ${failed ? "text-error" : "text-ink-tertiary"}`}>
          <span className="sr-only">status </span>
          {trace.status}
        </span>
      </span>
      <span className="pr-panel text-right text-ink">{trace.duration} ms</span>
    </li>
  );
}

export function TraceInspector() {
  const selected = traces[0];

  return (
    <section
      aria-labelledby="inspector-title"
      className="overflow-hidden rounded-panel border border-edge bg-panel shadow-panel"
    >
      <h2 id="inspector-title" className="sr-only">
        Trace inspector
      </h2>
      <Detail trace={selected} />

      <div className="border-t border-edge">
        <div className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-2 px-panel pt-4 pb-3">
          <h3 className="text-ui">Recent traces</h3>
          <dl className="flex flex-wrap gap-x-6 gap-y-1 text-data">
            {figures.map(({ label, value }) => (
              <div key={label} className="flex gap-2">
                <dt className="text-ink-tertiary">{label}</dt>
                <dd className="font-mono">{value}</dd>
              </div>
            ))}
          </dl>
        </div>
        <ul className="pb-2">
          {traces.map((trace) => (
            <TraceRow key={trace.id} trace={trace} selected={trace === selected} />
          ))}
        </ul>
      </div>
    </section>
  );
}
