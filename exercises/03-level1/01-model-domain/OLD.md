# OLD.md — Model the domain before using Effect

Read this before `exercise.ts`. This exercise is about making illegal data hard to construct at the
type level — before any workflow logic exists.

## 1. The problem

You are building a deployment platform. Every record has two string identifiers: a project id and a
deployment id. They look identical at runtime (`"prj_1"`, `"dep_1"`), but they must never be
swapped.

You also need a `Deployment` record with a status, timestamps, logs, and an optional artifact path.
A freshly created deployment should always start in `QUEUED` with empty logs and no artifact.

The questions a maintainer must answer are:

- Can I accidentally pass a project id where a deployment id is expected?
- Does `makeDeployment` always produce a valid initial record?

Default TypeScript usually answers neither question from the type alone.

## 2. Default TypeScript solution

This is a fair, common starting point — nominal clarity via naming, not types:

```ts
type ProjectId = string;
type DeploymentId = string;

type DeploymentStatus = "QUEUED" | "BUILDING" | "READY" | "FAILED";

interface Deployment {
  readonly id: DeploymentId;
  readonly projectId: ProjectId;
  readonly status: DeploymentStatus;
  readonly createdAt: number;
  readonly logs: ReadonlyArray<string>;
  readonly artifactPath: string | null;
}

const makeDeployment = (
  id: DeploymentId,
  projectId: ProjectId,
  now: number,
): Deployment => ({
  id,
  projectId,
  status: "QUEUED",
  createdAt: now,
  logs: [],
  artifactPath: null,
});
```

This compiles. The factory looks correct. Tests pass.

## 3. What breaks

The aliases are documentation only:

```ts
const projectId: ProjectId = "prj_1";
const deploymentId: DeploymentId = projectId; // no error — both are just string
store.get(deploymentId); // fine at compile time even if you swapped them
```

Two production facts are hidden:

- **Interchangeable ids:** `ProjectId` and `DeploymentId` are the same type. A refactor or copy-paste
  can swap them silently.
- **No construction guard:** Nothing stops a caller from building `{ status: "READY", logs: ["??"], artifactPath: "nope" }`
  and calling it a new deployment. The union `"QUEUED" | "BUILDING" | ...` allows any status at any time.

The type says "this is a `Deployment`," but it does not say "this is a *fresh* deployment."

## 4. Thunk solution by hand

Before Effect, you can attach a phantom brand tag yourself so two string types stay distinct:

```ts
declare const ProjectIdBrand: unique symbol;
declare const DeploymentIdBrand: unique symbol;

type ProjectId = string & { readonly [ProjectIdBrand]: true };
type DeploymentId = string & { readonly [DeploymentIdBrand]: true };

const ProjectId = (s: string): ProjectId => s as ProjectId;
const DeploymentId = (s: string): DeploymentId => s as DeploymentId;

// Now this is a compile error:
// const bad: DeploymentId = ProjectId("prj_1");
```

Read it as:

> Same runtime representation (`string`), different compile-time tags — swap them and TypeScript stops you.

For initial state, you can narrow construction with a dedicated factory that returns only the
allowed shape:

```ts
const makeDeployment = (
  id: DeploymentId,
  projectId: ProjectId,
  now: number,
): Deployment => ({
  id,
  projectId,
  status: "QUEUED",
  createdAt: now,
  logs: [],
  artifactPath: null,
});
```

The factory is the single place that knows what "fresh" means. Callers should not spread arbitrary
literals.

## 5. How this maps to Effect

Effect ships the brand machinery you would otherwise hand-roll:

| Hand-written model | Real Effect |
| --- | --- |
| `unique symbol` phantom tag | `Brand.Brand<"ProjectId">` |
| `(s: string) => s as ProjectId` | `Brand.nominal<ProjectId>()` |
| `string & { readonly [Brand]: true }` | `string & Brand.Brand<"ProjectId">` |
| dedicated factory for initial state | `makeDeployment(...)` returning literal fields |

Your exercise wires these directly:

```ts
export type ProjectId = string & Brand.Brand<"ProjectId">;
export const ProjectId = Brand.nominal<ProjectId>();

export type DeploymentId = string & Brand.Brand<"DeploymentId">;
export const DeploymentId = Brand.nominal<DeploymentId>();

export const makeDeployment = (
  id: DeploymentId,
  projectId: ProjectId,
  now: number,
): Deployment => ({
  id,
  projectId,
  status: "QUEUED",
  createdAt: now,
  logs: [],
  artifactPath: null,
});
```

`Brand.nominal()` is the constructor gate: you cannot assign a raw string to a branded id without
going through it. The `Deployment` interface plus `makeDeployment` encode the domain record; brands
encode the id distinction.

## 6. Trade-off

For a one-file script with two ids used once, plain `string` plus careful naming is enough.

Use branded ids when:

- The same primitive appears in many function signatures.
- Swapping two ids would cause subtle production bugs.
- You want refactors to fail at compile time instead of in QA.

Effect's `Brand` module is optional sugar over the phantom-tag pattern — you could write the symbol
version yourself. The exercise uses Effect because the rest of the level-1 track already imports from
`effect`.

## 7. Nearest contrast

No direct entry in [`course/contrasts/`](../../../course/contrasts/README.md) covers nominal typing.
The closest theme is making contracts honest before runtime — same spirit as
[03-hidden-dependencies](../../../course/contrasts/03-hidden-dependencies.md), but applied to *data*
shape rather than service requirements.

## 8. Now do the exercise

Open `exercise.ts` and:

- Keep `ProjectId` and `DeploymentId` as distinct branded strings (already scaffolded — verify they
  do not interchange).
- Fix `makeDeployment` so it returns `status: "QUEUED"`, `logs: []`, and `artifactPath: null`.
