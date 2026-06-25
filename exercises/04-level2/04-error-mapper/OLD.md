# OLD.md — Error mapper before using Effect

Read this before `exercise.ts`. Domain code speaks tagged errors. HTTP speaks status codes. This
exercise implements `toHttp` once so handlers stop copy-pasting `if (e instanceof ...)` blocks.

## 1. The problem

A use-case returns `Effect<A, DomainError>`. At the HTTP boundary you must translate:

- Success → `{ status: 200, body }`
- `ProjectNotFound` / `DeploymentNotFound` → 404
- `InvalidTransition` → 409
- `QuotaExceeded` → 429

The questions a caller must know are:

- Which domain failures map to which status?
- Did I handle every tag, or will one fall through as a 500?

Default TypeScript usually scatters this mapping across handlers.

## 2. Default TypeScript solution

A fair, idiomatic version many teams write first — try/catch per handler:

```ts
class ProjectNotFound extends Error {
  readonly _tag = "ProjectNotFound";
  constructor(readonly projectId: string) {
    super(`project ${projectId} not found`);
  }
}

class InvalidTransition extends Error {
  readonly _tag = "InvalidTransition";
  constructor(readonly from: string, readonly to: string) {
    super(`illegal ${from} -> ${to}`);
  }
}

type DomainError = ProjectNotFound | InvalidTransition; // + others

interface Reply {
  readonly status: number;
  readonly body: unknown;
}

async function createHandler(projectId: string): Promise<Reply> {
  try {
    const body = await createDeployment(projectId);
    return { status: 200, body };
  } catch (e) {
    if (e instanceof ProjectNotFound) return { status: 404, body: e };
    if (e instanceof InvalidTransition) return { status: 409, body: e };
    throw e; // oops — forgot QuotaExceeded
  }
}
```

Each new error tag means editing every handler.

## 3. What breaks

The handler signature is:

```ts
(projectId: string) => Promise<Reply>
```

That promises a reply every time. In practice:

- **Copy-paste drift:** One handler maps `InvalidTransition` to 409; another returns 400. No compiler
  catches the mismatch.
- **Incomplete catch:** A new `QuotaExceeded` tag compiles fine until production returns 500.
- **Stringly discrimination:** `instanceof` breaks across bundle boundaries; `_tag` checks are manual
  and repeated.

So the type says "I always give you a `Reply`," but an unhandled tag means "I might throw instead."
The mapping table lives in comments, not in one enforced place.

## 4. Thunk solution by hand

Before Effect, centralize mapping on a tagged `Result`:

```ts
type Result<A, E> =
  | { readonly _tag: "Ok"; readonly value: A }
  | { readonly _tag: "Err"; readonly error: E };

function toHttpOld<A>(result: Result<A, DomainError>): Reply {
  if (result._tag === "Ok") {
    return { status: 200, body: result.value };
  }
  switch (result.error._tag) {
    case "ProjectNotFound":
    case "DeploymentNotFound":
      return { status: 404, body: result.error };
    case "InvalidTransition":
      return { status: 409, body: result.error };
    case "QuotaExceeded":
      return { status: 429, body: result.error };
  }
}
```

Read it as:

> One function owns the status-code table. Match on `_tag`, not message strings.

Adding a tag without a branch becomes a TypeScript exhaustiveness error if you use `switch` with
`never` checking.

## 5. How this maps to Effect

Effect keeps the domain effect typed and maps at the boundary with `catchTags`:

| Hand-written Result | Real Effect |
| --- | --- |
| `Result<A, DomainError>` | `Effect.Effect<A, DomainError>` |
| `if (result._tag === "Ok")` | `Effect.map(effect, (body) => ({ status: 200, body }))` |
| `switch (error._tag)` | `Effect.catchTags({ ProjectNotFound: ..., ... })` |
| exhaustiveness on `switch` | after all tags handled, `E` becomes `never` → `Effect<Reply>` |
| `TaggedError` classes | `Data.TaggedError("ProjectNotFound")` |

Your exercise drills these directly:

```ts
export const toHttp = <A>(
  effect: Effect.Effect<A, DomainError>,
): Effect.Effect<Reply> =>
  effect.pipe(
    Effect.map((body) => ({ status: 200, body })),
    Effect.catchTags({
      ProjectNotFound: (e) => Effect.succeed({ status: 404, body: e }),
      DeploymentNotFound: (e) => Effect.succeed({ status: 404, body: e }),
      InvalidTransition: (e) => Effect.succeed({ status: 409, body: e }),
      QuotaExceeded: (e) => Effect.succeed({ status: 429, body: e }),
    }),
  );
```

Each handler returns `Effect.succeed({ status, body: e })` — the domain failure becomes a successful
HTTP reply. After all tags are handled, the outer effect cannot fail with `DomainError`.

## 6. Trade-off

If you have one route and two errors, inline `catch` in the handler is fine.

Use a shared `toHttp` when:

- Many handlers share the same domain error union.
- Status codes must stay consistent across the API.
- You want the mapping table in one file, tested once.

## 7. When plain TypeScript is enough

A small REST service with three routes and one error type can map inline. The middleware pattern pays
off when `DomainError` grows and every handler would otherwise duplicate the same `switch`.

## 8. Nearest contrast

[02-untyped-errors](../../../course/contrasts/02-untyped-errors.md) — broad `try/catch` hides which
failures exist. Tagged errors in `E` plus `catchTags` make expected failures explicit and mappable.

Also see foundations [03-tagged-errors](../../01-foundations/03-tagged-errors/OLD.md) for defining
the tagged error classes this mapper consumes.

## 9. Now do the exercise

Open `exercise.ts` and implement `toHttp`:

- Map success to `{ status: 200, body }`.
- Map each tagged error to its status code with `Effect.catchTags`.
- Confirm the result type is `Effect<Reply>` (no remaining `DomainError`). Tests green.
