# OLD.md — Extract a port before using Effect

Read this before `exercise.ts`. Level 1 wired a concrete in-memory store directly into use-cases.
This exercise turns that store into a **port** (`Context.Tag`) with an in-memory **adapter** (`Layer`).
Consumers depend on the tag only.

## 1. The problem

`getDeployment(id)` must look up a deployment by id. It needs storage and may fail with
`DeploymentNotFound`.

The questions a caller must know are:

- What do I get if it succeeds?
- What can fail?
- What dependency must exist before I can run it?

Level 1 answered these by importing a concrete module. Level 2 asks: can the use-case depend on an
**interface** while tests and production swap the backing store without changing the use-case?

Default TypeScript usually hides the storage dependency behind a module import.

## 2. Default TypeScript solution

This is a fair, common starting point — a singleton store module imported everywhere:

```ts
interface Deployment {
  readonly id: string;
  readonly status: string;
}

class DeploymentNotFound extends Error {
  constructor(readonly id: string) {
    super(`deployment ${id} not found`);
  }
}

const store = new Map<string, Deployment>();

export const deploymentRepo = {
  create(d: Deployment): void {
    store.set(d.id, d);
  },
  findById(id: string): Deployment {
    const row = store.get(id);
    if (row === undefined) throw new DeploymentNotFound(id);
    return row;
  },
};

function getDeployment(id: string): Deployment {
  return deploymentRepo.findById(id);
}

deploymentRepo.create({ id: "d1", status: "QUEUED" });
console.log(getDeployment("d1"));
try {
  getDeployment("ghost");
} catch (e) {
  console.log("caught:", (e as Error).message);
}
```

Expected output:

```text
{ id: 'd1', status: 'QUEUED' }
caught: deployment ghost not found
```

## 3. What breaks

The signature is:

```ts
(id: string) => Deployment
```

That only shows success. It hides two production facts:

- **Hidden dependency:** `getDeployment` needs `deploymentRepo` (really, the whole `store` module).
  The import is invisible in the type.
- **Hard to swap:** Tests that need an isolated store must mutate the module-level `Map`, reset it
  between tests, or monkey-patch `deploymentRepo`. Production cannot cleanly substitute a Postgres
  adapter without rewriting imports.

So the type says "I give you a `Deployment`," but the body says "I also need this specific module
to exist." The caller must read imports to know the real contract.

## 4. Thunk solution by hand

Before Effect, pass the repo through an environment instead of importing it:

```ts
type Result<A, E> =
  | { readonly _tag: "Ok"; readonly value: A }
  | { readonly _tag: "Err"; readonly error: E };

interface DeploymentRepo {
  readonly create: (d: Deployment) => void;
  readonly findById: (id: string) => Result<Deployment, DeploymentNotFound>;
}

type OldEffect<A, E, R> = (env: R) => Result<A, E>;

const getDeploymentOld =
  (id: string): OldEffect<Deployment, DeploymentNotFound, DeploymentRepo> =>
  (repo) =>
    repo.findById(id);

const testRepo: DeploymentRepo = {
  create: (d) => store.set(d.id, d),
  findById: (id) => {
    const row = store.get(id);
    return row === undefined
      ? { _tag: "Err", error: new DeploymentNotFound(id) }
      : { _tag: "Ok", value: row };
  },
};

testRepo.create({ id: "d1", status: "QUEUED" });
console.log(getDeploymentOld("d1")(testRepo));
console.log(getDeploymentOld("ghost")(testRepo));
```

Read it as:

> Give me a `DeploymentRepo`; when you run me, I either succeed with a `Deployment` or fail with
> `DeploymentNotFound`. The use-case never mentions `Map` or Postgres.

The adapter (`testRepo`) owns the `Map`. The port is the interface.

## 5. How this maps to Effect

Effect puts the repo in `R` and lets the adapter be a `Layer`:

| Hand-written env | Real Effect |
| --- | --- |
| `interface DeploymentRepo` | `Context.Tag("app/DeploymentRepo")` |
| `(env: DeploymentRepo) => Result<A, E>` | `Effect.Effect<A, E, DeploymentRepo>` |
| `Map` in adapter closure | `Ref<HashMap<string, Deployment>>` in `Layer.effect` |
| local fake repo object | `InMemoryDeploymentRepo` layer |
| call with fake env | `Effect.provide(InMemoryDeploymentRepo)` |

Your exercise drills these directly:

```ts
export const getDeployment = (
  id: string,
): Effect.Effect<Deployment, DeploymentNotFound, DeploymentRepo> =>
  Effect.gen(function* () {
    const repo = yield* DeploymentRepo;
    return yield* repo.findById(id);
  });
```

`yield* DeploymentRepo` is the `R` channel: "read the repo service from the environment." The
in-memory adapter allocates a `Ref<HashMap>` inside `Layer.effect` so each provided layer gets fresh
state.

## 6. Trade-off

If a function already accepts `repo` as a direct parameter and you only ever have one implementation,
passing the parameter is enough.

Use a port + layer when:

- The dependency is used deep in an Effect call graph.
- Tests must swap an in-memory fake without mutating globals.
- You want `Effect<Deployment, DeploymentNotFound, DeploymentRepo>` to document the requirement in
  the type.

## 7. When plain TypeScript is enough

A one-file script with a single `Map` passed as a function argument needs no `Context.Tag`. The
port pattern pays off at module boundaries where imports would otherwise tangle production and test
code.

## 8. Nearest contrast

[03-hidden-dependencies](../../../course/contrasts/03-hidden-dependencies.md) — importing
`deploymentRepo` is the same lie as a singleton: the signature hides what must exist before the
function runs. `DeploymentRepo` in `R` is the honest version.

Also see [04-swap-test-layer](../../02-services-and-layers/04-swap-test-layer/OLD.md) for the same
swap-a-fake-layer idea applied to mailers.

## 9. Now do the exercise

Open `exercise.ts` and:

- Implement `InMemoryDeploymentRepo` with `Layer.effect`, a `Ref<HashMap>`, and real `create` /
  `findById` behavior.
- Make `getDeployment` read `DeploymentRepo` and delegate to `findById`.
- Confirm the type is `Effect<Deployment, DeploymentNotFound, DeploymentRepo>` and tests pass with
  the layer provided.
