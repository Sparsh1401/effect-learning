# 03 · Level 1 — The Minimal Working Platform

> **Prerequisites:** modules 00–02.
> **Goal (from the spec):** "Understand the domain and make one deployment flow work locally."
> **Estimated time:** 6–8 hours.
> **Code lives in:** `src/platform/level-1/`. **Exercises:** `exercises/03-level1/01..04`.

This is the first time we build the real thing. Constraints from the course spec:

- Single TypeScript application. In-memory repositories. In-memory queue. Fake build executor.
- Local filesystem (or in-memory) artifact storage. Simple HTTP endpoints (`node:http`).
- **No unnecessary abstraction.** Focus on correct **domain modeling** and **typed errors**.
- Use Effect for core workflows. `runPromise` only at the server entrypoint.

Expected behaviour to make work end-to-end:

1. Create project.
2. Trigger deployment.
3. Run fake build.
4. Store logs.
5. Mark deployment `READY` or `FAILED`.

---

## 1. Model the domain first (types before logic)

The whole spec says "correct domain modeling and typed errors." So we start there.

A `Deployment` has a **status**, and status changes follow a **state machine**:

```
QUEUED  ->  BUILDING  ->  READY
   \            \-------->  FAILED
    \------------------->  CANCELLED   (later levels)
```

Encode status as a literal union (not a free string), and make illegal states unrepresentable:

```ts
export type DeploymentStatus = "QUEUED" | "BUILDING" | "READY" | "FAILED";

export interface Deployment {
  readonly id: DeploymentId; // branded string, not raw string
  readonly projectId: ProjectId;
  readonly status: DeploymentStatus;
  readonly createdAt: number;
  readonly logs: ReadonlyArray<string>;
  readonly artifactPath: string | null;
}
```

We **brand** ids so a `ProjectId` can't be passed where a `DeploymentId` is expected — a free
win against a whole class of bugs. See `domain/deployment.ts` in the source.

---

## 2. Typed errors next

Every expected failure is a tagged error:

```ts
class ProjectNotFound extends Data.TaggedError("ProjectNotFound")<{
  projectId: string;
}> {}
class DeploymentNotFound extends Data.TaggedError("DeploymentNotFound")<{
  deploymentId: string;
}> {}
class InvalidTransition extends Data.TaggedError("InvalidTransition")<{
  from: DeploymentStatus;
  to: DeploymentStatus;
}> {}
class BuildFailed extends Data.TaggedError("BuildFailed")<{ reason: string }> {}
```

`InvalidTransition` is the interesting one: the state machine is enforced by a function that
_returns an Effect that fails_ if the transition is illegal. Illegal transitions become typed
failures, not silent corruption.

---

## 3. The state machine as a pure function

```ts
const allowed: Record<DeploymentStatus, ReadonlyArray<DeploymentStatus>> = {
  QUEUED: ["BUILDING"],
  BUILDING: ["READY", "FAILED"],
  READY: [],
  FAILED: [],
};

export const transition = (
  d: Deployment,
  to: DeploymentStatus,
): Effect.Effect<Deployment, InvalidTransition> =>
  allowed[d.status].includes(to)
    ? Effect.succeed({ ...d, status: to }) // immutable: new object, per coding-style
    : Effect.fail(new InvalidTransition({ from: d.status, to }));
```

Note the **immutability** (a new object, never mutate `d`) — that's both a course rule and what
makes Effect concurrency safe later.

---

## 4. The minimal services

Three tiny services, kept deliberately concrete (no ports yet — that's Level 2):

- `DeploymentStore` — a `Ref<HashMap<DeploymentId, Deployment>>`: `create`, `get`, `update`, `list`.
- `BuildExecutor` — the **fake** build: sleeps, emits a few log lines, randomly succeeds/fails.
- `DeploymentService` — the workflow that ties it together (the "application service").

The core workflow `triggerBuild`:

```ts
const triggerBuild = (id: DeploymentId) =>
  Effect.gen(function* () {
    const store = yield* DeploymentStore;
    const builder = yield* BuildExecutor;

    const queued = yield* store.get(id); // DeploymentNotFound
    const building = yield* transition(queued, "BUILDING"); // InvalidTransition
    yield* store.update(building);

    const result = yield* builder.run(building).pipe(
      // logs + success/fail
      Effect.either, // don't short-circuit; we want to record FAILED
    );

    const final = Either.isRight(result)
      ? yield* transition(
          {
            ...building,
            logs: result.right.logs,
            artifactPath: result.right.artifact,
          },
          "READY",
        )
      : yield* transition({ ...building, logs: result.left.logs }, "FAILED");

    yield* store.update(final);
    return final;
  });
```

Read what this teaches: `Effect.either` converts a failure into a value so we can record a
`FAILED` deployment _instead of_ crashing the workflow. That's a deliberate, typed decision —
the difference between "this error ends the program" and "this error is data I must persist."

---

## 5. HTTP at the edge with `node:http`

Level 1 uses Node's built-in server (no extra deps) wrapped in Effect, so you see how to bridge
a callback API into Effect and run a long-lived root. Endpoints:

- `POST /projects` -> create project
- `POST /projects/:id/deployments` -> create + enqueue a deployment
- `GET  /deployments/:id` -> fetch status + logs

Each handler: parse input, call a `DeploymentService` method, map typed errors to HTTP codes
(`DeploymentNotFound` -> 404, `InvalidTransition` -> 409, defect -> 500). Mapping errors to
responses is its own discipline — we formalize it as an `error-mapper` in Level 2.

`Effect.runFork`/`runPromise` appears **once**, in `main.ts`, to boot the server with the
in-memory layers provided.

---

## 6. Build it yourself

The `src/platform/level-1/` folder contains a **complete, runnable reference**. But you should
build it by doing the exercises in order — each one constructs one piece, with the reference as
the answer key:

| #   | Folder                                     | Builds                                               |
| --- | ------------------------------------------ | ---------------------------------------------------- |
| 1   | `exercises/03-level1/01-model-domain`      | `Deployment`, branded ids, status union              |
| 2   | `exercises/03-level1/02-state-machine`     | `transition` + `InvalidTransition`, exhaustive tests |
| 3   | `exercises/03-level1/03-create-deployment` | `DeploymentStore` (Ref+HashMap) + create flow        |
| 4   | `exercises/03-level1/04-run-fake-build`    | `BuildExecutor` + the `triggerBuild` workflow        |

Then run the whole thing:

```bash
npx tsx src/platform/level-1/main.ts
# in another shell:
curl -XPOST localhost:3000/projects -d '{"name":"web"}'
curl -XPOST localhost:3000/projects/<id>/deployments
curl localhost:3000/deployments/<id>
```

## Completion criteria (Level 1 done)

- [ ] All `exercises/03-level1` tests green.
- [ ] You can create a project, trigger a deploy, and watch it reach `READY` or `FAILED`.
- [ ] Every expected failure is a tagged error; no thrown `Error` in business logic.
- [ ] `runPromise`/`runFork` appears only in `main.ts`.
- [ ] Illegal state transitions are impossible to persist (they fail with `InvalidTransition`).

## What's deliberately wrong with Level 1 (motivates Level 2)

- Services are concrete — you can't swap the store for SQLite without editing business logic.
- No layers/ports, so unit testing the workflow means touching real-ish services.
- Error->HTTP mapping is copy-pasted in each handler.

Fixing these is Level 2. Go to [`04-level2-modular.md`](./04-level2-modular.md) when ready.
