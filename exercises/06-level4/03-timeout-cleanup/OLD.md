# OLD.md — Timeout must still release resources

Read this before `exercise.ts`. A timed-out build is not "done" — it is **interrupted**. Scoped
resources must still close.

See [06 · Level 4 — Scalable Production Architecture](../../../course/06-level4-scalable.md) §4.

## 1. The problem

Each build opens a sandbox directory (simulated here as appending `"open"` to a log). When the build
hangs forever, an operator timeout must:

- Fail with a typed `BuildTimedOut` error.
- Run the release step (`"close"`) anyway.

The questions a maintainer must answer are:

- Does timeout skip cleanup?
- Is the failure typed or a generic `Error`?

Default TypeScript often leaks resources on timeout because `Promise.race` does not cancel the loser.

## 2. Default TypeScript solution

```ts
async function openSandbox(log: string[]): Promise<() => Promise<void>> {
  log.push("open");
  return async () => {
    log.push("close");
  };
}

async function buildForever(): Promise<never> {
  return new Promise(() => {}); // never resolves
}

async function runWithTimeout(log: string[]): Promise<never> {
  const release = await openSandbox(log);
  try {
    return await Promise.race([
      buildForever(),
      new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error("timeout")), 5),
      ),
    ]);
  } finally {
    await release();
  }
}

const log: string[] = [];
runWithTimeout(log).catch(() => console.log("log:", log));
```

If `openSandbox` and `buildForever` run concurrently without structured scope, or if the losing
promise keeps running, you can get `"open"` without `"close"`, or `"close"` never runs because the
timeout path never awaited the release tied to interruption.

## 3. What breaks

`Promise.race` returns when the timer wins, but **`buildForever` keeps running**. There is no
interruption — the sandbox stays open in the background.

Two production facts are hidden:

- **No cancellation:** the hung build fiber/task is orphaned.
- **Cleanup is manual:** `try/finally` around `race` only runs release if you structured acquire
  correctly — and it still does not stop the loser.

Level 3's `Scope` exists precisely so Level 4 timeouts are safe.

## 4. Thunk solution by hand

Model acquire/release as a scoped thunk:

```ts
type Scoped<A> = (release: () => void) => A;

function withScope<A>(use: Scoped<A>): A {
  let released = false;
  const release = () => {
    if (!released) {
      released = true;
      /* cleanup */
    }
  };
  try {
    return use(release);
  } finally {
    release();
  }
}
```

Read it as:

> Register cleanup once; run it on normal exit, failure, **and** external cancel.

Effect's `Scope` + `acquireRelease` is this pattern with interruption wired in.

## 5. How this maps to Effect

| Hand-written scope | Real Effect |
| --- | --- |
| manual `try/finally` | `Effect.acquireRelease(acquire, release)` |
| "run inside a scope" | `Effect.scoped(...)` |
| hung promise ignored | `Effect.timeoutFail` **interrupts** the inner effect |
| generic timeout error | `onTimeout: () => new BuildTimedOut()` |

Your exercise:

```ts
export const trackedBuild = (log: Log) =>
  Effect.acquireRelease(
    Ref.update(log, (lines) => [...lines, "open"]),
    () => Ref.update(log, (lines) => [...lines, "close"]),
  ).pipe(Effect.zipRight(Effect.never));

export const runWithTimeout = (log: Log) =>
  Effect.scoped(trackedBuild(log)).pipe(
    Effect.timeoutFail({ duration: "5 millis", onTimeout: () => new BuildTimedOut() }),
  );
```

When the timeout fires, Effect interrupts `Effect.never`, runs the release finalizer, and fails
with `BuildTimedOut`. Log becomes `["open", "close"]`.

## 6. Trade-off

For a short-lived script that opens one file synchronously, `try/finally` is enough.

Use `Scope` + `timeoutFail` when:

- Work can hang (builds, shell commands, network).
- Resources must release on user cancel as well as timeout.
- Multiple nested resources compose in one program.

## 7. When plain TypeScript is enough

Reading a local config file with `fs.readFile` — no scope machinery required. A sandboxed build
that runs arbitrary commands needs guaranteed cleanup.

## 8. Nearest contrast

[04 · No resource cleanup](../../../course/contrasts/04-resource-cleanup.md) — `try/finally` vs
interruption-safe finalizers. This exercise proves the finalizer runs on timeout.

## 9. Now do the exercise

Open `exercise.ts`. Implement `trackedBuild` with `Effect.acquireRelease`, keep `Effect.scoped` +
`timeoutFail` in `runWithTimeout`, and prove the log is `["open", "close"]` even though the build
never completes.
