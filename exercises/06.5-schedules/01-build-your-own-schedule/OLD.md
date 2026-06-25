# OLD.md — Build Schedule as a pure step-function

Read this before `exercise.ts`. Before the real `Schedule` module, invent the primitive: a **value**
that decides continue-or-stop at each step — not a timer loop.

See [06.5 · Schedules — From Your `retryEffect` Loop to `Schedule`](../../../course/06.5-schedules.md) §2.

## 1. The problem

Your mental-model `retryEffect` loop retries immediately with a fixed attempt count. Production needs:

- Stop after N recurrences (`recurs`).
- Wait a fixed delay between steps (`spaced`).
- Pipe one schedule's output into another (`compose`).

You are implementing those three as **pure functions** — no `setTimeout`, no Effect imports.

The questions a maintainer must answer are:

- At this attempt, do we continue or stop?
- If continue, how long to wait and what output do we emit?

Default TypeScript hides policy inside imperative loops.

## 2. Default TypeScript solution

```ts
async function retryImmediate<A>(
  run: () => Promise<A>,
  maxAttempts: number,
): Promise<A> {
  let last: unknown;
  for (let attempt = 0; attempt <= maxAttempts; attempt++) {
    try {
      return await run();
    } catch (e) {
      last = e;
    }
  }
  throw last;
}
```

Policy is baked in: immediate retry, fixed count, no spacing, no composition.

## 3. What breaks

You cannot **name**, **reuse**, or **compose** the policy separately from the runner.

Two production facts are hidden:

- **Timing is hard-coded** — swapping "3 immediate retries" for "5 spaced retries" means rewriting the loop.
- **No algebra** — combining "exponential delay" with "max 5 recurrences" requires nested loops, not composition.

That is why Effect lifts policy into `Schedule` values.

## 4. Thunk solution by hand

This file *is* the hand-written schedule. The types are already scaffolded:

```ts
type Decision<Out> =
  | { _tag: "Continue"; delay: number; output: Out }
  | { _tag: "Stop" };

type Schedule<In, Out> = {
  step: (input: In, attempt: number) => Decision<Out>;
};
```

Read it as:

> A schedule is a pure function `(input, attempt) => Decision`. Nothing runs until a consumer drives it.

Implement:

- `recurs(n)`: `Continue` while `attempt < n`, else `Stop`; output = attempt.
- `spaced(ms)`: always `Continue` with `delay = ms`.
- `compose(l, r)`: run `l.step`; if `Stop`, stop; else feed `output` into `r.step`.

## 5. How this maps to Effect

| Hand-written schedule | Real Effect |
| --- | --- |
| `Decision<Out>` | internal decision type in `Schedule` |
| `Schedule<In, Out>` | `Schedule.Schedule<Out, In, R>` (note flipped type params in API) |
| `recurs`, `spaced`, `compose` | `Schedule.recurs`, `Schedule.spaced`, `Schedule.compose` |
| consumer loop calling `.step` | `Effect.retry` / `Effect.repeat` driving the schedule |

Your exercise implements the same three primitives in pure TypeScript. Exercises 02–06 swap the
hand-written versions for the real library — same semantics, production runtime.

Chapter [06 · Level 4](../../../course/06-level4-scalable.md) §3 already **used** `Schedule.exponential`
+ `jittered` in safe retry; this chapter earns them.

## 6. Trade-off

For "retry three times with 100ms sleep," an inline `for` loop is readable.

Use `Schedule` values when:

- Policy is shared across services.
- You compose backoff + jitter + caps + error gates.
- Tests need to assert policy shape independently of effects.

## 7. When plain TypeScript is enough

A one-off script with one retry and no backoff. A platform-wide upload retry policy needs named,
composable schedules.

## 8. Nearest contrast

[01 · Promise eagerness](../../../course/contrasts/01-promise-eagerness.md) — same laziness lesson:
a `Schedule` is a **description** of timing, not a running timer. Nothing happens until
`Effect.retry` drives it.

## 9. Now do the exercise

Open `exercise.ts`. Fix `recurs`, `spaced`, and `compose` so tests match the spec in `README.md`.
No Effect imports — pure step-functions only.
