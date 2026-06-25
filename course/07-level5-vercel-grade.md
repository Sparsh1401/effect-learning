# 07 · Level 5 — Vercel-Grade Reliability & Operations

> **Prerequisites:** Level 4.
> **Goal (spec):** "Make the system observable, debuggable, secure, and operable."
> **Estimated time:** 14–20 hours.
> **New muscle:** `@effect/opentelemetry` tracing, `Metric`, health/readiness, graceful
> shutdown, multi-tenant authz, signed artifact URLs.

A platform isn't production-grade because it works — it's production-grade because when it
_breaks at 3am_ you can see why, respond safely, and recover. This level is about operability.

Deps:

```bash
npm i @effect/opentelemetry @opentelemetry/sdk-trace-node @opentelemetry/exporter-trace-otlp-http
```

## 1. End-to-end tracing

**Spec:** _"Every deployment must be traceable end-to-end."_ Because Level 3 wrapped service
methods in `Effect.fn("Repo.method")`, each is already a span. Add the tracing layer and a
root span per request; child spans nest automatically across the create → enqueue → build →
upload → ready flow:

```ts
const TracingLive = NodeSdk.layer(() => ({
  resource: { serviceName: "vlieger" },
  spanProcessor: new BatchSpanProcessor(new OTLPTraceExporter()),
}));

const handleRequest = (req) =>
  useCase(req).pipe(
    Effect.withSpan("http.request", { attributes: { route: req.route } }),
  );
```

Propagate a `deploymentId` as a span attribute on every span so you can filter a trace by
deployment. `Effect.annotateCurrentSpan` adds attributes mid-flow.

## 2. Structured logging + metrics

```ts
yield* Effect.log("deployment.ready").pipe(Effect.annotateLogs({ deploymentId, orgId }));

const buildsTotal = Metric.counter("builds_total");
const buildDuration = Metric.histogram("build_duration_ms", MetricBoundaries.exponential(...));
yield* buildEffect(id).pipe(Metric.trackDuration(buildDuration), Effect.tap(() => buildsTotal(Effect.succeed(1))));
```

Logs carry the same ids as traces (correlatable). Metrics power dashboards and alerts:
builds/sec, p95 build duration, queue depth, DLQ size, error rate by tag.

### The full `Metric` palette (pick the right instrument)

`Metric.counter` and `Metric.histogram` are not the whole story. Use the instrument that matches the
question you'll ask in the dashboard:

| Metric             | Use for                                     | Example                                |
| ------------------ | ------------------------------------------- | -------------------------------------- |
| `Metric.counter`   | monotonic totals / rates                    | `builds_total`, `deploys_failed_total` |
| `Metric.gauge`     | a value that goes up _and_ down             | `queue_depth`, `active_builds`         |
| `Metric.histogram` | distributions / percentiles (p50/p95/p99)   | `build_duration_ms`                    |
| `Metric.summary`   | client-side quantiles over a sliding window | latency without server-side buckets    |
| `Metric.frequency` | counts per _string label_                   | builds bucketed by `outcome` tag       |

Two operators do most of the work: `Metric.trackDuration` (time an effect into a histogram) and
`Metric.trackSuccess`/`trackErrorWith` (count outcomes). Tag metrics so you can slice them:
`buildsTotal.pipe(Metric.tagged("outcome", "failed"))`. Gauges are the ones teams forget — a
`queue_depth` gauge updated by the worker is what tells you backpressure is building _before_ p95 blows up.

### Correlation: one id across logs, traces, and metrics

The point of Level 5 isn't three separate signals — it's that they line up. Because Level 3 wrapped methods
in `Effect.fn`, every method is already a span with a `spanId`/`traceId`. Add the OTel logger layer and
your `Effect.log` lines automatically carry that `traceId`, so a log links straight to its trace. Tag the
key metrics with the same dimensions you annotate spans/logs with (`orgId`, `outcome`) and a dashboard
spike → trace → log path is a two-click drill-down. The rule: **annotate once, at the boundary, with the
ids everything else will be filtered by** (`Effect.annotateCurrentSpan` + `Effect.annotateLogs` +
`Metric.tagged` using the same keys).

## 3. Health & readiness, graceful shutdown

**Spec:** health/readiness checks, graceful shutdown, failure drills.

- `GET /healthz` — process is up. `GET /readyz` — DB reachable, queue reachable, worker alive.
- Graceful shutdown: on SIGTERM, stop accepting new work, let in-flight builds finish (or
  re-enqueue), close the DB/queue. With Effect this is _automatic_ if everything is scoped:
  interrupt the root fiber and the `Scope` finalizers run in reverse order. (Our Level 1
  `main.ts` already does the minimal version with `ManagedRuntime` + `Fiber.interrupt`.)
- **Failure drills:** kill the worker mid-build, drop the DB connection, fill the disk — and
  verify the system degrades safely and recovers. Write these as integration tests.

## 4. Multi-tenant authorization

**Spec:** _"Multi-tenant authorization"_ and _"every failure must have a safe public response and
a detailed internal diagnostic."_ Auth is a middleware that resolves the caller's org and
attaches it to the request context (`FiberRef`/`Context`); every repo query is scoped by `orgId`
so tenant A can never read tenant B. Authorization failures are `Unauthorized`/`Forbidden`
tagged errors mapped to 401/403 — and **never retried**.

The public/internal split: map domain errors to a _safe_ body (no stack, no SQL) while logging
the full `Cause` server-side with the trace id. A defect → `{ "error": "internal", "traceId": ... }`
publicly; the real cause is in your traces/logs.

## 5. Signed artifact access

**Spec:** _"Signed artifact access."_ Don't serve artifacts from a public path. `ArtifactStorage.signedUrl(key, ttl)`
returns a time-limited signed URL; access is authorized and expires. Generating the signature is
a pure-ish effect; verifying it on the download path is middleware.

## Exercises (specs — `exercises/07-level5/`)

1. **Trace a deployment.** Add `withSpan`/`Effect.fn` so one deployment produces a single trace
   with nested spans; assert span names/attributes in a test exporter.
2. **Metrics.** Increment `builds_total` and record `build_duration_ms`; assert via the metric
   snapshot API.
3. **Readiness.** Implement `/readyz` that fails when a dependency layer is down (provide a
   "broken" DB layer in the test).
4. **Tenant isolation.** Prove org A's token cannot fetch org B's deployment (403, and the query
   is org-scoped).
5. **Safe error surface.** A defect returns `{error:"internal", traceId}` publicly while the full
   `Cause` is logged. Assert the public body leaks nothing.
6. **Signed URL.** Generate a URL with a 60s TTL; assert it verifies now and is rejected after
   expiry (use the `TestClock`).

## Common mistakes

- Leaking internals in error responses (stack traces, SQL). Split public vs internal always.
- Manual shutdown logic that forgets a resource. Let `Scope` do it; just interrupt the root.
- Tracing only the HTTP layer. The value is the _cross-service_ trace — instrument repos/queue/build.

## Completion criteria

- [ ] One deployment = one coherent end-to-end trace; logs/metrics correlate by id.
- [ ] `/healthz` + `/readyz` reflect real dependency state; SIGTERM drains cleanly.
- [ ] Tenant isolation enforced at the data layer; authz failures never retried.
- [ ] Every failure has a safe public response and a full internal diagnostic. Artifacts signed.
