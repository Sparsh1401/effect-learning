# Exercises — the real work

Small, runnable exercises grouped by the concept module that introduces them. Every exercise
is its own folder with a uniform layout:

```
<module>/<n-name>/
  OLD.md            # problem -> default TS -> thunk bridge -> Effect mapping
  README.md         # prompt, staged hints (4 levels), completion criteria
  exercise.ts       # starter with TODOs — YOU edit this (starts RED)
  solution.ts       # reference answer — don't peek until you've tried
  exercise.test.ts  # vitest spec; tests import ./exercise (your WIP)
```

The starter `exercise.ts` is intentionally wrong/incomplete, so its test **fails first (RED)**.
You make it pass (GREEN). `solution.ts` is the answer key for self-checking.

## `OLD.md` protocol

Each exercise should be understandable from one teaching file before the learner opens the starter.
Use `OLD.md` for that file. Do not split the teaching between `plain-ts.ts` and `WHY-EFFECT.md`.

`OLD.md` should contain, in order:

1. **The problem** — the real task in plain words.
2. **Default TypeScript solution** — the normal `Promise` / `throw` / singleton / `try-catch` version.
3. **What breaks** — the exact hidden failure, dependency, race, leak, or scaling issue.
4. **Thunk solution** — a tiny hand-written `() => ...`, `Result`, or `(env) => ...` model that solves the same pain.
5. **How this maps to Effect** — `Effect.succeed`, `Effect.fail`, `Effect.try`, `Effect.tryPromise`, `Effect.gen`, `Context.Tag`, `Layer`, etc.
6. **Runnable example** — one small snippet with expected output.
7. **Trade-off** — when the default TypeScript solution is still enough.

The key bridge is: **Effect is the production version of the thunk/Result/dependency-passing model you could write by hand.**

## Index

### `01-foundations/` (after `course/01-foundations.md`)

1. `01-name-the-channels` — read & satisfy `Effect<A,E,R>` type annotations.
2. `02-pure-to-effect` — wrap throwing/Promise code into typed Effects (`try`/`tryPromise`).
3. `03-tagged-errors` — design a tagged-error union for a domain.
4. `04-catch-and-recover` — `catchTag` with narrowing; don't over-catch.
5. `05-gen-vs-pipe` — express the same logic both ways.
6. `06-ref-counter` — an in-memory store with `Ref` + `HashMap`.
7. `07-debug-broken-retry` — find and fix an unsafe retry.

### `02-services-and-layers/` (after `course/02-services-and-layers.md`)

1. `01-first-service` — a `Context.Tag` contract consumed via `R`.
2. `02-effect-service` — same idea via `Effect.Service` + `.Default`.
3. `03-layer-composition` — wire a service that depends on another (`Layer.provide`).
4. `04-swap-test-layer` — provide a fake layer to test with no real IO.
5. `05-scope-resource` — prove a finalizer fires on success, failure, and interruption.

### `03-level1/` (alongside `course/03-level1-minimal-platform.md`)

1. `01-model-domain` — branded ids, status union, `makeDeployment`.
2. `02-state-machine` — `transition` + `InvalidTransition`, exhaustive edges.
3. `03-create-deployment` — `Ref`/`HashMap` store + create flow with `ProjectNotFound`.
4. `04-run-fake-build` — the build workflow; failure is _data_, never a crash.

### `04-level2/` (after `course/04-level2-modular.md`)

1. `01-extract-port` — turn a concrete store into a `Context.Tag` port + in-memory adapter.
2. `02-usecase-service` — a use-case wired from three ports; tested with fake layers only.
3. `03-inmemory-queue` — a `Queue`-backed `DeploymentQueue` port (FIFO).
4. `04-error-mapper` — map domain errors to HTTP status codes once.
5. `05-swap-proof` — run the same logic against a working layer and a broken layer.

### `05-level3/` (after `course/05-level3-durable.md`)

1. `01-idempotent-create` — same `Idempotency-Key` returns the same deployment (atomic `Ref.modify`).
2. `02-exactly-once-claim` — concurrent workers; a job builds exactly once (compare-and-set vs race).
3. `03-crash-recovery` — visibility-timeout reclaim of a job whose worker died.
4. `04-atomic-transition` — BUILDING→READY commits all fields together; failed commit rolls back fully.

### `06-level4/` (after `course/06-level4-scalable.md`)

1. `01-semaphore-cap` — prove `Semaphore` caps in-flight builds under concurrent load.
2. `02-safe-retry` — retry transient storage failures, never auth/quota failures.
3. `03-timeout-cleanup` — timeout a hung build and prove scoped cleanup runs.
4. `04-cancel-deployment` — interrupt a tracked build fiber and clear active state.
5. `05-dead-letter-queue` — record exhausted jobs in a DLQ with their final error tag.
6. `06-live-tail` — stream log lines from a queue until a terminal line arrives.

### `06.5-schedules/` (after `course/06.5-schedules.md`)

1. `01-build-your-own-schedule` — build `Schedule` from scratch: `recurs`/`spaced`/`compose` step-functions.
2. `02-exponential-with-jitter` — the canonical retry policy (`exponential` + `jittered` + `recurs(5)`).
3. `03-whileinput-gate` — gate retries by error tag; never retry `Fatal`.
4. `04-intersect-vs-union` — prove `intersect` stops at the shorter, `union` at the longer (by run count).
5. `05-repeat-heartbeat` — `Effect.repeat` on success at a fixed recurrence count.
6. `06-compose-it-all-stretch` 💯 — exponential + jitter + `whileInput` gate + `recurs` cap in one policy.

### `07-level5/` (after `course/07-level5-vercel-grade.md`)

1. `01-metrics-core` — update and read core `Metric` counters/histograms.
2. `02-readiness` — dependency-backed readiness with a typed `DependencyDown` failure.
3. `03-tenant-isolation` — enforce org-scoped reads and fail cross-tenant access.
4. `04-safe-error-surface` — map internal defects to safe public error bodies.
5. `05-signed-url` — sign artifact URLs and reject expired/tampered access.

> The tracing exercise from `course/07-level5-vercel-grade.md` needs `@effect/opentelemetry`, which is
> intentionally not installed in this core-only course harness. Keep it as an integration exercise once
> those dependencies are added.

### `08-rpc-managed-runtime/` (core stand-ins for `course/08-bonus-rpc-managed-runtime.md`)

1. `01-define-and-serve` — shared RPC-shaped contract, direct client, typed success/error round-trip.
2. `02-streaming-rpc` — streaming RPC shape with `Stream` + `Queue`.
3. `03-mock-client` — client code depends only on a client tag and is tested with a fake.
4. `04-managed-runtime-lifecycle` — build a `ManagedRuntime`, run effects, and dispose scoped resources.

### `09-distributed-actors/` (core stand-ins for `course/09-distributed-cluster.md`)

1. `01-mini-actor` — actor-style state updates with an atomic `Ref`.
2. `02-deployment-genserver` — a deployment process with command/state validation.
3. `03-graceful-stop` — cleanup on stop and reject messages after shutdown.

> Real distributed cluster/entity exercises require `@effect/cluster`, `@effect/workflow`, or a genserver
> package. These folders teach the same state-machine and lifecycle protocols in-process with core Effect.

### `10-alchemy-iac/` (core stand-ins for `course/10-alchemy-iac.md`)

1. `01-reused-runtime-handler` — Lambda-style handler reuses one managed runtime across invocations.
2. `02-resource-finalize` — reconcile declared resources and destroy removed resources.
3. `03-bindings-to-layers` — map infra bindings to `Context.Tag` services and `Layer`s.

### `11-effect-ai-lalph/` (core stand-ins for `course/11-effect-ai-and-lalph.md`)

1. `01-approval-gate` — dangerous tool fails `ApprovalRequired` until approval is present.
2. `02-budgeted-run` — model loop enforces step/token budgets with `BudgetExceeded`.
3. `03-deferred-handoff` — Lalph-style `chooseTask` via `Deferred` handoff.
4. `04-reactive-issue-port` — resilient reactive issue feed over a flaky adapter.

### `12-agent-harness/` (after `course/12-capstone-agent-harness.md`)

1. `01-agent-loop` — model decision → tool call → observation → final answer.
2. `02-tool-validation` — validate model-provided tool input into typed `ToolError`s.
3. `03-step-limit` — fail infinite agent loops with `StepLimitReached`.
4. `04-sandbox-finalizer` — guarantee sandbox cleanup on interruption.
5. `05-subagent` — delegate with an independent subagent step budget.
6. `06-durable-session-stretch` — resume without repeating persisted tool calls.

### `12.5-evals/` (after `course/12.5-evals.md`)

1. `01-plain-harness` — the 10-line plain-TS eval harness (dataset → score → average) before any Effect.
2. `02-scorer-service` — define `Scorer` as a `Context.Tag` with an `ExactMatchScorer` layer.
3. `03-foreach-concurrency` — run the dataset with bounded concurrency (`Effect.forEach`, order preserved).
4. `04-aggregate-ref` — accumulate `RunStats` immutably in a `Ref` while iterating.
5. `05-retry-per-case` — retry one flaky case (gated to `LLMError`), never the whole run.
6. `06-model-judge-stretch` 💯 — LLM-judge scorer over a `Context.Tag` client, tested with a fake layer.

### `13-mcp-server/` (core stand-ins for `course/13-mcp-server.md`)

1. `01-hello-tool` — typed MCP-like add tool with validated input.
2. `02-resource-effect` — lazy resource effect with typed protocol errors.
3. `03-stderr-discipline` — route logs to stderr so stdout stays protocol-clean.
4. `04-cached-tool` — cache tool successes and failures with different TTLs.
5. `05-transport-swap` — stdio/HTTP transport swap without touching handlers.

> Modules 08, 10, 11, and 13 have real package-backed versions (`@effect/rpc`, `@effect/platform`,
> Alchemy, `@effect/ai`, MCP SDKs). These folders provide runnable core-effect equivalents that preserve
> the contract, lifecycle, safety, and transport lessons without adding install-time dependencies.

> These Level-3 folders teach the **durability protocol** (idempotency, exactly-once claim, crash
> recovery) with **core `effect` only** — no DB needed — so the tests run out of the box. In the real
> Level 3 you swap the in-memory `Ref` for `@effect/sql`; the protocol is identical.

> Levels 4–5 and the frontier modules (RPC, cluster, AI, MCP) normally add dependencies
> (`@effect/sql`, `@effect/opentelemetry`, `@effect/rpc`, `@effect/ai`, …). Concepts that have a
> core-`effect` equivalent are scaffolded here so they run without extra installs.

## Running

```bash
npx tsx exercises/01-foundations/01-name-the-channels/exercise.ts   # run one
npx vitest run exercises/01-foundations                             # test a module
npx vitest run exercises                                            # test all (stubs are RED)
npx tsc -p tsconfig.course.json                                     # typecheck everything
```

## Self-check a whole module against the solutions

```bash
for d in $(find exercises/01-foundations -name exercise.ts -exec dirname {} \;); do
  cp "$d/exercise.ts" "$d/.bak"; cp "$d/solution.ts" "$d/exercise.ts"
done
npx vitest run exercises/01-foundations          # should be all green
for d in $(find exercises/01-foundations -name .bak -exec dirname {} \;); do
  mv "$d/.bak" "$d/exercise.ts"
done
```

## The hint protocol

Each `README.md` has four escalating hints: directional → API-level → partial implementation →
(ask for) full solution. Try a level, then escalate. Ask the mentor to review your `exercise.ts`
like a senior Effect engineer when a test is green but you're unsure it's _right_.
