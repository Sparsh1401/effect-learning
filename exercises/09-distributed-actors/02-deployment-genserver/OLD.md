# OLD.md — Deployment genserver before using Effect

Read this before `exercise.ts`. This exercise is about an actor-like **state machine**: legal
transitions only, with `IllegalTransition` for bad command order.

## 1. The problem

A deployment actor starts `QUEUED`. `startBuild` moves to `BUILDING`. `finish` is legal only from
`BUILDING`. Calling `finish` before `startBuild` must fail.

The questions a maintainer must answer are:

- What is the current status?
- Which commands are valid from this state?
- What typed error means "illegal command"?

Default TypeScript sets status without checking the previous state.

## 2. Default TypeScript solution

This is the normal version most teams write first:

```ts
type DeploymentStatus = "QUEUED" | "BUILDING" | "READY" | "FAILED";

let status: DeploymentStatus = "QUEUED";

function finish(): void {
  // BUG: no guard — finish from QUEUED jumps to READY.
  status = "READY";
}

finish();
console.log(status);
```

Expected output:

```text
READY
```

Illegal lifecycle — same bug as unconditional `Ref.set(status, "READY")` in the starter.

## 3. What breaks

The starter:

```ts
startBuild: Ref.set(status, "BUILDING"),
// BUG: finish should be legal only from BUILDING.
finish: Ref.set(status, "READY"),
```

- **Missing transition rules:** any command can fire in any state.
- **No `IllegalTransition`:** callers cannot distinguish domain violations from success.

GenServer-style actors encode rules in the handler, not in ad-hoc setters.

## 4. Thunk solution by hand

Before Effect, centralize transitions with explicit errors:

```ts
class IllegalTransition {
  readonly _tag = "IllegalTransition";
  constructor(
    readonly from: DeploymentStatus,
    readonly command: string,
  ) {}
}

type Result<A, E> =
  | { readonly _tag: "Ok"; readonly value: A }
  | { readonly _tag: "Err"; readonly error: E };

const finishOld = (
  status: DeploymentStatus,
): Result<void, IllegalTransition> => {
  if (status !== "BUILDING") {
    return {
      _tag: "Err",
      error: new IllegalTransition(status, "finish"),
    };
  }
  return { _tag: "Ok", value: undefined };
};

console.log(finishOld("QUEUED"));
console.log(finishOld("BUILDING"));
```

Expected output:

```text
{ _tag: 'Err', error: IllegalTransition { from: 'QUEUED', command: 'finish', ... } }
{ _tag: 'Ok', value: undefined }
```

State machine rules live in one place.

## 5. How this maps to Effect

Effect keeps status in `Ref` and uses `Effect.gen` + conditional logic for transitions:

| Hand-written transition | Real Effect |
| --- | --- |
| read current status | `yield* Ref.get(status)` |
| illegal command | `Effect.fail(new IllegalTransition({ from, command }))` |
| legal update | `yield* Ref.set(status, next)` |
| query | `getStatus: Ref.get(status)` |

Your exercise:

```ts
export const makeDeploymentActor: Effect.Effect<DeploymentActor> = Effect.gen(
  function* () {
    const status = yield* Ref.make<DeploymentStatus>("QUEUED");
    return {
      startBuild: Ref.set(status, "BUILDING"), // should guard QUEUED only
      finish: Ref.set(status, "READY"),        // TODO: BUILDING only
      fail: Ref.set(status, "FAILED"),
      getStatus: Ref.get(status),
    };
  },
);
```

Implement guards: `startBuild` from `QUEUED`; `finish` from `BUILDING`; fail appropriately with
`IllegalTransition`.

## 6. Trade-off

A plain `switch (status)` in one function is readable for four states.

An actor interface pays off when commands multiply and you message a process instead of calling
setters from everywhere.

## 7. When plain TypeScript is enough

A batch job that runs steps sequentially in one async function does not need an actor — local
variables and early returns enforce order.

## 8. Nearest contrast

Typed domain failures for illegal operations —
[02-untyped-errors](../../../course/contrasts/02-untyped-errors.md). Chapter:
[09 · Distributed Effect — Actors, Clusters & GenServer](../../../course/09-distributed-cluster.md)
§2 (GenServer-style state machines).

## 9. Now do the exercise

Open `exercise.ts`. Reject `finish` before `startBuild` with `IllegalTransition`. Legal path:
`startBuild` then `finish` reaches `READY`.
