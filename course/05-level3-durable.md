# 05 · Level 3 — Durable Local Production

> **Prerequisites:** Level 2.
> **Goal (spec):** "Replace fake infrastructure with durable local dependencies."
> **Estimated time:** 12–16 hours.
> **New muscle:** `Scope`/resources, `@effect/sql`, durable queue, a crash-safe worker, idempotency.
> **Read alongside:** [`REAL-WORLD-EFFECT.md`](./REAL-WORLD-EFFECT.md) — the opencode SQL patterns.

Now adapters become real. Same ports as Level 2 — only the Layers change. That's the payoff of
Level 2's discipline: durability is an infrastructure swap, not a rewrite.

Suggested deps (install when you reach here):

```bash
npm i @effect/sql @effect/sql-sqlite-node @effect/platform @effect/platform-node
```

## 1. A SQL repository as a scoped Layer

Model the opencode `Context.Service` + `static layer` pattern. The DB client is a **resource**,
so it lives in a `Scope` (opened once, closed on shutdown):

```ts
// infrastructure/database/sqlite-deployment-repository.ts
export const SqliteDeploymentRepository = Layer.effect(
  DeploymentRepository,
  Effect.gen(function* () {
    const sql = yield* SqliteClient.SqliteClient; // provided by SqliteClient.layer (scoped)
    const create = Effect.fn("DeploymentRepo.create")(function* (
      d: Deployment,
    ) {
      yield* sql`INSERT INTO deployments ${sql.insert(toRow(d))}`.pipe(
        Effect.mapError((cause) => new RepoError({ op: "create", cause })),
      );
    });
    // findById, transition ...
    return DeploymentRepository.of({ create, findById, transition });
  }),
).pipe(Layer.provide(SqliteClient.layer({ filename: "vlieger.db" })));
```

Why `Effect.fn("DeploymentRepo.create")`? Named spans for free in Level 5. Why `mapError`?
The driver error must not escape the port's declared `E`.

## 2. State transitions must be persisted atomically

The transition (`BUILDING → READY` + final logs + artifact path) must commit together. Use a
transaction — if anything fails or is interrupted mid-way, it rolls back:

```ts
const transition = Effect.fn("DeploymentRepo.transition")(
  function* (id, to, patch) {
    return yield* sql.withTransaction(
      Effect.gen(function* () {
        const current = yield* loadForUpdate(id); // SELECT ... (row lock)
        const next = yield* domainTransition(current, to); // InvalidTransition if illegal
        yield* sql`UPDATE deployments SET ${sql.update({ ...patch, status: to })} WHERE id = ${id}`;
        return { ...next, ...patch };
      }),
    );
  },
);
```

**Spec constraint:** _"State transitions must be persisted."_ The in-memory version lost
everything on restart; this one survives.

## 3. A durable queue + a crash-safe worker

A durable queue is a table (or Redis). The worker is a **daemon fiber** that loops: claim a job,
build, persist, ack. The hard requirements (spec):

- _Workers must survive restarts safely_ — claim with a visibility timeout; unacked jobs
  reappear. On boot, requeue jobs stuck `BUILDING` by a dead worker.
- _Jobs must not run twice concurrently_ — claim atomically (`UPDATE ... SET locked_by WHERE
status='queued' RETURNING ...`), so two workers can't grab the same row.

```ts
// workers/deployment-worker.ts
export const runWorker = Effect.gen(function* () {
  const queue = yield* DeploymentQueue;
  const build = yield* ProcessBuild;
  yield* Effect.forever(
    Effect.gen(function* () {
      const job = yield* queue.claim({ visibilityTimeout: "60 seconds" }); // blocks/polls
      yield* build(job.deploymentId).pipe(
        Effect.ensuring(queue.ack(job.id)), // ack on success or failure
        Effect.catchAllCause((cause) =>
          Effect.logError("build crashed", cause),
        ),
      );
    }),
  );
});
// boot: Effect.forkScoped(runWorker) inside the app scope
```

## 4. Idempotency

**Spec:** _"Idempotent deployment creation."_ If a client retries `POST /deployments` with the
same `Idempotency-Key`, you must return the _same_ deployment, not create a second. Implement a
`UNIQUE(idempotency_key)` and on conflict return the existing row — a tagged
`DeploymentAlreadyExists` that the use-case turns into the original result.

## Exercises (specs — `exercises/05-level3/`)

1. **SQL repo.** Implement `SqliteDeploymentRepository` against a real `:memory:` db; round-trip
   create/find. Map every driver error to `RepoError`.
2. **Atomic transition.** Prove `BUILDING→READY` + logs commit together; force a mid-transaction
   failure and assert rollback (status unchanged).
3. **Exactly-once claim.** Run two concurrent workers against one queued job; assert the build
   runs exactly once (use a `Ref` counter in a fake `ProcessBuild`).
4. **Crash recovery.** Mark a job `BUILDING` with an expired lock; on worker boot, assert it gets
   reclaimed and completed.
5. **Idempotent create.** Two creates with the same key → one row, same id returned twice.

## Common mistakes

- Opening the DB client with `Layer.effect` instead of a scoped layer → connections leak.
- Acking a job before the build finishes → lost work on crash. Ack in `ensuring`, after.
- Claiming with a non-atomic read-then-write → two workers grab the same job.

## Completion criteria

- [ ] Restarting the process preserves all deployments and resumes in-flight builds.
- [ ] No job ever runs twice concurrently (test proves it).
- [ ] Every infra failure is a tagged error; the DB client is released on shutdown.
