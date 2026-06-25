# OLD.md — Readiness before using Effect

Read this before `exercise.ts`. This exercise is about `/readyz`: the endpoint that should fail
when dependencies are down — not just when the Node process is alive.

## 1. The problem

Kubernetes (and load balancers) distinguish **liveness** ("is the process up?") from **readiness**
("can this instance accept traffic?"). Your readiness probe must ping a dependency and fail when
that ping returns false.

The questions a caller must know are:

- What success value means "ready"?
- What typed failure means "dependency down"?
- Which service must exist in the environment to run the check?

Default TypeScript usually returns `"ready"` unconditionally.

## 2. Default TypeScript solution

This is the normal version most teams write first:

```ts
async function pingDb(): Promise<boolean> {
  return false; // dependency is down in this scenario
}

async function readyz(): Promise<string> {
  // BUG: never checks the dependency.
  return "ready";
}

readyz().then(console.log);
pingDb().then(console.log);
```

Expected output:

```text
ready
false
```

The probe says ready while the database ping fails.

## 3. What breaks

The signature is:

```ts
() => Promise<string>
```

It hides two production facts:

- **Hidden failure:** readiness should fail when `ping` is false, but the body always succeeds.
- **Hidden requirement:** the check needs a `Dependency` with a `ping` effect, but nothing in the
  type mentions it.

Traffic keeps routing to a broken instance because the type says "I always give you `ready`."

## 4. Thunk solution by hand

Before Effect, make the dependency explicit and return a `Result`:

```ts
type Result<A, E> =
  | { readonly _tag: "Ok"; readonly value: A }
  | { readonly _tag: "Err"; readonly error: E };

interface Dependency {
  readonly ping: () => boolean;
}

class DependencyDown {
  readonly _tag = "DependencyDown";
  constructor(readonly name: string) {}
}

const makeReadinessOld =
  (dep: Dependency): Result<string, DependencyDown> => {
    if (!dep.ping()) {
      return { _tag: "Err", error: new DependencyDown("db") };
    }
    return { _tag: "Ok", value: "ready" };
  };

console.log(makeReadinessOld({ ping: () => true }));
console.log(makeReadinessOld({ ping: () => false }));
```

Expected output:

```text
{ _tag: 'Ok', value: 'ready' }
{ _tag: 'Err', error: DependencyDown { name: 'db', _tag: 'DependencyDown' } }
```

The broken dependency is visible in the error channel — not a surprise 500 from a thrown string.

## 5. How this maps to Effect

Effect puts success, failure, and requirements in the type:

| Hand-written check | Real Effect |
| --- | --- |
| `dep.ping()` boolean | `yield* dep.ping` as `Effect<boolean>` |
| `{ _tag: "Err", error }` | `Effect.fail(new DependencyDown({ name }))` |
| pass `dep` as argument | `yield* Dependency` from `Context.Tag` |
| swap fake in test | `Effect.provide(HealthyDependency)` / `BrokenDependency` |

Your exercise scaffolds this:

```ts
export const makeReadiness: Effect.Effect<string, DependencyDown, Dependency> =
  // TODO: actually check Dependency.ping and fail when false.
  Effect.succeed("ready");
```

Readiness is `Effect<string, DependencyDown, Dependency>` — succeeds with `"ready"`, fails with
`DependencyDown`, requires `Dependency` in `R`.

## 6. Trade-off

For a toy server with one hardcoded `fetch("http://localhost:5432")`, a plain `if (!ok) process.exit(1)`
in `readyz` is quick.

Use Effect readiness when:

- The same program runs against healthy and broken layers in tests.
- Readiness failures are typed domain errors, not defects.
- Multiple probes share the same dependency tags as the rest of the app.

## 7. When plain TypeScript is enough

A single-process demo where `/readyz` always returns 200 until you manually flip a global flag
does not need `Context.Tag`. A boolean module variable and an `if` in the route handler is enough.

## 8. Nearest contrast

Readiness is the `R` channel plus typed failure in one probe — see
[03-hidden-dependencies](../../../course/contrasts/03-hidden-dependencies.md) for why dependencies
belong in the type, and [02-untyped-errors](../../../course/contrasts/02-untyped-errors.md) for
why `DependencyDown` beats a thrown string. Chapter:
[07 · Level 5 — Vercel-Grade Reliability & Operations](../../../course/07-level5-vercel-grade.md)
§3 (Health & readiness).

## 9. Now do the exercise

Open `exercise.ts`. Replace the unconditional `Effect.succeed("ready")` with a real ping: read
`Dependency`, run `ping`, return `"ready"` on success, `Effect.fail(new DependencyDown(...))` when
false.
