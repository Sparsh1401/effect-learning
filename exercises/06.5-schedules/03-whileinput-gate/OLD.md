# OLD.md — Gate retries by error tag

Read this before `exercise.ts`. A schedule says **when** to retry; a `while` gate says **whether**
the error is retryable.

See [06.5 · Schedules](../../../course/06.5-schedules.md) §5 and
[06 · Level 4 — Scalable Production Architecture](../../../course/06-level4-scalable.md) §3.

## 1. The problem

Jobs fail with `Transient` (network) or `Fatal` (logic/permission). Retrying `Fatal` wastes attempts
and hides bugs.

`retryTransient` must retry up to 5 times **only** while the error is `Transient`. `Fatal` runs once.

The starter retries all errors — same bug as [L4·02 safe-retry](../../06-level4/02-safe-retry/OLD.md).

## 2. Default TypeScript solution

```ts
type AppError = { _tag: "Transient" } | { _tag: "Fatal" };

async function retryTransient<A>(run: () => Promise<A>): Promise<A> {
  for (let i = 0; i <= 5; i++) {
    try {
      return await run();
    } catch (e) {
      const err = e as AppError;
      if (err._tag === "Fatal") throw err;
      if (i === 5) throw err;
    }
  }
  throw new Error("unreachable");
}
```

The gate is an `if` inside the loop — easy to forget when copying the loop elsewhere.

## 3. What breaks

Without the gate, `Fatal` gets six attempts (initial + 5 retries).

Two production facts are hidden:

- **Policy split across concerns** — schedule count vs error taxonomy are separate decisions both
  belong in the retry contract.
- **Untyped catch** in many codebases erases the `_tag` distinction.

## 4. Thunk solution by hand

Separate recurrence cap from error filter:

```ts
function shouldRetry(e: AppError): boolean {
  return e._tag === "Transient";
}

// loop: if (!shouldRetry(err)) throw err;
```

Read it as:

> Two independent guards: "is this error retryable?" and "are attempts left?"

## 5. How this maps to Effect

| Hand-written gate | Real Effect |
| --- | --- |
| `if (err._tag !== "Transient") throw` | `while: (e) => e._tag === "Transient"` on `Effect.retry` |
| attempt cap in loop | `schedule: Schedule.recurs(5)` |
| alternative | `Schedule.whileInput` on the schedule itself |

Your exercise:

```ts
self.pipe(
  Effect.retry({
    schedule: Schedule.recurs(5),
    while: (e) => e._tag === "Transient",
  }),
);
```

`Fatal` fails immediately (one run). `Transient` gets up to five recurrences after the first failure.

## 6. Trade-off

One operation with two error kinds can use an inline `if`.

Use `while` + tagged errors when retry policy is shared and must stay aligned with Level 4 upload
retry rules.

## 7. When plain TypeScript is enough

A script that only ever throws network errors. Mixed transient/permanent failures need an explicit gate.

## 8. Nearest contrast

[02 · Untyped errors](../../../course/contrasts/02-untyped-errors.md) — retrying errors that should
never be retried because failure types were not distinguished at the policy layer.

## 9. Now do the exercise

Open `exercise.ts`. Add `while: (e) => e._tag === "Transient"` to `Effect.retry`. Keep
`Schedule.recurs(5)` as the attempt cap.
