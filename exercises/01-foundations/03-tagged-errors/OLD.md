# OLD.md — Tagged errors before using Effect

Read this before `exercise.ts`. This exercise is about replacing string-sniffed `Error.message`
control flow with a typed error vocabulary.

## 1. The problem

A deployment can fail in several distinct ways:

- The project does not exist.
- The organization is over quota.
- The deployment name is already taken.

The caller must respond differently to each failure. A quota error needs quota data. A missing
project needs a project id. A duplicate name needs the conflicting name.

## 2. Default TypeScript solution

Plain TypeScript often starts with generic `Error` values:

```ts
async function deploy(project: string): Promise<string> {
  if (project === "over-quota") throw new Error("Quota exceeded for org acme (resets in 3600s)");
  if (project === "missing") throw new Error("project not found: " + project);
  if (project === "slow") throw new Error("build timed out after 600s");
  return `deployed ${project}`;
}

async function handle(project: string) {
  try {
    return await deploy(project);
  } catch (e) {
    const msg = (e as Error).message;

    if (msg.includes("Quota exceeded")) {
      const seconds = Number(msg.match(/resets in (\d+)s/)?.[1] ?? 0);
      return `429, retry after ${seconds}s`;
    }
    if (msg.includes("not found")) return "404";
    if (msg.includes("timed out")) return "504";
    return "500 (unrecognized: " + msg + ")";
  }
}
```

Expected behavior:

```text
over-quota -> 429, retry after 3600s
missing -> 404
slow -> 504
```

## 3. What breaks

The discriminator is a human message string. If someone changes `"Quota exceeded"` to
`"Quota limit reached"`, your branch silently stops matching.

The data is also trapped in the string. `resetSeconds` is not a field; it is extracted by regex.

There is no exhaustiveness. A new failure mode falls through to `500` and TypeScript cannot warn you.

## 4. Thunk solution by hand

Before Effect, solve the shape manually with tagged values:

```ts
type Result<A, E> =
  | { readonly _tag: "Ok"; readonly value: A }
  | { readonly _tag: "Err"; readonly error: E };

type OldEffect<A, E> = () => Result<A, E>;

type ProjectNotFound = {
  readonly _tag: "ProjectNotFound";
  readonly projectId: string;
};

type QuotaExceeded = {
  readonly _tag: "QuotaExceeded";
  readonly limit: number;
  readonly current: number;
};

type NameTaken = {
  readonly _tag: "NameTaken";
  readonly name: string;
};

type DeployError = ProjectNotFound | QuotaExceeded | NameTaken;
```

Now failures are data, not messages:

```ts
const failQuota = (): OldEffect<never, DeployError> =>
  () => ({
    _tag: "Err",
    error: { _tag: "QuotaExceeded", limit: 3, current: 3 },
  });

function render(error: DeployError): string {
  switch (error._tag) {
    case "ProjectNotFound":
      return `missing project ${error.projectId}`;
    case "QuotaExceeded":
      return `quota ${error.current}/${error.limit}`;
    case "NameTaken":
      return `name taken: ${error.name}`;
  }
}
```

## 5. How this maps to Effect

Effect uses the same tagged-error idea, usually with `Data.TaggedError`:

```ts
class ProjectNotFound extends Data.TaggedError("ProjectNotFound")<{
  readonly projectId: string;
}> {}

class QuotaExceeded extends Data.TaggedError("QuotaExceeded")<{
  readonly limit: number;
  readonly current: number;
}> {}

class NameTaken extends Data.TaggedError("NameTaken")<{
  readonly name: string;
}> {}
```

Mapping:

| Hand-written thunk | Real Effect |
| --- | --- |
| `OldEffect<A, DeployError>` | `Effect.Effect<A, DeployError>` |
| `{ _tag: "Err", error }` | `Effect.fail(error)` |
| `switch (error._tag)` | `Effect.catchTag` / `Effect.catchTags` |
| union of tagged objects | union in `E` |

The guarantee is the same: callers discriminate by `_tag`, fields are typed, and the error union is
visible in `E`.

## 6. Runnable mini-example

```ts
const create = Effect.fail(new QuotaExceeded({ limit: 3, current: 3 }));

const handled = create.pipe(
  Effect.catchTag("QuotaExceeded", (e) =>
    Effect.succeed(`quota ${e.current}/${e.limit}`),
  ),
);
```

Inside the handler, `e.current` and `e.limit` are real typed fields. No regex. No substring branch.

## 7. Trade-off

Tagged errors cost a named class per situation. For a throwaway script with one failure that just
bubbles up, plain `throw` is fine.

Use tagged errors when a caller must tell failures apart or needs structured data from the failure.

## 8. Now do the exercise

Open `exercise.ts`. Create exactly three tagged errors and make `createDeployment` fail with the
right one in each branch.
