# OLD.md — Metrics core before using Effect

Read this before `exercise.ts`. This exercise is about recording operational counters and
distributions in a way dashboards and alerts can consume — not just logging to stdout.

## 1. The problem

Every build should bump a total counter and record how long it took. Operators need to answer:

- How many builds ran?
- What is the p95 build duration?

The questions a maintainer must answer are:

- Are counts monotonic (never accidentally reset)?
- Are duration samples bucketed for percentiles?
- Can tests assert metric state without inspecting private variables?

Default TypeScript usually answers none of these from a shared, inspectable API.

## 2. Default TypeScript solution

This is the normal version most teams write first:

```ts
let buildsTotal = 0;
const buildDurationsMs: number[] = [];

function recordBuild(durationMs: number): void {
  // BUG: only records duration, forgets the counter.
  buildDurationsMs.push(durationMs);
}

recordBuild(120);
recordBuild(340);
console.log({ buildsTotal, samples: buildDurationsMs.length });
```

Expected output:

```text
{ buildsTotal: 0, samples: 2 }
```

Two builds happened, but the counter never moved.

## 3. What breaks

The signature is:

```ts
(durationMs: number) => void
```

It hides two production facts:

- **Incomplete recording:** duration is tracked locally, but the monotonic total is not updated.
- **Ad-hoc storage:** a module-level array is not a histogram with boundaries — p95 math is DIY
  and tests reach into globals.

So the function says "I recorded a build," but operators see zero builds and no standard metric shape.

## 4. Thunk solution by hand

Before Effect, model metrics as named instruments you update through a small registry:

```ts
type Counter = { readonly name: string; readonly inc: () => void; readonly value: () => number };
type Histogram = {
  readonly name: string;
  readonly observe: (n: number) => void;
  readonly samples: () => ReadonlyArray<number>;
};

type Metrics = { readonly counter: (name: string) => Counter; readonly histogram: (name: string, boundaries: number[]) => Histogram };

const makeMetrics = (): Metrics => {
  const counters = new Map<string, number>();
  const histograms = new Map<string, number[]>();
  return {
    counter: (name) => ({
      name,
      inc: () => counters.set(name, (counters.get(name) ?? 0) + 1),
      value: () => counters.get(name) ?? 0,
    }),
    histogram: (name, _boundaries) => ({
      name,
      observe: (n) => {
        const arr = histograms.get(name) ?? [];
        arr.push(n);
        histograms.set(name, arr);
      },
      samples: () => histograms.get(name) ?? [],
    }),
  };
};

const metrics = makeMetrics();
const buildsTotal = metrics.counter("l5_builds_total");
const buildDuration = metrics.histogram("l5_build_duration_ms", [0, 100, 200]);

const recordBuildOld = (durationMs: number) => {
  buildsTotal.inc();
  buildDuration.observe(durationMs);
};

recordBuildOld(120);
recordBuildOld(340);
console.log(buildsTotal.value(), buildDuration.samples());
```

Expected output:

```text
2 [ 120, 340 ]
```

Both instruments update together. The registry is the hand-written stand-in for a metrics runtime.

## 5. How this maps to Effect

Effect ships `Metric` with the same counter/histogram semantics and test snapshots:

| Hand-written registry | Real Effect |
| --- | --- |
| `counter.inc()` | `Metric.increment(counter)` |
| `histogram.observe(n)` | `Metric.update(histogram, n)` |
| `counter.value()` | `Metric.value(counter)` |
| linear bucket boundaries | `MetricBoundaries.linear({ start, width, count })` |
| `() => void` side effect | `Effect.Effect<void>` you compose in a pipeline |

Your exercise wires these directly:

```ts
export const buildsTotal = Metric.counter("l5_builds_total");
export const buildDuration = Metric.histogram(
  "l5_build_duration_ms",
  MetricBoundaries.linear({ start: 0, width: 100, count: 10 }),
);

export const recordBuild = (durationMs: number): Effect.Effect<void> =>
  // TODO: also increment buildsTotal.
  Metric.update(buildDuration, durationMs);
```

`recordBuild` should be one Effect that updates **both** instruments — the same "one call, two
signals" idea as the hand-written registry.

## 6. Trade-off

Effect metrics add naming conventions and Effect plumbing. For a one-off script, `console.time`
and a counter variable are fine.

Use `Metric` when:

- The same build pipeline will export to OpenTelemetry/Prometheus later.
- Tests should assert metric snapshots instead of private arrays.
- Duration distributions need standard boundaries for p95 dashboards.

## 7. When plain TypeScript is enough

A local CLI that prints "build took 120ms" to stderr does not need `Metric.counter`. Plain
variables or `performance.now()` deltas are enough when nothing aggregates across requests and no
alerting backend exists.

## 8. Nearest contrast

No dedicated contrast file covers observability instruments. The closest theme is making
production facts explicit instead of hidden — same spirit as
[03-hidden-dependencies](../../../course/contrasts/03-hidden-dependencies.md), but applied to
*metrics state* rather than service requirements. See
[07 · Level 5 — Vercel-Grade Reliability & Operations](../../../course/07-level5-vercel-grade.md)
§2 (Structured logging + metrics).

## 9. Now do the exercise

Open `exercise.ts` and make `recordBuild` increment `buildsTotal` **and** update `buildDuration`
in one call. One build recorded → counter +1, one duration sample observed.
