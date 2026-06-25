---
concept: structured concurrency
problem: "run three async tasks in parallel; if one fails, you want the others stopped, not leaked"
defaultTsSolution: "run tasks with Promise.all"
plainTsPitfall: "Promise.all rejects on the first failure but does NOT cancel the siblings — they run to completion unobserved, wasting work and maybe mutating state; and there's no concurrency cap"
effectWin: "Effect.all interrupts siblings on failure (structured concurrency) and bounds parallelism with { concurrency: n } — nothing leaks, fan-out is controlled"
tradeoffs: "structured concurrency requires writing work as Effects; Promise.all is simpler for independent fire-and-forget-safe work"
whenNotToUseEffect: "use Promise.all for small independent reads where sibling completion after failure is harmless and desired"
visualize: lessons/structured-concurrency
chapter: 01-foundations.md
exercise: 12.5-evals/03-foreach-concurrency
status: reviewed
---

# Contrast 05 — `Promise.all` has no safety (the siblings that won't stop)

> `Promise.all` *looks* like structured concurrency. It isn't. It tells you about the first
> failure and then **abandons** the other tasks — which keep running, off the books.

---

## 1 · REAL PROBLEM

You are running three async tasks in parallel: validate payment, reserve inventory, and send a
confirmation email. If validation fails, you want the other two stopped immediately — not left
running to charge the customer twice or hold inventory for a failed order.

The requirement: first failure cancels siblings. No orphaned side effects.

## 2 · DEFAULT TYPESCRIPT SOLUTION — _Promise.all_

Three parallel tasks; one fails fast. Runnable — `npx tsx` it. Watch task C keep going after the
failure:

```ts
// problem.ts
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function taskA() {
  await sleep(50);
  throw new Error("A failed"); // fails fast
}
async function taskB() {
  await sleep(100);
  console.log("B finished"); // still runs to completion…
  return "B";
}
async function taskC() {
  await sleep(200);
  console.log("C finished — and just charged the customer AGAIN"); // …and mutates state
  return "C";
}

async function main() {
  try {
    await Promise.all([taskA(), taskB(), taskC()]);
  } catch (e) {
    console.log("Promise.all rejected:", (e as Error).message);
  }
  // keep the process alive long enough to SEE the orphans finish:
  await sleep(300);
  console.log("…but B and C were never cancelled.");
}
main();
```

## 3 · PREDICT BEFORE RUNNING

Before you look at the output, answer this:

> After `Promise.all` rejects because task A failed, do tasks B and C stop, or keep running?

If you think "`Promise.all` stops everything when one fails," this lesson is for you.

## 4 · RUN AND INSPECT OUTPUT

Output:

```
Promise.all rejected: A failed
B finished
C finished — and just charged the customer AGAIN
…but B and C were never cancelled.
```

Line by line:

- All three tasks start immediately — `Promise.all` does not delay their launch.
- Task A throws after 50ms; `Promise.all` rejects.
- Task B was already running. Nothing cancels it. It finishes and logs `"B finished"`.
- Task C was already running. It finishes and performs its side effect anyway.
- The caller moved on after the rejection, but the orphans kept going off the books.

---

## 5 · WHAT BREAKS

- **What breaks:** `Promise.all` rejects as soon as `taskA` throws — but it has **no power to cancel**
  `taskB` and `taskC`. They were already running and they run to the end, *unobserved*. Their results
  (and side effects) land after you've already moved on.
- **When:** any parallel fan-out where the tasks have side effects or cost money/time — exactly the
  cases you parallelize.
- **What it costs in prod:** wasted compute (every sibling finishes its expensive work for nothing),
  and worse, **state corruption** — `taskC` charged the customer a second time *after* the operation
  was reported as failed. There's also **no concurrency cap**: `Promise.all([...1000 tasks])` opens
  1000 sockets at once and falls over.

> The lie: `Promise.all` is sold as "do these together and stop if one fails." It does the first half.
> The second half — *stop the rest* — is the entire point of structured concurrency, and it's missing.

---

## 6 · WHY EFFECT OVER THE DEFAULT TYPESCRIPT SOLUTION

Default TypeScript has no built-in structured concurrency. `Promise.all` reports the first rejection
but cannot interrupt siblings. `AbortController` helps for fetch calls you wired it into, but it
doesn't generalize to arbitrary async work and doesn't compose across nested fan-outs.

Effect runs parallel children as **fibers** under a parent fiber. When the parent fails, the runtime
**interrupts the subtree** — siblings stop, their scope finalizers fire (see
[Contrast 04](./04-resource-cleanup.md)), and `{ concurrency: n }` bounds fan-out.

## 7 · ONE SMALL EFFECT CONCEPT — structured concurrency

**Structured concurrency** means every concurrent task has a parent, and the parent's lifetime
defines the child's. If the parent ends — success, failure, or interruption — the children end too.

```ts
Effect.all([taskA, taskB, taskC], { concurrency: "unbounded" })
//         ^^^^^^^^^^^^^^^^^^^^^^^
//         children live under this parent; its failure tears them down
```

This is the opposite of fire-and-forget Promises, which have no parent to interrupt them.

## 8 · SMALLEST EFFECT EXAMPLE

`Effect.all` runs children as fibers under a parent. First failure **interrupts the siblings**
(their `Scope` finalizers fire — see [Contrast 04](./04-resource-cleanup.md)) and `{ concurrency }`
bounds the fan-out. Runnable:

```ts
// fix.ts
import { Effect } from "effect";

const taskA = Effect.gen(function* () {
  yield* Effect.sleep("50 millis");
  return yield* Effect.fail(new Error("A failed"));
});

const taskB = Effect.gen(function* () {
  // onInterrupt proves the sibling was actually STOPPED, not left running:
  yield* Effect.sleep("100 millis").pipe(
    Effect.onInterrupt(() => Effect.sync(() => console.log("B interrupted — work cancelled"))),
  );
  console.log("B finished");
  return "B";
});

const taskC = Effect.gen(function* () {
  yield* Effect.sleep("200 millis").pipe(
    Effect.onInterrupt(() => Effect.sync(() => console.log("C interrupted — no double charge"))),
  );
  console.log("C finished");
  return "C";
});

const main = Effect.all([taskA, taskB, taskC], { concurrency: "unbounded" }).pipe(
  Effect.catchAll((e) => Effect.sync(() => console.log("all() failed:", e.message))),
);

Effect.runPromise(main);
```

Output:

```
B interrupted — work cancelled
C interrupted — no double charge
all() failed: A failed
```

`taskB` and `taskC` were **interrupted** the instant `taskA` failed — their finalizers ran, no double
charge, no wasted work.

### The two guarantees Promise.all can't give

- **Failure cancels siblings.** Children live under the parent fiber; the parent's failure tears the
  whole subtree down. This is *structured* concurrency — concurrency with a guaranteed shape and a
  guaranteed cleanup.
- **Bounded fan-out.** `{ concurrency: 10 }` runs at most 10 at a time over a 1000-item list — back-pressure
  for free. `{ concurrency: "unbounded" }` opts into all-at-once explicitly. Pair with
  `Effect.forEach(items, f, { concurrency })` for the list case.

```ts
// 1000 URLs, never more than 10 in flight, all cancelled if one fails:
Effect.forEach(urls, fetchUrl, { concurrency: 10 });
```

**WHY BETTER (the guarantee):** the first failure interrupts the siblings (their resources release),
and `{ concurrency: n }` bounds parallelism — nothing leaks and the fan-out is controlled.

▶ **Watch it run:** `lessons/structured-concurrency` _(Workstream B)_

## 9 · MODIFY IT

Change concurrency to a cap and add a fourth slow task:

```ts
const taskD = Effect.gen(function* () {
  yield* Effect.sleep("500 millis");
  console.log("D finished");
  return "D";
});

const main = Effect.all([taskA, taskB, taskC, taskD], { concurrency: 2 }).pipe(
  Effect.catchAll((e) => Effect.sync(() => console.log("all() failed:", e.message))),
);
```

Predict the output before running. Task A still fails first; B and C still get interrupted. Task D
may never start because the pool fails before it gets a slot — siblings don't leak either way.

## 10 · COMMON MISTAKES

- Expecting `Promise.all` to cancel siblings. It never did; you need structured concurrency or manual
  `AbortController` wiring per task.
- Using `{ concurrency: "unbounded" }` on 1000 IO-bound tasks and wondering why the process OOMs.
  Cap it.
- Catching errors inside each child so the parent never sees failure — siblings won't interrupt if
  the parent thinks everything succeeded.
- Forgetting that interruption triggers scope finalizers. If a child holds a resource, it must use
  `acquireRelease` (Contrast 04), not manual cleanup.

## 11 · TRADE-OFFS

Structured concurrency requires writing work as Effects (or at least as interruptible fibers). You
gain safety and bounded fan-out at the cost of a new runtime model.

We choose Effect here because parallel tasks with side effects — payments, inventory, emails — are
exactly where orphaned work causes real damage. `Promise.all` is simpler when siblings finishing
after a failure is harmless.

## 12 · WHEN NOT TO USE EFFECT HERE

Use `Promise.all` for small independent reads where sibling completion after failure is harmless
and maybe even desired:

```ts
const [user, settings] = await Promise.all([
  fetchUser(id),      // if settings fails, still want the user
  fetchSettings(id),
]);
```

If you genuinely don't care about cancelling siblings and the tasks are read-only with no shared
mutation, `Promise.all` is fine.

## 13 · TINY EXERCISE

Open [`12.5-evals/03-foreach-concurrency`](../../exercises/12.5-evals/03-foreach-concurrency)
and run a fan-out with `{ concurrency: 3 }`. Then trigger a failure mid-batch and confirm remaining
in-flight tasks are interrupted, not orphaned.

---

## Connect it

- **Taught in:** [`01-foundations.md`](../01-foundations.md) §2 (`Effect.all`) and Level 4 (fibers,
  interruption) — see [`06-level4-scalable.md`](../06-level4-scalable.md).
- **Drilled in:** [`12.5-evals/03-foreach-concurrency`](../../exercises/12.5-evals/03-foreach-concurrency).
- **Related:** [`01-promise-eagerness`](./01-promise-eagerness.md) (laziness is the prerequisite for
  interruption) and [`04-resource-cleanup`](./04-resource-cleanup.md) (what "interrupt" triggers).
