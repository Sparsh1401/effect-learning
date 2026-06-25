# OLD.md — Production policy: backoff + jitter + gate + cap

Read this before `exercise.ts`. Stretch exercise — combine everything from S·01–S·05 into one
resilient retry helper.

See [06.5 · Schedules](../../../course/06.5-schedules.md) §8 and
[06 · Level 4 — Scalable Production Architecture](../../../course/06-level4-scalable.md) §3.

## 1. The problem

`runResilient(effect, maxRetries)` must:

- Back off exponentially with jitter between transient failures.
- Cap attempts at `maxRetries` recurrences.
- Never retry `Fatal` errors.

The starter uses plain `recurs(maxRetries)` with no backoff, jitter, or gate — three bugs at once.

This is the policy Level 4's upload retry wanted; now you build it completely.

## 2. Default TypeScript solution

```ts
type AppError = { _tag: "Transient" } | { _tag: "Fatal" };

async function runResilient<A>(
  run: () => Promise<A>,
  maxRetries: number,
): Promise<A> {
  let delay = 1;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await run();
    } catch (e) {
      const err = e as AppError;
      if (err._tag === "Fatal") throw err;
      if (attempt === maxRetries) throw err;
      await new Promise((r) => setTimeout(r, delay + Math.random()));
      delay *= 2;
    }
  }
  throw new Error("unreachable");
}
```

One function, 20 lines, zero reuse from upload retry or heartbeat elsewhere.

## 3. What breaks

Every concern is inlined — timing, cap, error gate, jitter.

Two production facts are hidden:

- **Independent guards omitted easily** — drop the `Fatal` check or the cap separately and ship bugs.
- **No shared `transientBackoff(n)`** — upload, webhooks, and jobs each get a slightly different loop.

## 4. Thunk solution by hand

Compose from exercise 01–03:

```ts
const transientBackoff = (n: number) =>
  compose(exponential(1), compose(jittered, recurs(n)));

// consumer: retry while Transient, driven by transientBackoff(maxRetries)
```

Read it as:

> Schedule handles **when**; `while` handles **whether**; both are required.

## 5. How this maps to Effect

| Production piece | Real Effect |
| --- | --- |
| `transientBackoff(n)` | `Schedule.exponential(...).pipe(Schedule.jittered, Schedule.compose(Schedule.recurs(n)))` |
| transient-only | `while: (e) => e._tag === "Transient"` |
| wire together | `Effect.retry({ schedule: transientBackoff(maxRetries), while })` |

Your exercise:

```ts
export const transientBackoff = (maxRetries: number) =>
  Schedule.exponential("1 millis").pipe(
    Schedule.jittered,
    Schedule.compose(Schedule.recurs(maxRetries)),
  );

export const runResilient = (self, maxRetries) =>
  self.pipe(
    Effect.retry({
      schedule: transientBackoff(maxRetries),
      while: (e) => e._tag === "Transient",
    }),
  );
```

Behavior: always-`Transient` runs exactly `maxRetries + 1` times; `Fatal` runs once.

## 6. Trade-off

Inlining one loop is faster to write today.

Extract `transientBackoff` when multiple services share ops-approved retry semantics.

## 7. When plain TypeScript is enough

Single flaky fetch in a CLI. Platform job processor with DLQ (L4·05) and quota errors (L4·02) needs
the full policy.

## 8. Nearest contrast

[02 · Untyped errors](../../../course/contrasts/02-untyped-errors.md) plus
[L4·02 safe-retry](../../06-level4/02-safe-retry/OLD.md) — same gate idea, now with production timing.

## 9. Now do the exercise

Open `exercise.ts`. Implement `transientBackoff` and `runResilient` per the spec in `README.md`.
Prove transient exhausts at `maxRetries + 1` runs and fatal stops at 1.
