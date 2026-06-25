# OLD.md — Cap concurrency before using Semaphore

Read this before `exercise.ts`. This exercise is about bounding how many builds run at once — the
production version of a permit gate you could write yourself.

See [06 · Level 4 — Scalable Production Architecture](../../../course/06-level4-scalable.md) §1.

## 1. The problem

Your build runner accepts many deployment ids at once. Each build uses CPU and disk. Without a cap,
20 concurrent builds can all start immediately and overwhelm the worker.

You need:

- A hard limit on in-flight builds (e.g. 3 at a time).
- A high-water mark so tests can prove the cap was never exceeded.

The questions a maintainer must answer are:

- What happens when build #4 arrives while 3 are already running?
- Can we prove the max-in-flight count stayed at or below the cap?

Default TypeScript usually answers neither from the type alone.

## 2. Default TypeScript solution

This is the common starting point — fire every build and hope the machine survives:

```ts
interface BuildStats {
  current: number;
  max: number;
}

const stats: BuildStats = { current: 0, max: 0 };

async function runBuild(_id: string): Promise<void> {
  stats.current += 1;
  stats.max = Math.max(stats.max, stats.current);
  await new Promise((r) => setTimeout(r, 10));
  stats.current -= 1;
}

async function main() {
  await Promise.all(Array.from({ length: 20 }, (_, i) => runBuild(`b${i}`)));
  console.log("max in-flight:", stats.max);
}

main();
```

Typical output with no cap:

```text
max in-flight: 20
```

## 3. What breaks

There is no gate. Every `runBuild` increments `current` and starts work immediately.

Two production facts are hidden:

- **Unbounded fan-out:** `Promise.all` launches all 20 builds at once. Memory and CPU spike.
- **Racey stats:** If you later add async gaps between read and write of `current`, the counter
  itself can lie — same lost-update bug as a plain `let`.

The signature `(_id: string) => Promise<void>` says "eventually finishes." It does not say "waits
for a permit" or "never exceeds N concurrent."

## 4. Thunk solution by hand

Before Effect, build a counting semaphore yourself:

```ts
class OldSemaphore {
  private permits: number;
  private waiters: Array<() => void> = [];

  constructor(n: number) {
    this.permits = n;
  }

  async withPermit<A>(run: () => Promise<A>): Promise<A> {
    await this.acquire();
    try {
      return await run();
    } finally {
      this.release();
    }
  }

  private acquire(): Promise<void> {
    if (this.permits > 0) {
      this.permits -= 1;
      return Promise.resolve();
    }
    return new Promise((resolve) => this.waiters.push(resolve));
  }

  private release(): void {
    const next = this.waiters.shift();
    if (next) next();
    else this.permits += 1;
  }
}

const sem = new OldSemaphore(3);
const stats = { current: 0, max: 0 };

const runBuild = (id: string) =>
  sem.withPermit(async () => {
    stats.current += 1;
    stats.max = Math.max(stats.max, stats.current);
    await new Promise((r) => setTimeout(r, 10));
    stats.current -= 1;
  });
```

Read it as:

> Acquire a permit before work; release it in `finally` no matter what.

Now 20 builds queue behind 3 permits. `stats.max` should stay at 3.

## 5. How this maps to Effect

Effect ships the production version: `Effect.makeSemaphore` + `withPermits`.

| Hand-written gate | Real Effect |
| --- | --- |
| `new OldSemaphore(n)` | `Effect.makeSemaphore(n)` |
| `sem.withPermit(effect)` | `sem.withPermits(1)(effect)` |
| manual `current/max` counter | `Ref<BuildStats>` updated inside the permit |
| `finally { release() }` | `Effect.ensuring(decrement)` inside `withPermits` |

Your exercise wraps each build like this:

```ts
const semaphore = yield* Effect.makeSemaphore(maxConcurrent);

const run = (_id: string) =>
  semaphore.withPermits(1)(
    Ref.update(stats, increment).pipe(
      Effect.zipRight(Effect.sleep("1 millis")),
      Effect.ensuring(Ref.update(stats, decrement)),
    ),
  );
```

`withPermits` acquires before the inner effect and releases after — including on interruption.
The `Ref` tracks the high-water mark for tests.

## 6. Trade-off

For a script that runs one build at a time, a plain sequential `for` loop is enough.

Use a semaphore when:

- Many callers can trigger work concurrently.
- Shared resources (CPU, DB connections, API rate limits) need a hard cap.
- You want permit scope tied to Effect interruption, not manual `try/finally`.

## 7. When plain TypeScript is enough

A single-user CLI that processes one deployment id per invocation does not need `Semaphore`.
A bounded worker pool serving many tenants does.

## 8. Nearest contrast

[05 · `Promise.all` has no safety](../../../course/contrasts/05-structured-concurrency.md) — the
same unbounded fan-out problem, solved here with explicit backpressure instead of hoping the OS
survives.

## 9. Now do the exercise

Open `exercise.ts`. Create a `Semaphore` from `maxConcurrent`, wrap each build in
`withPermits(1)`, and keep tracking `{ current, max }` in the existing `Ref`. Prove 20 concurrent
builds with cap 3 never report `max > 3`.
