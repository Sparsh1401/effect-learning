# OLD.md — Cancel means interrupt the fiber

Read this before `exercise.ts`. Setting status to `"CANCELLED"` is not cancellation — the build
fiber must actually stop.

See [06 · Level 4 — Scalable Production Architecture](../../../course/06-level4-scalable.md) §4.

## 1. The problem

A deployment supervisor starts long-running builds. When the user hits cancel:

- The build fiber must be interrupted.
- No active build fibers should remain in the registry.
- Status should reflect `CANCELLED`.

The starter `cancel` only updates a `Ref` — the forked build keeps running in the background.

The questions a maintainer must answer are:

- Where is the running fiber stored?
- Does cancel actually stop it?

Default TypeScript has no first-class fiber to interrupt.

## 2. Default TypeScript solution

```ts
type Status = "IDLE" | "BUILDING" | "CANCELLED";

let status: Status = "IDLE";
const active = new Map<string, Promise<void>>();

function start(id: string): void {
  status = "BUILDING";
  const build = new Promise<void>(() => {}); // never completes
  active.set(id, build);
}

function cancel(id: string): void {
  status = "CANCELLED"; // build promise still pending!
  active.delete(id);
}

start("dep_1");
cancel("dep_1");
console.log("status:", status, "active:", active.size);
```

Output:

```text
status: CANCELLED active: 0
```

Looks fine — but the hung `Promise` is still pending in the event loop. Memory and side effects
continue. You removed the map entry without stopping the work.

## 3. What breaks

Deleting from a `Map` does not cancel a `Promise`. There is no standard "interrupt this async work"
in default TypeScript.

Two production facts are hidden:

- **Zombie work:** cancel is a label change, not a stop signal.
- **No finalizer hook:** even if you tracked an `AbortController`, wiring it through every nested
  call is manual and easy to forget.

## 4. Thunk solution by hand

Track a cancel token the build must poll:

```ts
class OldFiber {
  private cancelled = false;
  cancel() {
    this.cancelled = true;
  }
  get interrupted() {
    return this.cancelled;
  }
}

const active = new Map<string, OldFiber>();

function start(id: string) {
  const fiber = new OldFiber();
  active.set(id, fiber);
  (async () => {
    while (!fiber.interrupted) {
      await new Promise((r) => setTimeout(r, 10));
    }
    /* run finalizer: status = CANCELLED */
  })();
}

function cancel(id: string) {
  active.get(id)?.cancel();
  active.delete(id);
}
```

Read it as:

> Keep a handle to running work; cancel sets a flag (or aborts) and runs cleanup.

Cooperative polling works but every async step must check the flag. Effect fibers support
**interruption** that triggers `ensuring` finalizers automatically.

## 5. How this maps to Effect

| Hand-written cancel | Real Effect |
| --- | --- |
| `Map<string, Promise>` | `Ref<HashMap<string, Fiber>>` |
| `AbortController` polling | `Effect.fork` + `Fiber.interrupt` |
| manual status update | `Effect.ensuring(Ref.set(status, "CANCELLED"))` on the build |
| delete from map | `HashMap.remove` after interrupt completes |

Your exercise:

```ts
const fiber = yield* Effect.fork(
  Effect.never.pipe(Effect.ensuring(Ref.set(status, "CANCELLED"))),
);
yield* Ref.update(active, (m) => HashMap.set(m, id, fiber));

// on cancel:
yield* Fiber.interrupt(fiber.value);
yield* Ref.update(active, (m) => HashMap.remove(m, id));
```

`Fiber.interrupt` requests cancellation; `ensuring` runs even on interruption.

## 6. Trade-off

For a single `fetch` with `AbortSignal`, plain TS is enough.

Use Effect fibers when:

- Builds are multi-step Effect programs with nested resources.
- Cancel must run finalizers (Scope release) reliably.
- You track many concurrent deployments in one supervisor.

## 7. When plain TypeScript is enough

One HTTP request cancelled via `AbortController`. A deployment platform running shell builds in
sandboxes needs fiber interruption.

## 8. Nearest contrast

[05 · `Promise.all` has no safety](../../../course/contrasts/05-structured-concurrency.md) —
orphaned promises vs fibers you can interrupt and await.

## 9. Now do the exercise

Open `exercise.ts`. On `start`, fork the build and store the `Fiber` in the `HashMap`. On
`cancel`, `Fiber.interrupt` the matching fiber, update status, and remove it from the map. Prove
active count is zero after cancel.
