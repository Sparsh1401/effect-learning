# OLD.md — Record build failure before using Effect

Read this before `exercise.ts`. This exercise ties the state machine and builder together. The key
idea: a build failure is **data persisted on the deployment**, not a crashed workflow.

## 1. The problem

`runBuild(deployment, builder)` should:

1. Transition `QUEUED → BUILDING`.
2. Run the provided `builder`.
3. On success: attach logs and artifact, transition to `READY`.
4. On builder failure: attach logs, transition to `FAILED`.
5. **Never fail** — `runBuild` returns `Effect<Deployment>` with `E = never`.

The builder *can* fail with `BuildFailed`. That is expected. But the outer workflow must absorb that
failure into terminal state instead of letting it escape to the caller.

The questions a caller must know are:

- Will I always get a terminal deployment back?
- Or might the build error bubble up as an exception / rejected promise?

Default TypeScript usually lets builder failures crash the whole function.

## 2. Default TypeScript solution

A fair async version many teams write first:

```ts
type DeploymentStatus = "QUEUED" | "BUILDING" | "READY" | "FAILED";

interface Deployment {
  readonly id: string;
  readonly status: DeploymentStatus;
  readonly logs: ReadonlyArray<string>;
  readonly artifactPath: string | null;
}

class BuildFailed extends Error {
  constructor(
    public reason: string,
    public logs: ReadonlyArray<string>,
  ) {
    super(reason);
  }
}

interface Builder {
  run(d: Deployment): Promise<{ logs: ReadonlyArray<string>; artifactPath: string }>;
}

function transition(d: Deployment, to: DeploymentStatus): Deployment {
  // ... same allowed-table logic; throws on illegal edge
  return { ...d, status: to };
}

async function runBuild(deployment: Deployment, builder: Builder): Promise<Deployment> {
  const building = transition(deployment, "BUILDING");
  const result = await builder.run(building); // throws BuildFailed on failure
  return transition(
    { ...building, logs: result.logs, artifactPath: result.artifactPath },
    "READY",
  );
}

const queued: Deployment = {
  id: "d1",
  status: "QUEUED",
  logs: [],
  artifactPath: null,
};

const failBuilder: Builder = {
  run: async () => {
    throw new BuildFailed("compile error", ["oops"]);
  },
};

runBuild(queued, failBuilder)
  .then((d) => console.log("terminal:", d.status))
  .catch((e) => console.log("workflow crashed:", (e as Error).message));
```

Expected output:

```text
workflow crashed: compile error
```

The deployment never reaches `FAILED`. The caller sees a rejected promise instead of a terminal record.

## 3. What breaks

The signature is:

```ts
(deployment: Deployment, builder: Builder) => Promise<Deployment>
```

It promises a terminal deployment every time. In practice:

- **Failure escapes:** `BuildFailed` propagates out. The deployment stays stuck at `BUILDING` (or never
  persisted). Downstream code must `catch` to avoid crashing.
- **Two failure channels:** Builder failures and transition bugs both arrive as thrown errors. Callers
  cannot tell "expected build failure" from "state machine is broken."
- **No persistence contract:** Nothing forces you to write `FAILED` with logs before returning. Easy to
  forget in a `catch` block.

So the type says "I always give you a `Deployment`," but builder failure means "I might throw instead."

## 4. Thunk solution by hand

Before Effect, branch on a `Result` from the builder and always return success from the outer function:

```ts
type Result<A, E> =
  | { readonly _tag: "Ok"; readonly value: A }
  | { readonly _tag: "Err"; readonly error: E };

type BuildFailed = {
  readonly _tag: "BuildFailed";
  readonly reason: string;
  readonly logs: ReadonlyArray<string>;
};

type OldEffect<A, E = never> = () => Result<A, E>;

const runBuildOld =
  (deployment: Deployment, builder: Builder): OldEffect<Deployment> =>
  async () => {
    const building = transition(deployment, "BUILDING");
    const buildResult = await builder.run(building).then(
      (value) => ({ _tag: "Ok", value }) as const,
      (error) => ({ _tag: "Err", error }) as const,
    );

    if (buildResult._tag === "Ok") {
      return {
        _tag: "Ok",
        value: transition(
          {
            ...building,
            logs: buildResult.value.logs,
            artifactPath: buildResult.value.artifactPath,
          },
          "READY",
        ),
      };
    }

    return {
      _tag: "Ok",
      value: transition({ ...building, logs: buildResult.error.logs }, "FAILED"),
    };
  };
```

Read it as:

> The builder's failure is **internal**. The outer function always succeeds with a terminal deployment.
> `BuildFailed` never appears in the outer error type.

## 5. How this maps to Effect

Effect uses `Effect.either` to turn inner failure into data you can branch on:

| Hand-written model | Real Effect |
| --- | --- |
| `.then(ok, err)` wrapping builder | `Effect.either(builder.run(building))` |
| `if (result._tag === "Ok")` | `Either.isRight(result)` |
| outer always `Ok` | `Effect.Effect<Deployment>` — `E = never` |
| illegal transition = bug | `transition(...).pipe(Effect.orDie)` |
| `BuildFailed` stays inside branch | never yielded — absorbed into `FAILED` state |
| sequential steps | `Effect.gen(function* () { ... })` |

Your exercise drills these directly:

```ts
export const runBuild = (
  deployment: Deployment,
  builder: Builder,
): Effect.Effect<Deployment> =>
  Effect.gen(function* () {
    const building = yield* transition(deployment, "BUILDING").pipe(Effect.orDie);
    const result = yield* Effect.either(builder.run(building));
    if (Either.isRight(result)) {
      return yield* transition(
        {
          ...building,
          logs: result.right.logs,
          artifactPath: result.right.artifactPath,
        },
        "READY",
      ).pipe(Effect.orDie);
    }
    return yield* transition(
      { ...building, logs: result.left.logs },
      "FAILED",
    ).pipe(Effect.orDie);
  });
```

- `Effect.either` captures `BuildFailed` as `Either.left` without failing the outer effect.
- `Effect.orDie` on `transition` says: if we hit `InvalidTransition` here, the state machine is
  broken — that is a **defect**, not an expected business outcome.
- The return type `Effect<Deployment>` (no `E`) documents the guarantee: callers always get a
  terminal deployment.

## 6. Trade-off

If the caller is a one-off script that should stop on build failure, letting `BuildFailed` throw or
fail the effect is simpler.

Use the absorb-into-state pattern when:

- Deployments are long-lived records that must always end in `READY` or `FAILED`.
- UIs and APIs poll status — they need a row to update, not a 500 from an unhandled rejection.
- Build failure is an expected outcome, not a workflow crash.

Plain `try/catch` around `await builder.run(...)` can persist `FAILED` too — Effect just makes the
"outer never fails" contract visible in the type and gives you `either`/`orDie` instead of manual
rethrow logic.

## 7. Nearest contrast

[02-untyped-errors](../../../course/contrasts/02-untyped-errors.md) — the same distinction between
**expected failure** (`BuildFailed`, like `CardDeclined`) and **defect** (`InvalidTransition` at
the wrong state, like a `TypeError`). Here you handle the expected case by recording state; you mark
the impossible transition as a defect with `orDie`.

Also see foundations [04-catch-and-recover](../../01-foundations/04-catch-and-recover/OLD.md) for
selective recovery — this exercise is the inverse: recover *everything* from the builder, recover
*nothing* from the outer signature.

## 8. Now do the exercise

Open `exercise.ts` and implement `runBuild`:

- Transition to `BUILDING` (use `Effect.orDie` — should always be legal from `QUEUED`).
- Run `builder.run` under `Effect.either`.
- Branch to `READY` (with artifact + logs) or `FAILED` (with logs).
- Ensure `runBuild` never fails — tests run it with `Effect.runPromise` for both builders.
