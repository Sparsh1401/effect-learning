# OLD.md — Exactly-once claim before using Effect

Read this before `exercise.ts`. Two workers race for one queued job. Exactly one must "win" and
build it — never zero, never two. This exercise fixes a broken read-then-write claim with atomic
`Ref.modify`.

## 1. The problem

A job has a `claimed` flag starting at `false`. Each worker calls `claim()`:

- Returns `true` if **this** caller acquired the job.
- Returns `false` if someone else already did.

Five concurrent workers must produce exactly one `true`.

The questions a caller must know are:

- Is flip `false → true` atomic?
- Can two workers both read `false` before either writes `true`?

Default TypeScript almost always does get-then-set.

## 2. Default TypeScript solution

A fair version many teams write first:

```ts
let claimed = false;

async function claim(): Promise<boolean> {
  if (claimed) return false;
  await Promise.resolve(); // scheduling gap — other workers run here
  claimed = true;
  return true;
}

async function main() {
  const results = await Promise.all(
    Array.from({ length: 5 }, () => claim()),
  );
  console.log("winners:", results.filter(Boolean).length);
}

main();
```

Expected output (buggy):

```text
winners: 5
```

Every worker saw `claimed === false` before any wrote `true`.

## 3. What breaks

The signature is:

```ts
() => Promise<boolean>
```

It promises a boolean. It hides:

- **TOCTOU race:** Read and write are separate steps. Concurrent callers interleave.
- **False exactly-once:** Several workers return `true` — the job builds multiple times.
- **Deterministic bug:** A yield between read and write (or real scheduler delay) makes the race
  reproducible in tests.

So the logic "if not taken, take it" is correct in prose but wrong as two operations. Production
queue systems use compare-and-set or lease tokens for this reason.

## 4. Thunk solution by hand

Before Effect, make the check-and-set one atomic step:

```ts
function claimAtomic(): boolean {
  let result = false;
  claimed = (() => {
    if (claimed) {
      result = false;
      return true; // still taken
    }
    result = true;
    return true; // we flipped it
  })();
  // ... still awkward in plain JS without a real mutex
  return result;
}
```

Cleaner with an explicit modify callback:

```ts
function modifyClaimed(
  f: (taken: boolean) => readonly [boolean, boolean],
): boolean {
  let out = false;
  // single critical section
  const [didClaim, next] = f(claimed);
  claimed = next;
  out = didClaim;
  return out;
}

const claimOld = (): boolean =>
  modifyClaimed((taken) => [!taken, true] as const);
// return !taken (did I win?), always set state to true if we entered
```

Read it as:

> One function reads old state and writes new state together. No gap for another worker.

## 5. How this maps to Effect

Effect's `Ref.modify` is that critical section as an Effect:

| Hand-written CAS | Real Effect |
| --- | --- |
| `let claimed = false` | `Ref.make(false)` |
| read then write | `Ref.get` + `Ref.set` — **broken** |
| atomic modify | `Ref.modify(claimed, taken => [result, newState] as const)` |
| winner: return `!taken`, set `true` | `[ !taken, true ]` inside modify |
| concurrent workers | `Effect.all(workers, { concurrency: "unbounded" })` |

Your exercise drills these directly:

```ts
const claim: Effect.Effect<boolean> = Ref.modify(claimed, (taken) =>
  taken ? ([false, true] as const) : ([true, true] as const),
);
```

If already taken → return `false`, leave `true`. If free → return `true`, set `true`. The modify
runs atomically — exactly one concurrent caller gets `true`.

The starter's `Effect.yieldNow()` between `Ref.get` and `Ref.set` exists to **deterministically**
widen the race window in tests.

## 6. Trade-off

If the queue broker (SQS, Redis) provides native visibility timeout + conditional claim, use that —
do not reimplement CAS in app code.

Use `Ref.modify` when:

- You are modeling claim logic in memory for tests or a local adapter.
- You need to understand why get-then-set loses under concurrency.
- The claim must be one atomic step without an external coordinator.

## 7. When plain TypeScript is enough

Single-threaded batch jobs with no concurrent workers can use a simple `if (!claimed)` guard. The
pattern matters when `Promise.all` or multiple fibers compete.

## 8. Nearest contrast

[05-structured-concurrency](../../../course/contrasts/05-structured-concurrency.md) — interleaved
async work exposes races that sequential code hides. Here, several "winners" are the same failure
mode as `Promise.all` siblings that should have been cancelled but were not.

## 9. Now do the exercise

Open `exercise.ts` and replace the `Ref.get` / `Ref.set` claim with one `Ref.modify`:

- Return `true` for exactly one of five concurrent callers.
- Remove the read-then-write window. Tests green.
