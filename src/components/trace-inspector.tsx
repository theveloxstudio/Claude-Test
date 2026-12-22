"use client";

import { useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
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

/** A span's turn in the product motion. */
const slot = (index: number) => ({ "--slot": index }) as CSSProperties;

const solid = (interval: Interval) => (interval.failed ? "fill-error" : "fill-accent");

/** The critical path as one bar. Its parts add up to the whole request. */
function Ruler({ path, trace }: { path: Interval[]; trace: Trace }) {
  const total = trace.duration;

  return (
    <svg width="100%" height="8" aria-hidden="true" className="relative block overflow-visible">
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
      {/* Marks the lit service's share, so its pieces can be read as one figure. */}
      {path.map((interval) => (
        <rect
          key={interval.start}
          data-mark
          {...position(interval.start, interval.end, total)}
          y="11"
          height="2"
          className="fill-ink"
          style={slot(trace.spans.findIndex((span) => span.service === interval.service))}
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

  const depth = depthOf(trace.spans, span);

  return (
    <li
      data-turn
      className={`${styles.columns} ${styles.span} ${failed ? "bg-error-tint" : ""} font-mono text-data`}
      style={slot(trace.spans.indexOf(span))}
    >
      <span
        data-depth={depth}
        className={`${styles.depth} whitespace-nowrap ${failed ? "text-error" : "text-ink-secondary"}`}
        style={{ "--depth": depth } as CSSProperties}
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

function Detail({ trace, hidden }: { trace: Trace; hidden: boolean }) {
  const path = criticalPath(trace.spans);
  const failure = trace.spans.find((span) => span.failure);
  const longest = trace.spans
    .map(({ service }) => ({ service, own: timeOn(path, service) }))
    .reduce((top, next) => (next.own > top.own ? next : top));

  // Every detail stays in one grid cell, so the panel keeps the tallest height at any width.
  return (
    <div
      data-trace={trace.id}
      className={`${styles.detail} ${hidden ? "invisible" : ""}`}
      style={{ "--trace-ms": trace.duration } as CSSProperties}
    >
      <div
        className={`${styles.header} grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 border-b border-edge-faint px-panel`}
      >
        <div className="flex items-center gap-2 font-mono text-data">
          <h3 className="whitespace-nowrap text-ink">
            {trace.method} {trace.path}
          </h3>
          <p
            className={`rounded-bar border px-2 ${
              failure ? "border-error-edge bg-error-tint text-error" : "border-edge text-ink-secondary"
            }`}
          >
            <span className="sr-only">status </span>
            {trace.status}
          </p>
        </div>
        <p
          className={`${styles.total} col-start-2 row-start-1 text-right font-mono text-figure [word-spacing:-0.25em] tablet:row-span-2`}
        >
          <span className="sr-only">Total duration </span>
          {trace.duration} ms
        </p>
        <p className="col-span-2 text-data text-ink-secondary tablet:col-span-1">
          {workspace.name} · {workspace.environment} · last {workspace.windowMinutes} minutes
        </p>
      </div>

      <div data-timeline className="relative pb-2">
        <div aria-hidden="true" className={styles.divisions} />
        <div className={`${styles.columns} ${styles.ruler}`}>
          <div className="col-start-2">
            <Ruler path={path} trace={trace} />
          </div>
        </div>
        <ol aria-label="Services, with time on the critical path" className="relative">
          {trace.spans.map((span) => (
            <SpanRow key={span.service} span={span} trace={trace} path={path} />
          ))}
        </ol>
      </div>

      <p className="flex flex-1 items-center gap-2 border-t border-edge-faint px-panel py-4 text-data text-ink-secondary">
        {failure ? (
          <>
            <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true" className="shrink-0 fill-error">
              <path d="M6 0a6 6 0 1 1 0 12A6 6 0 0 1 6 0ZM5.1 3v3.6h1.8V3Zm0 4.5v1.8h1.8V7.5Z" />
            </svg>
            <span className="text-balance">
              The {failure.service} call {failure.failure}, so the request failed.
            </span>
          </>
        ) : (
          <span className="text-balance">Longest on the critical path: {longest.service}.</span>
        )}
      </p>
    </div>
  );
}

type TraceRowProps = {
  trace: Trace;
  selected: boolean;
  tabbable: boolean;
  ref: (row: HTMLLIElement | null) => void;
  onSelect: () => void;
  onFocus: () => void;
  onKeyDown: (event: KeyboardEvent) => void;
};

function TraceRow({ trace, selected, tabbable, onSelect, ...handlers }: TraceRowProps) {
  const failed = trace.status >= 500;

  return (
    <li
      {...handlers}
      role="option"
      aria-selected={selected}
      tabIndex={tabbable ? 0 : -1}
      onClick={onSelect}
      className={`${styles.columns} ${styles.trace} font-mono text-data`}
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
  const [selected, setSelected] = useState(traces[0]);
  // Arrows move focus without selecting. Tab returns to the selected row.
  const [focused, setFocused] = useState<number | null>(null);
  const detail = useRef<HTMLDivElement>(null);
  const rows = useRef<(HTMLLIElement | null)[]>([]);
  const tabStop = focused ?? traces.indexOf(selected);

  // On a phone the detail sits above the list, so a tap on a lower row can update it off screen.
  // Keyboard selection does not scroll, which would move the focused row out of view.
  function selectByPointer(trace: Trace) {
    setSelected(trace);
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    detail.current?.scrollIntoView({ block: "nearest", behavior: still ? "auto" : "smooth" });
  }

  function onKeyDown(event: KeyboardEvent, index: number) {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const last = traces.length - 1;
    const target = {
      ArrowUp: Math.max(index - 1, 0),
      ArrowDown: Math.min(index + 1, last),
      Home: 0,
      End: last,
    }[event.key];

    if (target !== undefined) rows.current[target]?.focus();
    else if (event.key === "Enter" || event.key === " ") setSelected(traces[index] ?? selected);
    else return;
    event.preventDefault();
  }

  return (
    <section
      id="product"
      aria-labelledby="inspector-title"
      className="scroll-mt-[calc(var(--spacing-nav)+var(--spacing)*4)] overflow-hidden rounded-panel border border-edge bg-panel shadow-panel"
    >
      <h2 id="inspector-title" className="sr-only">
        Trace inspector
      </h2>
      <div
        ref={detail}
        id="trace-detail"
        className="grid scroll-mt-[calc(var(--spacing-nav)+var(--spacing)*4)] *:[grid-area:1/1]"
      >
        {traces.map((trace) => (
          <Detail key={trace.id} trace={trace} hidden={trace !== selected} />
        ))}
      </div>
      <p role="status" className="sr-only">
        Showing {selected.method} {selected.path}, {selected.duration} ms
      </p>

      <div className="border-t border-edge">
        <div className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-2 px-panel pt-4 pb-3">
          <h3 id="traces-title" className="text-ui">Recent traces</h3>
          <dl className="flex flex-wrap gap-x-6 gap-y-1 text-data">
            {figures.map(({ label, value }) => (
              <div key={label} className="flex gap-2">
                <dt className="text-ink-tertiary">{label}</dt>
                <dd className="font-mono">{value}</dd>
              </div>
            ))}
          </dl>
        </div>
        <ul
          role="listbox"
          aria-labelledby="traces-title"
          aria-controls="trace-detail"
          className="pb-2"
          onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) setFocused(null);
          }}
        >
          {traces.map((trace, index) => (
            <TraceRow
              key={trace.id}
              ref={(row) => {
                rows.current[index] = row;
              }}
              trace={trace}
              selected={trace === selected}
              tabbable={index === tabStop}
              onSelect={() => selectByPointer(trace)}
              onFocus={() => setFocused(index)}
              onKeyDown={(event) => onKeyDown(event, index)}
            />
          ))}
        </ul>
      </div>
    </section>
  );
}
