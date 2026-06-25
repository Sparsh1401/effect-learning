# OLD.md — In-memory store before using Effect

Read this before `exercise.ts`. This exercise is about backing a deployment store with safe shared
state and wiring a create flow that fails with typed errors when prerequisites are missing.

## 1. The problem

You need an in-memory deployment store with `put` and `get`, plus a `createDeployment` workflow that:

- Checks the project exists in a known set before inserting.
- Inserts a fresh `QUEUED` deployment and returns it.
- Fails with `ProjectNotFound` when the project is unknown.
- Fails with `DeploymentNotFound` when `get` misses an id.

The questions a caller must know are:

- What failures can `createDeployment` produce?
- What failures can `store.get` produce?
- Is the store safe if multiple effects update it concurrently?

Default TypeScript often uses a plain `Map` and `throw`, hiding both failure modes and concurrency
 hazards.

## 2. Default TypeScript solution

A fair, typical in-memory implementation:

```ts
type DeploymentStatus = "QUEUED" | "BUILDING" | "READY" | "FAILED";

interface Deployment {
  readonly id: string;
  readonly projectId: string;
  readonly status: DeploymentStatus;
}

class ProjectNotFound extends Error {
  constructor(public projectId: string) {
    super(`project not found: ${projectId}`);
  }
}

class DeploymentNotFound extends Error {
  constructor(public id: string) {
    super(`deployment not found: ${id}`);
  }
}

interface DeploymentStore {
  put(d: Deployment): void;
  get(id: string): Deployment;
}

function makeDeploymentStore(): DeploymentStore {
  const map = new Map<string, Deployment>();
  return {
    put(d) {
      map.set(d.id, d);
    },
    get(id) {
      const d = map.get(id);
      if (d === undefined) throw new DeploymentNotFound(id);
      return d;
    },
  };
}

function createDeployment(
  store: DeploymentStore,
  projects: ReadonlySet<string>,
  projectId: string,
  id: string,
): Deployment {
  if (!projects.has(projectId)) {
    throw new ProjectNotFound(projectId);
  }
  const deployment: Deployment = { id, projectId, status: "QUEUED" };
  store.put(deployment);
  return deployment;
}

// demo
const store = makeDeploymentStore();
try {
  createDeployment(store, new Set(["p1"]), "ghost", "d1");
} catch (e) {
  console.log("create failed:", (e as Error).message);
}
try {
  store.get("nope");
} catch (e) {
  console.log("get failed:", (e as Error).message);
}
```

Expected output:

```text
create failed: project not found: ghost
get failed: deployment not found: nope
```

## 3. What breaks

The signatures are:

```ts
createDeployment(...): Deployment
store.get(id: string): Deployment
```

Both say "I always give you a `Deployment`." Neither admits:

- **Hidden failures:** Both can throw. Callers need `try/catch` or they crash.
- **Untyped catch:** `ProjectNotFound` and `DeploymentNotFound` are classes, but the return type
  does not list them. Downstream code cannot exhaustively handle failures without reading the body.
- **Concurrency:** A plain `Map` with read-modify-write from concurrent async work can lose updates
  (same lost-update problem as a plain `let` counter).

So the type says success only; the body says "I throw two different errors and share mutable state."

## 4. Thunk solution by hand

Before Effect, model the store as a serialized cell and return tagged results:

```ts
type Result<A, E> =
  | { readonly _tag: "Ok"; readonly value: A }
  | { readonly _tag: "Err"; readonly error: E };

type ProjectNotFound = { readonly _tag: "ProjectNotFound"; readonly projectId: string };
type DeploymentNotFound = { readonly _tag: "DeploymentNotFound"; readonly id: string };

class OldRef<A> {
  private queue = Promise.resolve();
  constructor(private value: A) {}
  get(): Promise<A> {
    return Promise.resolve(this.value);
  }
  update(f: (a: A) => A): Promise<void> {
    this.queue = this.queue.then(() => {
      this.value = f(this.value);
    });
    return this.queue;
  }
}

type StoreMap = Map<string, Deployment>;

async function makeStoreOld(): Promise<{
  put: (d: Deployment) => Promise<void>;
  get: (id: string) => Promise<Result<Deployment, DeploymentNotFound>>;
}> {
  const ref = new OldRef<StoreMap>(new Map());
  return {
    put: async (d) => ref.update((m) => new Map(m).set(d.id, d)),
    get: async (id) => {
      const m = await ref.get();
      const d = m.get(id);
      return d === undefined
        ? { _tag: "Err", error: { _tag: "DeploymentNotFound", id } }
        : { _tag: "Ok", value: d };
    },
  };
}

async function createDeploymentOld(
  store: Awaited<ReturnType<typeof makeStoreOld>>,
  projects: ReadonlySet<string>,
  projectId: string,
  id: string,
): Promise<Result<Deployment, ProjectNotFound>> {
  if (!projects.has(projectId)) {
    return { _tag: "Err", error: { _tag: "ProjectNotFound", projectId } };
  }
  const deployment: Deployment = { id, projectId, status: "QUEUED" };
  await store.put(deployment);
  return { _tag: "Ok", value: deployment };
}
```

Read it as:

> State updates go through a serialized ref; failures are `Result` values with `_tag`, not thrown strings.

## 5. How this maps to Effect

Effect gives you `Ref`, `HashMap`, and `Effect` as the production version:

| Hand-written model | Real Effect |
| --- | --- |
| `new OldRef(new Map())` | `Ref.make(HashMap.empty<string, Deployment>())` |
| `ref.update(m => newMap)` | `Ref.update(ref, (m) => HashMap.set(m, d.id, d))` |
| `map.get(id)` returning `undefined` | `HashMap.get(m, id)` failing `NoSuchElementException` |
| map missing key to `DeploymentNotFound` | `Effect.catchTag("NoSuchElementException", () => Effect.fail(...))` |
| `Result<Deployment, ProjectNotFound>` | `Effect.Effect<Deployment, ProjectNotFound>` |
| `{ _tag: "ProjectNotFound", ... }` | `Data.TaggedError("ProjectNotFound")<{ projectId }>` |
| sequential async steps | `Effect.gen(function* () { ... })` |

Your exercise wires these directly:

```ts
export const makeDeploymentStore = (): Effect.Effect<DeploymentStore> =>
  Effect.gen(function* () {
    const ref = yield* Ref.make(HashMap.empty<string, Deployment>());
    return {
      put: (d) => Ref.update(ref, (m) => HashMap.set(m, d.id, d)),
      get: (id) =>
        Ref.get(ref).pipe(
          Effect.flatMap((m) => HashMap.get(m, id)),
          Effect.catchTag("NoSuchElementException", () =>
            Effect.fail(new DeploymentNotFound({ id })),
          ),
        ),
    };
  });

export const createDeployment = (
  store: DeploymentStore,
  projects: ReadonlySet<string>,
  projectId: string,
  id: string,
): Effect.Effect<Deployment, ProjectNotFound> =>
  Effect.gen(function* () {
    if (!projects.has(projectId)) {
      return yield* Effect.fail(new ProjectNotFound({ projectId }));
    }
    const deployment: Deployment = { id, projectId, status: "QUEUED" };
    yield* store.put(deployment);
    return deployment;
  });
```

`makeDeploymentStore` returns an `Effect` because creating the ref is itself an effectful setup step.
`createDeployment`'s error channel lists only `ProjectNotFound`; `store.get`'s channel lists
`DeploymentNotFound` — each boundary is honest about what it can fail with.

## 6. Trade-off

A module-level `Map` with sync `get`/`set` is fine for a single-threaded test harness or a CLI that
never runs concurrent updates.

Use `Ref` + `HashMap` when:

- Multiple fibers may read/update the same store.
- Store operations should compose as `Effect` values in larger programs.
- Missing keys should become domain errors (`DeploymentNotFound`), not generic exceptions.

You could keep a plain `Map` and wrap it in `Effect.sync` for a toy version — but you would still
need your own locking for concurrency. `Ref` is the minimal honest choice here.

## 7. Nearest contrast

[03-hidden-dependencies](../../../course/contrasts/03-hidden-dependencies.md) — a module-level `Map`
is a hidden singleton; passing `DeploymentStore` as an explicit capability is the honest dependency
shape (the `R` channel idea applied to storage).

For the shared-state concurrency story, see foundations
[06-ref-counter](../../01-foundations/06-ref-counter/OLD.md) — same `Ref` + `HashMap` pattern,
specialized here for deployments.

## 8. Now do the exercise

Open `exercise.ts` and:

- Implement `makeDeploymentStore` with `Ref.make(HashMap.empty(...))`, real `put`/`get`, and
  `catchTag("NoSuchElementException", ...)` mapping to `DeploymentNotFound`.
- Implement `createDeployment` to guard `projects.has(projectId)`, then `put` a `QUEUED` deployment
  and return it.
