# OLD.md — repeat on success, not failure

Read this before `exercise.ts`. `Effect.retry` drives on failure; `Effect.repeat` drives on **success**
— the heartbeat pattern.

See [06.5 · Schedules](../../../course/06.5-schedules.md) §7.

## 1. The problem

A health worker should increment a counter on a fixed schedule — 1 initial run + 4 recurrences = **5**
total beats.

The starter increments once and stops. It never attaches `Effect.repeat`.

The questions:

- Retry or repeat?
- How many total executions does `recurs(4)` mean?

## 2. Default TypeScript solution

```ts
async function runHeartbeat(): Promise<number> {
  let beats = 0;
  beats += 1; // once
  return beats;
}

runHeartbeat().then(console.log); // 1
```

For five beats with a schedule:

```ts
async function runHeartbeatLoop(): Promise<number> {
  let beats = 0;
  for (let i = 0; i < 5; i++) {
    beats += 1;
    if (i < 4) await new Promise((r) => setTimeout(r, 10));
  }
  return beats;
}
```

Works, but conflates "heartbeat on success" with manual loop timing.

## 3. What breaks

Using `retry` here would be wrong — there is no failure to recover from.

Two production facts are hidden:

- **Wrong combinator** — retry on a succeeding increment is a no-op after first success.
- **Off-by-one on recurs** — `recurs(4)` means 4 repeats **after** the first run (= 5 total).

## 4. Thunk solution by hand

Drive a schedule on success:

```ts
async function repeatOnSuccess(
  run: () => Promise<void>,
  maxRecurrences: number,
): Promise<void> {
  let attempt = 0;
  while (true) {
    await run();
    attempt++;
    if (attempt > maxRecurrences) break;
  }
}
```

Read it as:

> Same schedule driver as retry, but the loop continues after **success**, not failure.

## 5. How this maps to Effect

| Hand-written heartbeat | Real Effect |
| --- | --- |
| success loop | `Effect.repeat(effect, schedule)` |
| 4 recurrences | `Schedule.recurs(4)` |
| shared counter | `Ref.update` inside the repeated effect |

Your exercise:

```ts
yield* Ref.update(beats, (n) => n + 1).pipe(
  Effect.repeat(Schedule.recurs(4)),
);
return yield* Ref.get(beats); // 5
```

## 6. Trade-off

A `setInterval` in a long-lived Node process is fine for one metric.

Use `Effect.repeat` when the heartbeat is part of a larger Effect program with Scope, logging, and
interruption.

## 7. When plain TypeScript is enough

Cron calling an HTTP health URL once a minute. In-fiber heartbeat tied to deployment supervisor
lifecycle fits `Effect.repeat`.

## 8. Nearest contrast

[01 · Promise eagerness](../../../course/contrasts/01-promise-eagerness.md) — repeat/redrive as
schedule-driven descriptions rather than ad hoc timers.

## 9. Now do the exercise

Open `exercise.ts`. Pipe `Ref.update(beats, ...)` through `Effect.repeat(Schedule.recurs(4))`.
Return final count 5.
