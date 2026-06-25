# OLD.md — Define and serve RPC before using Effect

Read this before `exercise.ts`. This exercise is about a **shared contract**: one interface for
client and server, with typed success and typed `ProjectNotFound` — no throws for domain failures.

## 1. The problem

`CreateDeployment({ projectId })` should return a deployment for known projects and fail with
`ProjectNotFound` for unknown ones. Even in-process, the shape should look like RPC: payload in,
typed result or typed error out.

The questions a caller must know are:

- What success type comes back?
- What error tag means "project missing"?
- Can the client depend on the contract, not handler imports?

Default TypeScript throws or returns `any` from ad-hoc functions.

## 2. Default TypeScript solution

This is the normal version most teams write first:

```ts
interface Deployment {
  readonly id: string;
  readonly projectId: string;
}

function createDeployment(projectId: string): Deployment {
  // BUG: always succeeds, even for unknown projects.
  return { id: `dep_${projectId}`, projectId };
}

console.log(createDeployment("ghost"));
```

Expected output:

```text
{ id: 'dep_ghost', projectId: 'ghost' }
```

Unknown projects get fake deployments — domain failure is invisible.

## 3. What breaks

The signature is:

```ts
(projectId: string) => Deployment
```

It hides the expected failure channel:

- **No `ProjectNotFound`:** callers cannot handle missing projects without reading implementation.
- **Throw-by-default elsewhere:** many codebases `throw new Error("not found")` — untyped across the wire.

The type says "I always give you a `Deployment`," but the domain says some project ids are invalid.

## 4. Thunk solution by hand

Before Effect, model RPC methods as functions returning `Result`:

```ts
class ProjectNotFound {
  readonly _tag = "ProjectNotFound";
  constructor(readonly projectId: string) {}
}

type Result<A, E> =
  | { readonly _tag: "Ok"; readonly value: A }
  | { readonly _tag: "Err"; readonly error: E };

interface DeploymentRpcs {
  readonly CreateDeployment: (payload: {
    readonly projectId: string;
  }) => Result<Deployment, ProjectNotFound>;
}

const makeHandlersOld = (known: ReadonlySet<string>): DeploymentRpcs => ({
  CreateDeployment: ({ projectId }) =>
    known.has(projectId)
      ? { _tag: "Ok", value: { id: `dep_${projectId}`, projectId } }
      : { _tag: "Err", error: new ProjectNotFound(projectId) },
});

const rpc = makeHandlersOld(new Set(["prj_1"]));
console.log(rpc.CreateDeployment({ projectId: "prj_1" }));
console.log(rpc.CreateDeployment({ projectId: "ghost" }));
```

Expected output:

```text
{ _tag: 'Ok', value: { id: 'dep_prj_1', projectId: 'prj_1' } }
{ _tag: 'Err', error: ProjectNotFound { projectId: 'ghost', _tag: 'ProjectNotFound' } }
```

The contract is honest before any network transport exists.

## 5. How this maps to Effect

Effect replaces `Result` with the `E` channel on `Effect`:

| Hand-written RPC | Real Effect |
| --- | --- |
| `Result<Deployment, ProjectNotFound>` | `Effect.Effect<Deployment, ProjectNotFound>` |
| `{ _tag: "Err", error }` | `Effect.fail(new ProjectNotFound({ projectId }))` |
| handler table | `makeHandlers(knownProjects)` returning `DeploymentRpcs` |
| in-process client | `makeDirectClient(handlers)` delegates to same shape |

Your exercise:

```ts
export const makeHandlers = (
  knownProjects: ReadonlySet<string>,
): DeploymentRpcs => ({
  CreateDeployment: ({ projectId }) =>
    // TODO: fail ProjectNotFound when the project is missing.
    Effect.succeed({ id: `dep_${projectId}`, projectId }),
});
```

Check `knownProjects.has(projectId)` — succeed or `Effect.fail(new ProjectNotFound({ projectId }))`.
Do not throw.

## 6. Trade-off

A plain `if (!known.has(id)) throw ...` in one Express route is faster to write.

A shared `DeploymentRpcs` interface pays off when client and server must stay in sync and errors
cross process boundaries with the same tags.

## 7. When plain TypeScript is enough

Internal monolith handlers called only from the same file can use exceptions and a shared type for
the happy path. RPC-shaped contracts matter when you add a second consumer or transport.

## 8. Nearest contrast

Typed domain failures — [02-untyped-errors](../../../course/contrasts/02-untyped-errors.md).
Contract as the single source of truth — chapter:
[08 · Bonus — Effect RPC + ManagedRuntime](../../../course/08-bonus-rpc-managed-runtime.md)
§1 (One contract = the single source of truth).

## 9. Now do the exercise

Open `exercise.ts`. In `makeHandlers`, return `Effect.succeed` for known projects and
`Effect.fail(new ProjectNotFound({ projectId }))` for unknown ones. Success and failure should
round-trip through the direct client.
