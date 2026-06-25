# OLD.md — Retry only what can succeed

Read this before `exercise.ts`. Blind retries are worse than no retries — this exercise makes the
retry predicate explicit before you reach for `Schedule`.

See [06 · Level 4 — Scalable Production Architecture](../../../course/06-level4-scalable.md) §3.

## 1. The problem

An artifact upload can fail for three distinct reasons:

- `StorageTransient` — network blip, 503, timeout. Safe to retry.
- `Unauthorized` — bad credentials. Retrying will never succeed.
- `QuotaExceeded` — org limit hit. Retrying hammers billing and logs.

The starter code retries **every** failure four times. That wastes time, money, and audit trail on
errors that are expected business outcomes.

The questions a caller must answer are:

- Which error tags get another attempt?
- How many times?

Default TypeScript hides both behind `catch` + a counter loop.

## 2. Default TypeScript solution

```ts
type UploadError =
  | { _tag: "StorageTransient" }
  | { _tag: "Unauthorized" }
  | { _tag: "QuotaExceeded" };

async function upload(): Promise<string> {
  throw { _tag: "Unauthorized" } as UploadError;
}

async function retryUpload(max = 4): Promise<string> {
  let last: unknown;
  for (let i = 0; i <= max; i++) {
    try {
      return await upload();
    } catch (e) {
      last = e;
    }
  }
  throw last;
}

retryUpload().catch((e) => console.log("failed after", 5, "attempts:", e));
```

Output:

```text
failed after 5 attempts: { _tag: 'Unauthorized' }
```

## 3. What breaks

The loop retries **everything**. `Unauthorized` ran five times even though attempt 2–5 could never
succeed.

Two production facts are hidden:

- **No error discrimination:** the loop treats a permission failure like a network timeout.
- **Retry budget is untyped:** callers cannot see "retries only `StorageTransient`" from the signature.

That is how you get banned API keys and noisy logs from "helpful" retry logic.

## 4. Thunk solution by hand

Before Effect, put the predicate in the loop:

```ts
const isTransient = (e: UploadError) => e._tag === "StorageTransient";

async function retryUploadSafe(
  upload: () => Promise<string>,
  max = 4,
): Promise<string> {
  let attempt = 0;
  while (true) {
    try {
      return await upload();
    } catch (e) {
      const err = e as UploadError;
      if (!isTransient(err) || attempt >= max) throw err;
      attempt += 1;
    }
  }
}
```

Read it as:

> Retry only while the error matches the predicate **and** budget remains.

`Unauthorized` fails on the first catch. `StorageTransient` gets up to four more tries.

## 5. How this maps to Effect

Effect encodes the same predicate on `Effect.retry`:

| Hand-written loop | Real Effect |
| --- | --- |
| `for` + `catch` + counter | `Effect.retry(effect, { times, while })` |
| `if (!isTransient(err)) throw` | `while: (e) => e._tag === "StorageTransient"` |
| untyped `throw` | tagged errors in the `E` channel |

Your exercise fixes the bug:

```ts
Effect.retry(upload, {
  times: 4,
  while: (error) => error._tag === "StorageTransient",
});
```

The `while` option is the gate. Chapter [06.5 · Schedules](../../../course/06.5-schedules.md) later
replaces `{ times }` with composable `Schedule` values — same idea, richer timing.

## 6. Trade-off

For a one-off script with a single known-flaky HTTP call, a three-line `while` loop is fine.

Use typed retry + predicate when:

- Multiple error classes share one operation.
- Operators must never retry auth, validation, or quota failures.
- Retry policy will grow (backoff, jitter, caps) and needs to be a named value.

## 7. When plain TypeScript is enough

A local dev tool that retries a fetch twice with fixed delay and no error taxonomy does not need
Effect. A multi-tenant upload pipeline does.

## 8. Nearest contrast

[02 · Untyped errors](../../../course/contrasts/02-untyped-errors.md) — the same mistake of treating
every failure the same because the type system did not distinguish them.

## 9. Now do the exercise

Open `exercise.ts`. Add a `while` predicate so only `StorageTransient` is retried. Keep
`Unauthorized` and `QuotaExceeded` on a single attempt.
