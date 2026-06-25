# OLD.md — Retry the work, not the Promise

Read this before `exercise.ts`. This exercise is about the difference between retrying a settled
value and retrying a lazy recipe.

It extends the Promise eagerness contrast: first learn what can be re-run, then learn what should be
re-run.

## 1. The problem

You have a flaky payment gateway. A timeout is transient and worth retrying. A declined card is a
business result and should not be retried.

Before that policy even matters, you must understand what retry is retrying.

## 2. Default TypeScript solution

This helper looks reasonable but is broken:

```ts
let attempts = 0;

function flaky(): Promise<number> {
  attempts++;
  return attempts < 3 ? Promise.reject(new Error("blip")) : Promise.resolve(42);
}

async function retry<T>(p: Promise<T>, times: number): Promise<T> {
  let lastErr: unknown;
  for (let i = 0; i < times; i++) {
    try {
      return await p;
    } catch (e) {
      lastErr = e;
    }
  }
  throw lastErr;
}

async function main() {
  const promise = flaky();
  await retry(promise, 3).catch((e) =>
    console.log("still failed:", (e as Error).message, "| attempts:", attempts),
  );
}

main();
```

Expected output:

```text
still failed: blip | attempts: 1
```

## 3. What breaks

`flaky()` ran once before `retry` started. The Promise rejected and cached that rejection.

The loop re-awaits the same Promise three times. It never calls `flaky()` again.

To retry, you need the work: `() => Promise<T>`, not the already-started Promise.

This is the same bug as the "yesterday's reading" contrast. A Promise is not a handle to future
work. It is the one outcome of work that has already begun.

## 4. Thunk solution by hand

The minimal fix is to accept a thunk:

```ts
async function retryThunk<T>(work: () => Promise<T>, times: number): Promise<T> {
  let lastErr: unknown;

  for (let i = 0; i < times; i++) {
    try {
      return await work();
    } catch (e) {
      lastErr = e;
    }
  }

  throw lastErr;
}
```

Now each loop calls `work()` again. This is the core Effect idea: hold the recipe, not the result.

## 5. How this maps to Effect

An Effect is already a lazy recipe, so `Effect.retry` can safely re-run it:

```ts
const flakyEff = Effect.suspend(() =>
  attempts++ < 2
    ? Effect.fail(new PaymentGatewayTimeout())
    : Effect.succeed("charged"),
);

const retried = flakyEff.pipe(
  Effect.retry({ times: 4, while: (e) => e._tag === "PaymentGatewayTimeout" }),
);
```

The `times` value answers "how many chances?" The `while` predicate answers the more important
production question: "which failures are safe to replay?"

Mapping:

| Hand-written thunk | Real Effect |
| --- | --- |
| `() => Promise<T>` | `Effect.Effect<T, E>` |
| call `work()` on each attempt | runtime re-runs the Effect |
| `if` inside retry loop | `while: (e) => ...` retry predicate |
| manual attempt loop | `Effect.retry` / `Schedule` |

Do not stop at "Effect is lazy, so retry works." Laziness makes retry possible. Typed errors make
retry safe.

## 6. Runnable mini-example

The broken Promise retry prints `attempts: 1`. The lazy thunk retry reaches attempt 3 and succeeds.

In your exercise, the same rule becomes a safety rule: retry `PaymentGatewayTimeout`, never
`CardDeclined`.

Predict the test behavior before changing code:

- `flaky` should call the gateway three times and succeed.
- `declined` should call the gateway once and fail.
- A broad retry-all policy makes `declined` call the gateway repeatedly, which is the bug.

## 7. Trade-off

A hand-written `retryThunk` is fine for one local retry.

Use Effect when retry policy needs typed errors, backoff, jitter, observability, or must compose with
timeouts and interruption.

## 8. Now do the exercise

Open `exercise.ts`. Fix `safeCharge` so the retry predicate allows only `PaymentGatewayTimeout`.

You are not trying to write a bigger retry loop. You are making the retry boundary honest: hold the
lazy `charger.charge(scenario)` recipe, then attach a policy that only replays transient timeout
failures.
