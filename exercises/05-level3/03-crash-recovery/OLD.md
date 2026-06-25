# OLD.md — Crash recovery before using Effect

Read this before `exercise.ts`. A worker claims a job, crashes before acking. Without a visibility
timeout the job is locked forever. This exercise adds expiry so dead workers release the claim.

## 1. The problem

A durable queue tracks when a job was claimed:

- `claim(now)` → `true` if this caller acquired the job.
- `ack()` → release the job (success path).

If a worker dies after `claim` but before `ack`, another worker must be able to reclaim after
`visibilityMs` milliseconds.

The questions a caller must know are:

- When is a claim still valid?
- When should a new worker be allowed to take over?

Default TypeScript often uses a boolean `claimed` flag with no timestamp.

## 2. Default TypeScript solution

A fair starting point — boolean lock, no expiry:

```ts
let claimed = false;

function claim(_now: number): boolean {
  if (claimed) return false;
  claimed = true;
  return true;
}

function ack(): void {
  claimed = false;
}

// worker 1 claims, crashes — never calls ack
claim(0);
console.log("reclaim soon:", claim(100)); // false — stuck forever
```

Expected output (buggy):

```text
reclaim soon: false
```

The job is lost. No timeout releases the lock.

## 3. What breaks

The model is:

```ts
claimed: boolean
```

It hides production facts:

- **No crash recovery:** A dead worker's claim never expires. The queue stalls.
- **No visibility window:** Real systems (SQS, Beanstalk) record *when* the claim happened and
  compare against `visibilityTimeout`.
- **Boolean is not enough:** You need `claimedAt: number | null` and a time check inside the atomic
  claim step.

So "claimed" conflates "someone is working" with "someone might be dead." Production queues
distinguish the two with timestamps.

## 4. Thunk solution by hand

Before Effect, store claim time and check expiry atomically:

```ts
let claimedAt: number | null = null;

function claim(now: number, visibilityMs: number): boolean {
  const reclaimable =
    claimedAt === null || now - claimedAt >= visibilityMs;
  if (!reclaimable) return false;
  claimedAt = now;
  return true;
}

function ack(): void {
  claimedAt = null;
}

console.log(claim(0, 30_000));   // true — fresh
console.log(claim(1000, 30_000)); // false — still visible
console.log(claim(31_000, 30_000)); // true — expired, reclaim
```

Read it as:

> A claim is a lease with a clock. Expired lease → job is free again.

The check and update must be one atomic step — same as exactly-once claim.

## 5. How this maps to Effect

Effect holds `claimedAt` in `Ref` and uses `Ref.modify` for atomic claim:

| Hand-written lease | Real Effect |
| --- | --- |
| `let claimedAt: number \| null` | `Ref.make<number \| null>(null)` |
| `now - at >= visibilityMs` | same check inside modify |
| boolean `claimed` | timestamp records *when* |
| `ack()` clears lock | `Ref.set(claimedAt, null)` |
| `makeQueue(visibilityMs)` | closure captures timeout in claim |

Your exercise drills these directly:

```ts
const claim = (now: number): Effect.Effect<boolean> =>
  Ref.modify(claimedAt, (at) => {
    const reclaimable = at === null || now - at >= visibilityMs;
    return reclaimable ? ([true, now] as const) : ([false, at] as const);
  });

const ack = Ref.set(claimedAt, null);
```

Fresh job → `at === null` → acquire with `now`. Active lease → reject. Expired lease → re-acquire
with new `now`.

## 6. Trade-off

Managed queue services implement visibility timeout for you. Reimplement only in adapters or tests.

Use this pattern when:

- You model queue semantics in memory to learn crash recovery.
- Workers can die between claim and ack (always true in distributed systems).
- At-least-once delivery is acceptable if downstream work is idempotent (see L3·01).

## 7. When plain TypeScript is enough

A synchronous script that always calls `ack` in `finally` on one machine may never need expiry.
The pattern matters when processes crash and others must reclaim.

## 8. Nearest contrast

[04-resource-cleanup](../../../course/contrasts/04-resource-cleanup.md) — ack is the finalizer that
releases the lease. Crashing before ack is like skipping `finally`; visibility timeout is the safety
net. The stretch question in the README relates this to `Effect.ensuring`.

## 9. Now do the exercise

Open `exercise.ts` and fix `claim` inside `makeQueue`:

- Reclaim when `claimedAt === null` or `now - claimedAt >= visibilityMs`.
- Keep `ack` clearing the claim.
- Verify: fresh claim succeeds; too-soon reclaim fails; after timeout succeeds. Tests green.
