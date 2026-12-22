// Run with: node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON scripts/check-traces.mjs
import assert from "node:assert/strict";
import { routes, traces, workspace } from "../src/data/traces.ts";
import { criticalPath, timeOn } from "../src/lib/critical-path.ts";

const sum = (values) => values.reduce((total, value) => total + value, 0);

for (const trace of traces) {
  const label = `${trace.method} ${trace.path}`;
  const byService = new Map(trace.spans.map((span) => [span.service, span]));
  assert.equal(byService.size, trace.spans.length, `${label}: service repeated`);
  assert.equal(trace.spans.length, 5, `${label}: selections must keep one height`);

  const roots = trace.spans.filter((span) => !span.parent);
  assert.equal(roots.length, 1, `${label}: needs one root`);
  assert.equal(roots[0].offset, 0, `${label}: root starts late`);
  assert.equal(roots[0].duration, trace.duration, `${label}: root differs from total`);

  let previous = 0;
  for (const span of trace.spans) {
    const end = span.offset + span.duration;
    assert.ok(span.offset >= 0 && span.duration > 0 && end <= trace.duration, `${label}: ${span.service} outside trace`);
    assert.ok(span.offset >= previous, `${label}: ${span.service} out of start order`);
    previous = span.offset;
    if (!span.parent) continue;
    const parent = byService.get(span.parent);
    assert.ok(parent, `${label}: ${span.service} has no parent`);
    assert.ok(span.offset >= parent.offset && end <= parent.offset + parent.duration, `${label}: ${span.service} outside parent`);
  }

  const path = criticalPath(trace.spans);
  path.reduce((cursor, interval) => {
    assert.equal(interval.start, cursor, `${label}: gap or overlap at ${cursor} ms`);
    return interval.end;
  }, 0);
  assert.equal(sum(trace.spans.map((span) => timeOn(path, span.service))), trace.duration, `${label}: parts differ from total`);

  const failed = trace.spans.filter((span) => span.failure);
  assert.equal(failed.length > 0, trace.status >= 500, `${label}: status disagrees with spans`);
  for (const span of failed) assert.ok(timeOn(path, span.service) > 0, `${label}: failure is off the path`);

  assert.ok(routes.some(({ route }) => route === label), `${label}: route has no traffic`);
  assert.ok(trace.startedAgo * 1000 >= trace.duration && trace.startedAgo <= workspace.windowMinutes * 60, `${label}: outside window`);
  console.log(`${label.padEnd(20)} ${trace.spans.map((span) => timeOn(path, span.service)).join(" + ")} = ${trace.duration} ms`);
}

assert.equal(traces.filter((trace) => trace.status >= 500).length, 1, "needs exactly one failing trace");
assert.deepEqual(traces.map((t) => t.startedAgo), traces.map((t) => t.startedAgo).sort((a, b) => a - b), "newest first");
for (const route of routes) assert.ok(route.errors <= route.requests, `${route.route}: more errors than requests`);
const requests = sum(routes.map((route) => route.requests));
const errors = sum(routes.map((route) => route.errors));
console.log(`Totals: ${requests} requests, ${errors} errors, ${((errors / requests) * 100).toFixed(2)}% error rate`);
console.log("All trace checks passed.");
