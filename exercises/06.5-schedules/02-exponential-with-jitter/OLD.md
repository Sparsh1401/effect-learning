# OLD.md — Name your retry policy as a Schedule

Read this before `exercise.ts`. Production retry is not `{ times: 4 }` — it is exponential backoff,
jitter, and a recurrence cap composed into one value.

See [06.5 · Schedules](../../../course/06.5-schedules.md) §3–4 and
[06 · Level 4 — Scalable Production Architecture](../../../course/06-level4-scalable.md) §3.

## 1. The problem

A flaky upload fails a few times then succeeds. Retrying immediately hammers the service; retrying
forever wastes resources.

The canonical policy:

- Base delay doubles each attempt (`exponential`).
- Jitter spreads retries across clients (`jittered`).
- Stop after 5 recurrences (`compose(recurs(5))`).

The starter uses `Schedule.recurs(0)` — no backoff, no jitter, no real policy.

## 2. Default TypeScript solution

```ts
async function retryWithBackoff<A>(run: () => Promise<A>): Promise<A> {
  let delay = 1;
  for (let i = 0; i <= 5; i++) {
    try {
      return await run();
    } catch (e) {
      if (i === 5) throw e;
      await new Promise((r) => setTimeout(r, delay));
      delay *= 2;
    }
  }
  throw new Error("unreachable");
}
```

Works once. Copy-paste it into upload, database, and webhook code and the three policies drift apart.

## 3. What breaks

Timing logic lives **inside** every retry loop.

Two production facts are hidden:

- **No shared policy value** — changing cap from 5 to 8 means hunting every loop.
- **No jitter** in the snippet — thundering herd when many clients retry together.

## 4. Thunk solution by hand

From exercise 01 you built `compose` and `recurs`. Add exponential by hand, then pipe:

```ts
const policy = compose(exponential(1), compose(jittered, recurs(5)));
// consumer drives policy.step on each failure
```

Read it as:

> Build policy as data; pass it to the runner.

## 5. How this maps to Effect

| Hand-written policy | Real Effect |
| --- | --- |
| `exponential(base)` | `Schedule.exponential("1 millis")` |
| jitter wrapper | `Schedule.jittered` |
| cap recurrences | `Schedule.compose(Schedule.recurs(5))` |
| drive on failure | `Effect.retry(effect, { schedule: policy })` |

Your exercise:

```ts
export const policy = Schedule.exponential("1 millis").pipe(
  Schedule.jittered,
  Schedule.compose(Schedule.recurs(5)),
);

export const withRetry = <A, E, R>(self: Effect.Effect<A, E, R>) =>
  self.pipe(Effect.retry({ schedule: policy }));
```

Tiny base delay keeps tests fast; jitter does not change attempt count.

## 6. Trade-off

Fixed 200ms × 3 retries is fine for one internal tool.

Use composed schedules when policy is production-grade (backoff + jitter + cap) and shared.

## 7. When plain TypeScript is enough

Retry twice with `setTimeout(..., 100)` in a dev script. Multi-tenant uploads need a named `policy`.

## 8. Nearest contrast

[01 · Promise eagerness](../../../course/contrasts/01-promise-eagerness.md) — retry/timeout work on
**descriptions**; the schedule is the timing description separate from the effect.

## 9. Now do the exercise

Open `exercise.ts`. Build `policy` with exponential + jittered + recurs(5). Wire `withRetry` to
`Effect.retry` with that schedule.
