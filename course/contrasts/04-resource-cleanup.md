---
concept: scope
problem: "open a file, parse it, close it — even when parse throws or the work is interrupted"
defaultTsSolution: "manually pair open/close with try/finally"
plainTsPitfall: "a throw between open and close leaks the handle; try/finally helps but is easy to forget, doesn't compose across many resources, and doesn't cover interruption"
effectWin: "acquireRelease inside a Scope guarantees release runs on success, failure, AND interruption — composably, for any number of resources"
tradeoffs: "Scope introduces lifetime management concepts; try/finally is clearer for one tiny local resource"
whenNotToUseEffect: "use plain try/finally for a short local function with one resource and no cancellation or composition"
visualize: lessons/resource-cleanup
chapter: 02-services-and-layers.md
exercise: 02-services-and-layers/05-scope-resource
status: reviewed
---

# Contrast 04 — No resource cleanup (the handle that leaks on a throw)

> Every `open` needs a `close`. The question is whether "close always runs" is something you
> *remember to do* or something the type system *guarantees*. Under load, "remember to" loses.

---

## 1 · REAL PROBLEM

You are loading a config file. The workflow is: open the file, parse it, close the file.

The requirement: if parsing throws (corrupt file, bad JSON, schema mismatch), the file handle must
still be closed. Under load, leaked handles accumulate until the process hits "too many open files."

## 2 · DEFAULT TYPESCRIPT SOLUTION — _open, work, close manually_

Open, parse, close. Runnable — `npx tsx` it. It deliberately leaks:

```ts
// problem.ts
let openHandles = 0;

function open(path: string) {
  openHandles++;
  console.log(`opened ${path} (open handles: ${openHandles})`);
  return {
    path,
    close: () => {
      openHandles--;
      console.log(`closed ${path} (open handles: ${openHandles})`);
    },
  };
}

async function parse(_file: { path: string }): Promise<unknown> {
  throw new Error("corrupt file"); // the realistic case: parsing can fail
}

async function loadConfig(path: string) {
  const file = open(path);
  const data = await parse(file); // 💥 throws HERE
  file.close(); // ← never reached. Handle leaked.
  return data;
}

loadConfig("config.json").catch((e) => console.error("load failed:", e.message));
console.log(`final open handles: ${openHandles}`);
```

## 3 · PREDICT BEFORE RUNNING

Before you look at the output, answer this:

> After `loadConfig` fails, is `openHandles` back to 0, or still 1?

If you think "the error handler probably closes it," this lesson is for you.

## 4 · RUN AND INSPECT OUTPUT

Output:

```
opened config.json (open handles: 1)
load failed: corrupt file
final open handles: 1
```

Line by line:

- `open("config.json")` increments `openHandles` to 1.
- `parse(file)` throws `"corrupt file"`.
- Control jumps past `file.close()` — the close never runs.
- `openHandles` stays at 1. In production, that's a leaked file descriptor.

---

## 5 · WHAT BREAKS

- **What breaks:** the `throw` in `parse` jumps straight past `file.close()`. The file descriptor
  (or DB connection, or lock) is **leaked** — acquired, never released.
- **"Just use `try/finally`":** it helps for *one* resource, but (a) it's easy to forget — nothing
  forces it; (b) it **doesn't compose** — three resources become nested `try/finally` pyramids with
  subtle ordering bugs; and (c) it **does not cover interruption**: if this work is cancelled (a
  request timed out, a parent task died, the process is draining), an `await` may never resume, and
  your `finally` may never run at all.
- **What it costs in prod:** leaked handles accumulate until you hit "too many open files" / connection-pool
  exhaustion — typically hours later, under load, far from the line that caused it.

> The lie: `open(...); …; close()` *reads* like a balanced pair, but the balance is only honored on
> the **happy path**. Failure and cancellation walk right out of the room without cleaning up.

---

## 6 · WHY EFFECT OVER THE DEFAULT TYPESCRIPT SOLUTION

Default TypeScript can pair acquire/release with `try/finally` for a single resource in a single
function. That works until you need:

- Multiple resources in one workflow (nested pyramids, ordering bugs).
- Guaranteed cleanup when a parent task is cancelled or times out.
- Composable resource lifetimes tied to services (`Layer.scoped`).

Effect binds acquire and release to a **Scope**. The scope closes on success, failure, and
interruption — and `acquireRelease` composes flatly for any number of resources.

## 7 · ONE SMALL EFFECT CONCEPT — Scope and `acquireRelease`

A **Scope** is a lifetime boundary. Resources acquired inside it register **finalizers** that run
when the scope ends — however it ends.

```ts
Effect.acquireRelease(
  open(path),              // acquire
  (file) => close(file),   // release — registered with the scope, not your memory
);
```

You don't call `close()` yourself. You describe the pairing once; the runtime guarantees it.

## 8 · SMALLEST EFFECT EXAMPLE

`Effect.acquireRelease` binds the release to the resource's **scope**. Release runs on success,
failure, *and* interruption — guaranteed, and it composes across any number of resources. Runnable:

```ts
// fix.ts
import { Effect } from "effect";

let openHandles = 0;

const open = (path: string) =>
  Effect.sync(() => {
    openHandles++;
    console.log(`opened ${path} (open handles: ${openHandles})`);
    return {
      path,
      close: () => {
        openHandles--;
        console.log(`closed ${path} (open handles: ${openHandles})`);
      },
    };
  });

const parse = (_file: { path: string }) =>
  Effect.fail(new Error("corrupt file")); // same failure as before

const loadConfig = (path: string) =>
  Effect.gen(function* () {
    // acquireRelease registers the finalizer with the surrounding Scope:
    const file = yield* Effect.acquireRelease(
      open(path),
      (f) => Effect.sync(() => f.close()), // ← runs no matter HOW the scope ends
    );
    return yield* parse(file); // throws/fails — release still runs
  });

// Effect.scoped runs the program and closes its scope (firing finalizers) at the end:
Effect.runPromise(Effect.scoped(loadConfig("config.json")))
  .catch((e) => console.error("load failed:", e.message))
  .then(() => console.log(`final open handles: ${openHandles}`));
```

Output:

```
opened config.json (open handles: 1)
closed config.json (open handles: 0)   ← release RAN, even though parse failed
load failed: corrupt file
final open handles: 0
```

### Why this composes where `try/finally` doesn't

- **Three resources, zero pyramids.** Acquire a DB connection, a file, and a lock as three
  `acquireRelease`s in one `gen` block; the scope releases them in **reverse order** automatically.
  No nested `finally`, no manual ordering.
- **Interruption is covered.** If the fiber running `loadConfig` is interrupted (timeout, race lost,
  shutdown), the scope still closes and finalizers still fire. `try/finally` can't promise that for
  async code.
- **Lifetimes become first-class.** `Layer.scoped(Tag, acquireRelease(...))` ties a connection pool's
  lifetime to the app's lifetime — open on boot, closed on shutdown, guaranteed. (This is the Level 3+
  backbone.)

**WHY BETTER (the guarantee):** the finalizer runs on success, failure, **and** interruption —
composably, for any number of resources — so leaks stop being a thing you can forget.

▶ **Watch it run:** `lessons/resource-cleanup` _(Workstream B)_

## 9 · MODIFY IT

Change `parse` to succeed instead of fail:

```ts
const parse = (file: { path: string }) =>
  Effect.succeed({ path: file.path, parsed: true });
```

Predict the output before running. You should still see `closed config.json (open handles: 0)` —
release runs on the happy path too, not only on failure.

## 10 · COMMON MISTAKES

- Forgetting `Effect.scoped` around an effect that uses `acquireRelease`. Without a scope, the
  finalizer has nowhere to register.
- Calling `file.close()` manually *and* using `acquireRelease`. Pick one — double-close is a bug.
- Putting slow or throwing logic in the release function. Finalizers should be quick and reliable.
- Assuming `try/finally` covers cancellation in async code. It often doesn't when the task is
  abandoned without resuming the `await`.

## 11 · TRADE-OFFS

Effect's Scope adds a lifetime-management concept you must learn: scoped effects, finalizers,
`Layer.scoped`.

We choose Effect here because resource leaks under failure and interruption are expensive, hard to
reproduce, and common in production services. For one tiny local function with one resource and no
cancellation, `try/finally` is clearer and sufficient.

## 12 · WHEN NOT TO USE EFFECT HERE

Use plain `try/finally` for a short local function with one resource and no cancellation or
composition:

```ts
const file = fs.openSync(path, "r");
try {
  return JSON.parse(fs.readFileSync(file, "utf8"));
} finally {
  fs.closeSync(file);
}
```

If the resource lives entirely inside one synchronous function and nothing can interrupt it, manual
cleanup is fine.

## 13 · TINY EXERCISE

Open [`02-services-and-layers/05-scope-resource`](../../exercises/02-services-and-layers/05-scope-resource)
and prove a finalizer fires on success, failure, and interruption. Compare with a `try/finally`
version that fails to close on interruption.

---

## Connect it

- **Taught in:** [`02-services-and-layers.md`](../02-services-and-layers.md) §6 (`Scope`).
- **Drilled in:** [`02-services-and-layers/05-scope-resource`](../../exercises/02-services-and-layers/05-scope-resource)
  (prove a finalizer fires on success, failure, and interruption).
- **Related:** [`05-structured-concurrency`](./05-structured-concurrency.md) — interruption is exactly
  what makes "always release" hard in plain TS and easy in Effect.
