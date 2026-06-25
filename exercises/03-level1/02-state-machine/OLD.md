# OLD.md — State machine before using Effect

Read this before `exercise.ts`. This exercise is about encoding legal transitions as data and making
illegal ones a typed failure — not a silent mutation or a thrown string.

## 1. The problem

A deployment moves through statuses: `QUEUED → BUILDING → READY` or `BUILDING → FAILED`. Every other
jump is a bug or a bad API call.

You need `transition(deployment, to)` to:

- Return a **new** deployment object on a legal edge (the input must stay unchanged).
- Fail with structured information on an illegal edge (`from`, `to`).

The questions a caller must know are:

- Which transitions are allowed from the current status?
- What happens when someone asks for an illegal one — exception, `null`, or typed failure?

Default TypeScript often hides the failure mode entirely.

## 2. Default TypeScript solution

A fair, idiomatic version many teams write first — mutate in place and throw on bad input:

```ts
type DeploymentStatus = "QUEUED" | "BUILDING" | "READY" | "FAILED";

interface Deployment {
  readonly status: DeploymentStatus;
  readonly logs: ReadonlyArray<string>;
}

const allowed: Record<DeploymentStatus, ReadonlyArray<DeploymentStatus>> = {
  QUEUED: ["BUILDING"],
  BUILDING: ["READY", "FAILED"],
  READY: [],
  FAILED: [],
};

function transition(deployment: Deployment, to: DeploymentStatus): Deployment {
  if (!allowed[deployment.status].includes(to)) {
    throw new Error(`illegal transition ${deployment.status} -> ${to}`);
  }
  deployment.status = to; // often teams mutate — exercise requires immutability
  return deployment;
}

const d: Deployment = { status: "QUEUED", logs: [] };
try {
  transition(d, "READY");
} catch (e) {
  console.log("caught:", (e as Error).message);
}
console.log("still", d.status);
```

Expected output if you mutate:

```text
caught: illegal transition QUEUED -> READY
still QUEUED
```

## 3. What breaks

The signature is:

```ts
(deployment: Deployment, to: DeploymentStatus) => Deployment
```

That only shows success. It hides two production facts:

- **Hidden failure:** `transition` can throw on illegal edges. The return type never admits that.
- **Stringly errors:** `"illegal transition QUEUED -> READY"` is not a discriminant. Callers parse
  messages or use broad `catch (e: any)`.
- **Mutation risk:** Even when you intend immutability, nothing in the type stops `deployment.status = to`.
  Shared references see silent state drift.

So the type says "I always give you a `Deployment`," but the body says "I may throw, and I might
mutate your input." The caller must read the implementation.

## 4. Thunk solution by hand

Before Effect, return a tagged result instead of throwing:

```ts
type Result<A, E> =
  | { readonly _tag: "Ok"; readonly value: A }
  | { readonly _tag: "Err"; readonly error: E };

type InvalidTransition = {
  readonly _tag: "InvalidTransition";
  readonly from: DeploymentStatus;
  readonly to: DeploymentStatus;
};

type OldEffect<A, E> = () => Result<A, E>;

const transitionOld =
  (deployment: Deployment, to: DeploymentStatus): OldEffect<Deployment, InvalidTransition> =>
  () => {
    if (!allowed[deployment.status].includes(to)) {
      return {
        _tag: "Err",
        error: { _tag: "InvalidTransition", from: deployment.status, to },
      };
    }
    return {
      _tag: "Ok",
      value: { ...deployment, status: to },
    };
  };

const input: Deployment = { status: "QUEUED", logs: [] };
console.log(transitionOld(input, "BUILDING")());
console.log(transitionOld(input, "READY")());
console.log("input unchanged:", input.status);
```

Expected output:

```text
{ _tag: 'Ok', value: { status: 'BUILDING', logs: [] } }
{ _tag: 'Err', error: { _tag: 'InvalidTransition', from: 'QUEUED', to: 'READY' } }
input unchanged: QUEUED
```

This is already better than `throw` because:

- Failure is data with `_tag`, `from`, and `to`.
- Success returns a new object; the input is untouched.
- The return type could be written as `Result<Deployment, InvalidTransition>` if you expose it.

## 5. How this maps to Effect

Effect is the same idea with `Effect<Deployment, InvalidTransition>` instead of a manual `Result`:

| Hand-written thunk | Real Effect |
| --- | --- |
| `OldEffect<Deployment, InvalidTransition>` | `Effect.Effect<Deployment, InvalidTransition>` |
| `{ _tag: "Ok", value }` | `Effect.succeed({ ...deployment, status: to })` |
| `{ _tag: "Err", error }` | `Effect.fail(new InvalidTransition({ from, to }))` |
| `{ _tag: "InvalidTransition", ... }` | `Data.TaggedError("InvalidTransition")<{ from, to }>` |
| `allowed[status].includes(to)` | same lookup table in your exercise |

Your exercise drills these directly:

```ts
export class InvalidTransition extends Data.TaggedError("InvalidTransition")<{
  readonly from: DeploymentStatus;
  readonly to: DeploymentStatus;
}> {}

export const transition = (
  deployment: Deployment,
  to: DeploymentStatus,
): Effect.Effect<Deployment, InvalidTransition> =>
  allowed[deployment.status].includes(to)
    ? Effect.succeed({ ...deployment, status: to })
    : Effect.fail(new InvalidTransition({ from: deployment.status, to }));
```

Callers run it with `Effect.runPromise` or inspect `Exit` in tests. Illegal edges become failures
you can match by tag — not strings in a `catch` block.

## 6. Trade-off

For a private helper used once inside a single function, an `if` guard that throws or returns
`null` may be enough.

Use `Effect` + tagged errors when:

- The transition table is part of a public API boundary.
- Callers must handle illegal transitions differently from success.
- You want the error union visible in the signature (`InvalidTransition` in `E`).

A plain `Result` type without Effect works for synchronous code with no async requirements. Effect
adds composition (`pipe`, `gen`, `orDie`, etc.) for the workflows that follow in later exercises.

## 7. Nearest contrast

[02-untyped-errors](../../../course/contrasts/02-untyped-errors.md) — the signature `() => Deployment`
is the same lie as `Promise<Deployment>`: success only, failures invisible. Tagged
`InvalidTransition` in `E` is the honest version.

Also see foundations exercise
[03-tagged-errors](../../01-foundations/03-tagged-errors/OLD.md) for the same tagged-error pattern
applied to deployment creation failures.

## 8. Now do the exercise

Open `exercise.ts` and:

- Fill in the `allowed` lookup table for legal edges.
- Make `transition` return a new object on success and `Effect.fail(new InvalidTransition(...))` on
  illegal edges — never mutate the input, never always-succeed.
