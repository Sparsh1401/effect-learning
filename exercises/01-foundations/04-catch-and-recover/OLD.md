# OLD.md — Catch one failure before using Effect

Read this before `exercise.ts`. This exercise teaches selective recovery: handle one failure and let
the rest remain visible.

## 1. The problem

Some failures are recoverable. Others are not.

For this exercise:

- `Transient` should recover to `"recovered"`.
- `Fatal` should stay a failure.

The important part is not just handling `Transient`; it is proving that `Fatal` is still unhandled.

## 2. Default TypeScript solution

Plain TypeScript uses `try/catch`, an `instanceof` check, and manual rethrow:

```ts
class QuotaExceeded extends Error {
  constructor(public resetSeconds: number) {
    super("quota exceeded");
  }
}

class ProjectNotFound extends Error {}

async function deploy(kind: string): Promise<string> {
  if (kind === "quota") throw new QuotaExceeded(3600);
  if (kind === "missing") throw new ProjectNotFound("nope");
  return "deployed";
}

async function handle(kind: string): Promise<string> {
  try {
    return await deploy(kind);
  } catch (e) {
    if (e instanceof QuotaExceeded) {
      return `429, retry after ${e.resetSeconds}s`;
    }
    throw e;
  }
}
```

## 3. What breaks

Two things are manual:

- You must remember `throw e` for failures you did not handle.
- The function type still says `Promise<string>`, so the remaining `ProjectNotFound` failure is not
  visible to the caller.

If you forget the rethrow, you swallow failures by accident. If you keep it, TypeScript still cannot
tell the next caller what remains.

## 4. Thunk solution by hand

Here is the same idea using a tiny `Result` model:

```ts
type Result<A, E> =
  | { readonly _tag: "Ok"; readonly value: A }
  | { readonly _tag: "Err"; readonly error: E };

type OldEffect<A, E> = () => Result<A, E>;

type Transient = { readonly _tag: "Transient" };
type Fatal = { readonly _tag: "Fatal" };
```

Selective recovery means transforming only one error case:

```ts
const catchTransient = <A>(
  effect: OldEffect<A, Transient | Fatal>,
): OldEffect<A | string, Fatal> =>
  () => {
    const result = effect();

    if (result._tag === "Ok") return result;

    if (result.error._tag === "Transient") {
      return { _tag: "Ok", value: "recovered" };
    }

    return { _tag: "Err", error: result.error };
  };
```

Notice the type changed from `Transient | Fatal` to just `Fatal`. That is the key idea.

## 5. How this maps to Effect

Effect gives this operation a name:

```ts
risky(n).pipe(
  Effect.map((value) => `ok:${value}`),
  Effect.catchTag("Transient", () => Effect.succeed("recovered")),
);
```

Mapping:

| Hand-written thunk | Real Effect |
| --- | --- |
| inspect `result.error._tag` | `Effect.catchTag("Transient", ...)` |
| return `Ok("recovered")` | `Effect.succeed("recovered")` |
| return unhandled `Fatal` | leave `Fatal` in `E` |
| error type narrows manually | `catchTag` subtracts the handled tag from `E` |

## 6. Runnable mini-example

```ts
const handled = risky(0).pipe(
  Effect.catchTag("Transient", () => Effect.succeed("recovered")),
);
```

If `risky(0)` fails with `Transient`, the result succeeds with `"recovered"`. If it fails with
`Fatal`, the result still fails. The type should prove that by being `Effect<string, Fatal>`.

## 7. Trade-off

If you truly want to collapse every failure into one fallback, a broad `catch` or `catchAll` is fine.

Use `catchTag` when each error means something different and unhandled failures must stay visible.

## 8. Now do the exercise

Open `exercise.ts`. Use `Effect.map` for success and `Effect.catchTag("Transient", ...)` for the one
recoverable failure. Do not use `catchAll`.
