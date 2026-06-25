# OLD.md — Wire a use-case from ports before using Effect

Read this before `exercise.ts`. A use-case orchestrates several dependencies. This exercise implements
`createDeployment` by reading **three ports** — repo, queue, and id generator — without any real IO.

## 1. The problem

`createDeployment(projectId)` must:

1. Verify the project exists.
2. Mint a new deployment id and persist a `QUEUED` record.
3. Enqueue the deployment id for processing.

It needs three capabilities and may fail with `ProjectNotFound` if the project is unknown.

The questions a caller must know are:

- Which services must exist before this runs?
- What happens when the project is missing?
- Can I test the orchestration without a database, queue broker, or UUID library?

Default TypeScript usually hides all three dependencies behind module imports.

## 2. Default TypeScript solution

A fair, idiomatic version many teams write first:

```ts
interface Deployment {
  readonly id: string;
  readonly projectId: string;
  readonly status: string;
}

class ProjectNotFound extends Error {
  constructor(readonly projectId: string) {
    super(`project ${projectId} not found`);
  }
}

// three singleton modules
import { deploymentRepo } from "./repo";
import { deploymentQueue } from "./queue";
import { idGen } from "./id-gen";

async function createDeployment(projectId: string): Promise<Deployment> {
  const exists = await deploymentRepo.projectExists(projectId);
  if (!exists) throw new ProjectNotFound(projectId);

  const id = await idGen.next();
  const dep: Deployment = { id, projectId, status: "QUEUED" };
  await deploymentRepo.create(dep);
  await deploymentQueue.offer(id);
  return dep;
}
```

This compiles. The steps look correct. In production it works.

## 3. What breaks

The signature is:

```ts
(projectId: string) => Promise<Deployment>
```

That only shows success. It hides production facts:

- **Three hidden dependencies:** `deploymentRepo`, `deploymentQueue`, and `idGen` are invisible.
  The type does not say "I need all three."
- **Integration-test trap:** To assert "exactly one create and one offer," tests must hit real
  modules, spy on globals, or rewire imports — fragile and order-dependent.
- **Partial failure opacity:** If `create` succeeds but `offer` throws, the caller sees a rejected
  promise. Nothing in the signature warns that the record might exist without a queue entry.

So the type says "I give you a `Deployment`," but the body says "I also need three services you
cannot see." The caller must read imports and hope test setup matches production wiring.

## 4. Thunk solution by hand

Before Effect, bundle all three services in one environment:

```ts
type Result<A, E> =
  | { readonly _tag: "Ok"; readonly value: A }
  | { readonly _tag: "Err"; readonly error: E };

interface Env {
  readonly repo: {
    readonly projectExists: (id: string) => boolean;
    readonly create: (d: Deployment) => void;
  };
  readonly queue: { readonly offer: (id: string) => void };
  readonly idGen: { readonly next: () => string };
}

type OldEffect<A, E, R> = (env: R) => Result<A, E>;

const createDeploymentOld =
  (projectId: string): OldEffect<Deployment, ProjectNotFound, Env> =>
  ({ repo, queue, idGen }) => {
    if (!repo.projectExists(projectId)) {
      return { _tag: "Err", error: new ProjectNotFound(projectId) };
    }
    const id = idGen.next();
    const dep: Deployment = { id, projectId, status: "QUEUED" };
    repo.create(dep);
    queue.offer(id);
    return { _tag: "Ok", value: dep };
  };
```

Read it as:

> Give me repo + queue + idGen; I sequence check → create → offer, or fail with `ProjectNotFound`.

Tests pass a fake `Env` with recording arrays — no module mutation.

## 5. How this maps to Effect

Effect puts each port in `R` and sequences with `Effect.gen`:

| Hand-written env | Real Effect |
| --- | --- |
| `interface Env { repo, queue, idGen }` | `DeploymentRepo \| DeploymentQueue \| IdGen` in `R` |
| `env.repo.projectExists(...)` | `yield* DeploymentRepo` then `repo.projectExists(...)` |
| `if (!exists) return Err` | `Effect.fail(new ProjectNotFound(...))` |
| sequential steps | `Effect.gen(function* () { ... })` |
| fake env in test | fake `Layer`s over `Ref`s |

Your exercise drills these directly:

```ts
export const createDeployment = (
  projectId: string,
): Effect.Effect<
  Deployment,
  ProjectNotFound,
  DeploymentRepo | DeploymentQueue | IdGen
> =>
  Effect.gen(function* () {
    const repo = yield* DeploymentRepo;
    const queue = yield* DeploymentQueue;
    const idGen = yield* IdGen;
    // check project -> create -> offer
  });
```

Each `yield* Tag` is one port. The union in `R` documents every requirement. Tests provide three fake
layers and read back recorded creates and offers.

## 6. Trade-off

If the use-case is a private helper inside one module and dependencies are always passed as
parameters, plain functions are simpler.

Use Effect ports when:

- The use-case sits on a public API boundary.
- Multiple services must be swapped together in tests.
- You want `R` to list every dependency without reading the body.

## 7. When plain TypeScript is enough

A CLI script that wires `createDeployment(repo, queue, idGen, projectId)` with concrete objects at
the top level does not need tags. The pattern pays off when wiring is deep and tests must replace
implementations locally.

## 8. Nearest contrast

[03-hidden-dependencies](../../../course/contrasts/03-hidden-dependencies.md) — three invisible
imports are three hidden requirements. `DeploymentRepo | DeploymentQueue | IdGen` in `R` is the
contract on the signature.

## 9. Now do the exercise

Open `exercise.ts` and implement `createDeployment`:

- `yield*` all three tags.
- Check project existence; fail `ProjectNotFound` if unknown.
- Create a `QUEUED` deployment and enqueue its id.
- Verify tests: known project → one create + one offer; unknown project → failure, nothing enqueued.
