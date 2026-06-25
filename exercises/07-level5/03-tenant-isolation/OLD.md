# OLD.md — Tenant isolation before using Effect

Read this before `exercise.ts`. This exercise is about authorization **after** fetch: tenant A must
never receive tenant B's deployment, even when they guess an id.

## 1. The problem

`getDeploymentForOrg(callerOrgId, deploymentId)` loads a deployment by id. Two orgs can have
unrelated deployments. The repository is org-agnostic — it only knows ids.

The questions a maintainer must answer are:

- What happens when the deployment exists but belongs to another org?
- Is that an expected failure operators can map to HTTP 403?
- Does the error body leak the other tenant's record?

Default TypeScript often returns whatever the repo found.

## 2. Default TypeScript solution

This is the normal version most teams write first:

```ts
interface Deployment {
  readonly id: string;
  readonly orgId: string;
  readonly status: string;
}

const repo = {
  findById: (id: string): Deployment | null =>
    id === "dep_b"
      ? { id: "dep_b", orgId: "org_b", status: "READY" }
      : null,
};

function getDeploymentForOrg(callerOrgId: string, deploymentId: string): Deployment {
  const deployment = repo.findById(deploymentId);
  if (deployment === null) throw new Error("not found");
  // BUG: returns cross-tenant data.
  return deployment;
}

console.log(getDeploymentForOrg("org_a", "dep_b"));
```

Expected output:

```text
{ id: 'dep_b', orgId: 'org_b', status: 'READY' }
```

Org A read org B's deployment — a silent authorization failure.

## 3. What breaks

The signature is:

```ts
(callerOrgId: string, deploymentId: string) => Deployment
```

It hides two production facts:

- **No authorization gate:** `callerOrgId` is ignored (`void callerOrgId` in the starter).
- **Wrong failure shape:** cross-tenant access should be `Forbidden`, not a successful return.

The type says "I give you a `Deployment`," but production requires an org match first.

## 4. Thunk solution by hand

Before Effect, separate fetch from authorization and use explicit errors:

```ts
class Forbidden {
  readonly _tag = "Forbidden";
}
class DeploymentNotFound {
  readonly _tag = "DeploymentNotFound";
  constructor(readonly id: string) {}
}

type Result<A, E> =
  | { readonly _tag: "Ok"; readonly value: A }
  | { readonly _tag: "Err"; readonly error: E };

const getDeploymentForOrgOld = (
  callerOrgId: string,
  deploymentId: string,
  repo: { findById: (id: string) => Deployment | null },
): Result<Deployment, DeploymentNotFound | Forbidden> => {
  const row = repo.findById(deploymentId);
  if (row === null) {
    return { _tag: "Err", error: new DeploymentNotFound(deploymentId) };
  }
  if (row.orgId !== callerOrgId) {
    return { _tag: "Err", error: new Forbidden() };
  }
  return { _tag: "Ok", value: row };
};

console.log(getDeploymentForOrgOld("org_a", "dep_b", repo));
```

Expected output:

```text
{ _tag: 'Err', error: Forbidden { _tag: 'Forbidden' } }
```

Fetch and authorize are separate steps; cross-tenant reads fail with a dedicated error tag.

## 5. How this maps to Effect

Effect keeps the same sequence inside `Effect.gen`:

| Hand-written step | Real Effect |
| --- | --- |
| `repo.findById(id)` | `yield* repo.findById(deploymentId)` |
| `DeploymentNotFound` | already mapped from `NoSuchElementException` in `RepoLive` |
| org mismatch → `Forbidden` | `yield* Effect.fail(new Forbidden())` |
| repo in environment | `yield* TenantRepo` — `R` channel |

Your exercise leaves the authorization gap here:

```ts
export const getDeploymentForOrg = (
  callerOrgId: string,
  deploymentId: string,
): Effect.Effect<Deployment, DeploymentNotFound | Forbidden, TenantRepo> =>
  Effect.gen(function* () {
    const repo = yield* TenantRepo;
    const deployment = yield* repo.findById(deploymentId);
    // TODO: reject deployments owned by a different org.
    void callerOrgId;
    return deployment;
  });
```

After fetch, compare `deployment.orgId` to `callerOrgId`. Fail with `Forbidden` before returning.

## 6. Trade-off

Inlining `if (row.orgId !== callerOrgId) throw ...` in one Express route is fine for a single
endpoint.

Use a typed use-case Effect when:

- The same isolation rule applies across HTTP, RPC, and workers.
- `Forbidden` must map to 403 without retry middleware treating it as transient.
- Tests swap `RepoLive` without changing authorization logic.

## 7. When plain TypeScript is enough

A single-tenant internal tool where every user belongs to one org and the database query already
filters by `orgId` does not need a separate `Forbidden` path in the use-case — the repo enforces
isolation once.

## 8. Nearest contrast

Tenant isolation is typed, expected failure at a boundary — see
[02-untyped-errors](../../../course/contrasts/02-untyped-errors.md). Keeping the repo unaware of
the caller mirrors
[03-hidden-dependencies](../../../course/contrasts/03-hidden-dependencies.md) (repo is a service,
caller context is separate). Chapter:
[07 · Level 5 — Vercel-Grade Reliability & Operations](../../../course/07-level5-vercel-grade.md)
§4 (Multi-tenant authorization).

## 9. Now do the exercise

Open `exercise.ts`. After `repo.findById`, compare `deployment.orgId` to `callerOrgId`. Return
the deployment on match; `Effect.fail(new Forbidden())` on mismatch. Do not leak the other tenant's
data in the error.
