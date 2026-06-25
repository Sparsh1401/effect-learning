---
concept: laziness
problem: "read a sensor value now, and again later, from the same handle"
defaultTsSolution: "store the Promise returned by fetchSensor and await it wherever the reading is needed"
plainTsPitfall: "a Promise runs the instant it's created and caches its single result — re-awaiting gives a stale value, and you can't retry/timeout/race it"
effectWin: "an Effect is a lazy recipe; running it again does the work again (fresh), and because the work is reusable you get retry/timeout/race for free"
tradeoffs: "Effect adds a runtime boundary and a lazy mental model; for one immediate fetch, a Promise is simpler"
whenNotToUseEffect: "use plain Promise code for a one-off request whose result should intentionally be shared and cached"
visualize: lessons/promise-eagerness
chapter: 00-mental-model.md
exercise: 01-foundations/02-pure-to-effect
status: reviewed
---

# Contrast 01 — Promise eagerness (the "yesterday's reading" bug)

> The screenshot lesson. The single difference that the whole course hangs on:
> **a `Promise` is already running; an `Effect` is a recipe you run.**

---

## 1 · REAL PROBLEM

You are building a monitoring screen. It needs to read a sensor now, then read it again later.
The important requirement: the second read must ask the sensor again, not reuse yesterday's value.

## 2 · DEFAULT TYPESCRIPT SOLUTION — _store the Promise_

You hold a handle to "the sensor reading" and consult it twice. Completely runnable —
`npx tsx` it:

```ts
// problem.ts
let worldReading = 0.3; // what the sensor would report if asked RIGHT NOW

function fetchSensor(): Promise<{ mSv: number }> {
  return Promise.resolve({ mSv: worldReading }); // pretend network call
}

const sensorData = fetchSensor(); // ← RUNS NOW. Captures { mSv: 0.3 } forever.

async function main() {
  console.log(await sensorData); // { mSv: 0.3 }
  worldReading = 9.9; // …a day passes, a reactor leak, the world changed…
  console.log(await sensorData); // { mSv: 0.3 }   ❌ STALE
}
main();
```

## 3 · PREDICT BEFORE RUNNING

Before you look at the output, answer this:

> Does the second `await sensorData` call `fetchSensor()` again, or does it reuse the first result?

If you think "it should fetch again because we awaited again," this lesson is for you.

## 4 · RUN AND INSPECT OUTPUT

Output:

```
{ mSv: 0.3 }
{ mSv: 0.3 }   ← the reading from a day ago
```

Line by line:

- `const sensorData = fetchSensor()` runs before `main()` even starts.
- The first `await sensorData` reads the settled value `{ mSv: 0.3 }`.
- `worldReading = 9.9` changes the world, not the already-settled Promise.
- The second `await sensorData` reads the same settled value again.

---

## 5 · WHAT BREAKS

- **What breaks:** `fetchSensor()` executes the moment the expression `const sensorData = fetchSensor()`
  is evaluated. A `Promise` is **eager** — creating it *starts the work* — and it **caches its
  single settled value**. The second `await` doesn't re-fetch; it re-reads the same frozen result.
- **When:** any time the underlying value can change between two reads of the same Promise. Here,
  `worldReading = 9.9` happens *after* the Promise already settled, so it's invisible.
- **What it costs in prod:** you displayed "0.3 mSv — safe" on a dashboard while the real reading
  is "9.9 mSv — evacuate." You were never handed the **work**; you were handed its **frozen
  outcome**. And because you only have the outcome, you cannot `retry` it, `timeout` it, or `race`
  it — there is nothing left to re-run.

> The deeper lie: `const sensorData: Promise<…>` reads like "a way to get the sensor data." It is
> actually "the one sensor reading I happened to take at line 8."

---

## 6 · WHY EFFECT OVER THE DEFAULT TYPESCRIPT SOLUTION

Default TypeScript gives you two common choices:

- Store the `Promise`: easy to pass around, but it already started and can only settle once.
- Store a function `() => Promise<A>`: lazy, but the type still says nothing about retries,
  timeouts, interruption, typed errors, or dependency requirements.

Effect chooses the second shape and standardizes it. An `Effect<A, E, R>` is a typed recipe for
work: it has not run yet, it can be run again, and the runtime can add retry/timeout/race rules
around the recipe instead of around a frozen result.

## 7 · ONE SMALL EFFECT CONCEPT — laziness

`Effect.promise` takes a function because the function is the recipe:

```ts
Effect.promise(() => fetchSensor());
```

If it accepted `fetchSensor()` directly, it would already be too late. The Promise would have
started before Effect ever saw it.

## 8 · SMALLEST EFFECT EXAMPLE

Wrap the work in `Effect.promise` and you hold the **recipe**, not the result. Runnable:

```ts
// fix.ts
import { Effect } from "effect";

let worldReading = 0.3;
const fetchSensor = () => Promise.resolve({ mSv: worldReading });

const sensorData = Effect.promise(fetchSensor); // ← inert. NOTHING has run yet.

const main = Effect.gen(function* () {
  console.log(yield* sensorData); // runs the recipe → { mSv: 0.3 }
  worldReading = 9.9;
  console.log(yield* sensorData); // runs it AGAIN, fresh → { mSv: 9.9 }  ✅
});

Effect.runPromise(main);
```

Output:

```
{ mSv: 0.3 }
{ mSv: 9.9 }   ← re-ran the work, got today's reading
```

### Why this is the foundation, not a trick

Because `sensorData` is a reusable description of *work*, every time-and-failure combinator
becomes possible — they all just **run the recipe again** under different rules:

```ts
import { Effect, Schedule } from "effect";

sensorData.pipe(Effect.timeout("2 seconds")); // give up if the sensor hangs
sensorData.pipe(Effect.retry(Schedule.recurs(3))); // re-fetch up to 3× on failure
Effect.race(sensorData, fallbackSensor); // whichever answers first
```

None of these are expressible on a `Promise` you were handed — it already ran, exactly once.

**WHY BETTER (the guarantee):** an Effect is a lazy thunk-recipe, so re-running it does the work
again (fresh data), and because the work itself is the value you hold, `retry` / `timeout` / `race`
come for free.

▶ **Watch it run:** `lessons/promise-eagerness` _(Workstream B)_

## 9 · MODIFY IT

Change the Effect version to this:

```ts
const sensorData = Effect.promise(() => Promise.resolve({ mSv: worldReading * 2 }));
```

Predict the output before running. You should get `{ mSv: 0.6 }` first and `{ mSv: 19.8 }`
second, because the recipe reads `worldReading` each time it runs.

## 10 · COMMON MISTAKES

- Passing an already-created Promise: `Effect.promise(() => sensorData)` is still stale if
  `sensorData` was created earlier.
- Calling `Effect.runPromise(sensorData)` immediately and storing that Promise. That turns the
  lazy Effect back into an eager Promise.
- Thinking Effect caches by default. It does not. If you want caching, choose it explicitly.

## 11 · TRADE-OFFS

Effect adds a new mental model: you hold descriptions of work and run them at the edge. That is
more ceremony than `await fetchSensor()`.

We choose Effect here because freshness, retry, timeout, and interruption all depend on holding
the work itself. If all you need is one immediate request, a Promise is simpler and correct.

## 12 · WHEN NOT TO USE EFFECT HERE

Use the default TypeScript Promise when you intentionally want one shared result:

```ts
const config = fetchConfigOnceAtStartup();
```

If every caller should see the same startup config, Promise eagerness is not a bug. It is a cache.

## 13 · TINY EXERCISE

Open [`01-foundations/02-pure-to-effect`](../../exercises/01-foundations/02-pure-to-effect).
Wrap one Promise-producing function with `Effect.promise` or `Effect.tryPromise`, then run it twice
and confirm whether the underlying work happens once or twice.

---

## Connect it

- **Taught in:** [`00-mental-model.md`](../00-mental-model.md) §1 (you already invented this with `() => A`).
- **Drilled in:** [`01-foundations/02-pure-to-effect`](../../exercises/01-foundations/02-pure-to-effect).
- **Related:** [`05-structured-concurrency`](./05-structured-concurrency.md) (laziness is what makes
  interruption possible at all).
