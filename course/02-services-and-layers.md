# 02 · Services & Layers — Dependency Injection That Can't Lie

> **Prerequisite:** [`01-foundations.md`](./01-foundations.md).
> **Objective:** define service contracts with `Context.Tag` / `Effect.Service`, implement
> them as `Layer`s, compose layers, swap implementations for tests, and manage resources with
> `Scope`.
> **Estimated time:** 3–4 hours.
> **Exercises:** `exercises/02-services-and-layers/01..05`.

This module is the spine of the whole platform. Everything from Level 2 on is "define a port,
implement it as a layer, wire it at the edge."

> **▶ Read the contrasts first.** This module fixes two plain-TS pains:
> hidden/global dependencies → [Contrast 03](./contrasts/03-hidden-dependencies.md);
> leaked resources on a throw or interrupt → [Contrast 04](./contrasts/04-resource-cleanup.md).
> (See the [Triptych template](./_triptych-template.md) for the pattern.)

---

## 1. The problem DI solves

> **The pain this answers:** [Contrast 03 — Hidden dependencies](./contrasts/03-hidden-dependencies.md).
> A singleton `import { db }` is invisible in the type and untestable without monkey-patching.
> The `Context.Tag` + `Layer` machinery below is exactly the seam that pain was missing.

In Level 1 we'll hardcode an in-memory store inside a service. That's fine to _learn_, but it
means business logic is welded to a specific storage. We want:

- `DeploymentRepo` the **contract** (the port): "you can save and find deployments."
- `InMemoryDeploymentRepo`, `SqliteDeploymentRepo` the **implementations** (adapters).
- Business logic depending only on the contract, never the adapter.

Effect encodes the contract in the `R` channel and supplies the implementation with a `Layer`.

---

## 2. A service contract: `Context.Tag`

A `Tag` is a typed key into the context. It has an _interface_ (the shape) and an _identity_
(a unique string).

```ts
import { Context, Effect } from "effect";

interface DeploymentRepo {
  readonly save: (d: Deployment) => Effect.Effect<void, DbError>;
  readonly findById: (
    id: string,
  ) => Effect.Effect<Deployment, DeploymentNotFound | DbError>;
}

// The Tag: first type arg = self, second = the interface.
class DeploymentRepoTag extends Context.Tag("app/DeploymentRepo")<
  DeploymentRepoTag,
  DeploymentRepo
>() {}
```

Use it by `yield*`-ing the tag to pull the implementation out of context:

```ts
const getDeployment = (id: string) =>
  Effect.gen(function* () {
    const repo = yield* DeploymentRepoTag; // <- requires DeploymentRepoTag in R
    return yield* repo.findById(id);
  });
// Effect<Deployment, DeploymentNotFound | DbError, DeploymentRepoTag>
//                                                  ^^^^^^^^^^^^^^^^^ R tracks the dependency
```

The dependency is now in `R`. You cannot run this until you provide a `DeploymentRepo`.

---

## 3. `Effect.Service` — the ergonomic shortcut

Defining a tag + an interface + a default layer separately is verbose. `Effect.Service` bundles
all three. This is the modern default for most services (Lucas Barake's repo uses it for
stateful repositories):

```ts
import { Effect } from "effect";

class Clock extends Effect.Service<Clock>()("app/Clock", {
  // `effect` builds the implementation; its R becomes a dependency of the layer
  effect: Effect.gen(function* () {
    return {
      now: Effect.sync(() => Date.now()),
    };
  }),
  // or `sync`/`succeed` for dependency-free impls; `accessors: true` to call Clock.now directly
}) {}

// You get for free:
//   Clock              — the Tag (use as `yield* Clock`)
//   Clock.Default      — a Layer providing the live implementation
```

Choose:

- **`Effect.Service`** for concrete services that own one default implementation (repos, clients).
- **`Context.Tag`** when you want the contract fully separate from _all_ implementations (true
  ports/adapters with several swappable layers). We use both; Level 2 leans on `Context.Tag`
  for ports.

---

## 4. `Layer` — building and wiring implementations

A `Layer<ROut, E, RIn>` is a _recipe to construct_ services `ROut`, possibly needing `RIn` and
possibly failing with `E` during construction (e.g. opening a DB connection).

```ts
import { Layer } from "effect";

const InMemoryDeploymentRepo = Layer.effect(
  DeploymentRepoTag,
  Effect.gen(function* () {
    const store = yield* Ref.make(HashMap.empty<string, Deployment>());
    return DeploymentRepoTag.of({
      save: (d) => Ref.update(store, HashMap.set(d.id, d)),
      findById: (id) =>
        Ref.get(store).pipe(
          Effect.flatMap(HashMap.get(id)), // Option
          Effect.catchTag("NoSuchElementException", () =>
            Effect.fail(new DeploymentNotFound({ deploymentId: id })),
          ),
        ),
    });
  }),
);
// Layer<DeploymentRepoTag>
```

Layer constructors:

- `Layer.succeed(Tag, impl)` — static, dependency-free implementation.
- `Layer.effect(Tag, effect)` — implementation built by an effect (needs setup / other services).
- `Layer.scoped(Tag, effect)` — implementation that owns a **resource** (see §6).

Composition:

- `Layer.merge(a, b)` — both layers, side by side.
- `Layer.provide(a, b)` — feed `b`'s output into `a`'s requirements (wiring a dependency graph).
- `Layer.provideMerge` — provide _and_ keep the provided layer in the output.

A real app has one `AppLive = Layer.mergeAll(RepoLive, QueueLive, StorageLive, ...)` assembled
at the edge, then `Effect.provide(program, AppLive)`.

---

## 5. Swapping implementations for tests

The entire point. Same business logic, different layer:

```ts
// production
program.pipe(Effect.provide(SqliteDeploymentRepo), Effect.runPromise);

// test — no DB, deterministic
program.pipe(Effect.provide(InMemoryDeploymentRepo), Effect.runPromise);
```

No mocking library. A "mock" is just another `Layer` you write by hand, fully type-checked
against the contract. If the contract changes, your fakes fail to compile — which is exactly
what you want.

---

## 6. `Scope` — resources that always get released

> **The pain this answers:** [Contrast 04 — No resource cleanup](./contrasts/04-resource-cleanup.md).
> A `throw` between `open` and `close` leaks the handle, and `try/finally` doesn't cover interruption.
> `acquireRelease` inside a `Scope` makes "always release" the default — read the leak first.

A `Scope` is the lifetime that owns finalizers. `Effect.acquireRelease(acquire, release)`
registers a resource whose `release` runs on **success, failure, or interruption** — no leaks.

```ts
const dbConnection = Effect.acquireRelease(
  openConnection, // acquire: Effect<Conn, DbError>
  (conn) => Effect.promise(() => conn.close()), // release: always runs
);

const DatabaseLive = Layer.scoped(DatabaseTag, dbConnection);
```

`Layer.scoped` ties the resource's lifetime to the application's lifetime: when the app shuts
down (or the layer is torn down), connections close cleanly. This is how Level 3+ manages
DB pools, the worker fiber, queues, and live-log streams. Forgetting `Scope` is the #1 source
of leaked connections and zombie fibers — Effect makes "always release" the default.

Related: `Effect.ensuring(finalizer)` (run no matter how this effect ends), `Effect.onInterrupt`
(run only on cancellation), `Effect.addFinalizer`.

---

## Exercises

| #   | Folder                 | Skill                                                        |
| --- | ---------------------- | ------------------------------------------------------------ |
| 1   | `01-first-service`     | Define a `Context.Tag` and consume it                        |
| 2   | `02-effect-service`    | Same service via `Effect.Service`; use `.Default`            |
| 3   | `03-layer-composition` | Wire a service that depends on another via `Layer.provide`   |
| 4   | `04-swap-test-layer`   | Provide a fake layer to test logic with no real IO           |
| 5   | `05-scope-resource`    | Prove a finalizer runs on success, failure, and interruption |

```bash
npx vitest run exercises/02-services-and-layers
```

## Common mistakes

- Calling `Effect.runPromise` inside a service to "get the dependency." Never — `yield*` the tag.
- Building the `AppLive` layer deep in business code. Assemble it once, at the edge.
- Using `Layer.effect` for something holding a resource. Use `Layer.scoped` so it's released.
- Putting the implementation's dependencies in the _consumer's_ `R` by accident — `Layer.provide`
  them into the layer so consumers only see the contract.

## Completion criteria

- [ ] You can define a port with `Context.Tag` and two layers implementing it.
- [ ] You can explain `Layer.provide` vs `Layer.merge`.
- [ ] You can demonstrate a `Scope` finalizer firing on interruption.
