# 06 · Level 4 — Scalable Production Architecture

> **Prerequisites:** Level 3.
> **Goal (spec):** "Handle concurrent users, deployments, retries, and partial failures."
> **Estimated time:** 14–18 hours.
> **New muscle:** `Fiber`, `Semaphore`, `Queue`/`PubSub`, `Stream`, `Schedule`, timeouts,
> cancellation — Effect's concurrency model is where it pulls decisively ahead of Promises.
> **Inspiration:** Kit Langton, _Effectifying OpenCode_ (streaming + structured concurrency).

This is the level that justifies Effect. Everything here — interruptible builds, bounded
concurrency, safe retries, backpressure, live log streaming — is painful or impossible with raw
Promises, and natural with fibers.

## 1. Bounded concurrency with `Semaphore`

You can't run unlimited builds — they eat CPU and storage. Cap concurrent builds:

```ts
const sem = yield * Effect.makeSemaphore(maxConcurrentBuilds); // e.g. 4
const runBuild = (id: DeploymentId) => sem.withPermits(1)(buildEffect(id));
```

For fan-out work, `Effect.all(effects, { concurrency: 8 })` bounds it inline. **Spec:**
_"Backpressure must protect workers and storage"_ — a bounded `Queue` (`Queue.bounded(n)`)
makes producers wait when workers fall behind, instead of exploding memory.

## 2. Per-org quotas

**Spec:** _"Organization-level build quotas."_ Track in-flight builds per org (a `Ref<HashMap<OrgId, number>>`
or a SQL counter) and fail fast with `QuotaExceeded` _before_ enqueueing — and **never retry it**
(it's not transient).

## 3. Retries that are safe

**Spec:** _"Do not retry invalid requests or authorization failures. Every retry must be safe
and idempotent."_ Use `Schedule` with a predicate:

```ts
const policy = Schedule.exponential("200 millis").pipe(
  Schedule.jittered,
  Schedule.compose(Schedule.recurs(5)),
);
const artifactUpload = (id) =>
  Effect.retry(uploadEffect(id), {
    schedule: policy,
    while: (e) => e._tag === "StorageTransient", // retry transient only
  });
```

Retry transient infra errors (timeouts, 503s). Never retry `ValidationError`, `Unauthorized`,
`QuotaExceeded`, or non-idempotent writes. Jitter avoids thundering herds.

## 4. Timeouts and cancellation

```ts
const guarded = buildEffect(id).pipe(
  Effect.timeoutFail({
    duration: "10 minutes",
    onTimeout: () => new BuildTimedOut({ id }),
  }),
);
```

When a build times out (or a user cancels a deployment), the fiber is **interrupted** — and
because every resource is in a `Scope`, the sandbox, temp files, and partial uploads are cleaned
up automatically. This is the deep reason Level 3 forced `Scope` everywhere: cancellation in
Level 4 is only safe because cleanup is guaranteed. Cancel a deployment by interrupting its
fiber (`Fiber.interrupt`) — track build fibers in a `Ref<HashMap<DeploymentId, Fiber>>`.

## 5. Dead-letter queue

**Spec:** a DLQ for jobs that exhaust retries. After the retry policy gives up, move the job to a
`dead_letters` table with the final `Cause`, and alert. A `dead-letter-worker` lets an operator
inspect/replay. Capturing the `Cause` (not just the error) preserves the full failure tree.

## 6. Live logs with `Stream` + `PubSub`

**Spec:** _"Live logs and event streaming."_ The build emits log lines; clients tail them live.

```ts
const hub = yield * PubSub.unbounded<LogLine>(); // build publishes here
// build side:
yield *
  Stream.fromIterable(commandOutput).pipe(Stream.run(Stream.toPubSub(hub)));
// client side (SSE/websocket): subscribe, then Stream the lines to the response
const live = Stream.fromPubSub(hub).pipe(Stream.takeUntil((l) => l.terminal));
```

`SubscriptionRef` (as in Lucas Barake's todos example) is the cousin for "current value +
changes". Streams are interruptible and backpressured — disconnecting a client tears down its
subscription via the `Scope`.

## Exercises (specs — `exercises/06-level4/`)

1. **Semaphore cap.** Launch 20 builds with a permit of 3; assert max-in-flight never exceeds 3
   (instrument with a `Ref` high-water mark).
2. **Safe retry.** Given a flaky upload and an `Unauthorized`, assert the upload retries and the
   auth error fails immediately (extends `01-foundations/07`).
3. **Timeout → interrupt → cleanup.** A build that hangs hits `timeoutFail`; assert its resource
   finalizer ran (log `["open","close"]`, like `02/05`).
4. **Cancel a deployment.** Fork a long build, interrupt it, assert status `CANCELLED` and no
   leaked fiber.
5. **DLQ.** Exhaust retries; assert the job lands in the DLQ with its `Cause`.
6. **Live tail.** Publish N log lines to a `PubSub`; a subscriber `Stream` receives all N then
   completes on the terminal line.

## Common mistakes

- Unbounded `Effect.all` / unbounded queue → OOM under load. Bound everything.
- Retrying non-idempotent writes → duplicates/double-charges. Gate retries by tag + idempotency.
- Forgetting that interruption is not a `catch`able failure — handle it with `Scope`/`onInterrupt`.

## Completion criteria

- [ ] Concurrency is bounded and proven; backpressure holds under a load test.
- [ ] Retries are tag-gated and idempotent; quotas/authz never retry.
- [ ] Cancelling/timing-out a build leaves no leaked fibers, files, or partial uploads.
- [ ] Clients can tail a build's logs live and disconnect cleanly.
