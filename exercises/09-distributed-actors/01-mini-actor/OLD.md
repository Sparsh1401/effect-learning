# OLD.md — Mini actor before using Effect

Read this before `exercise.ts`. This exercise is about **serialized state**: an actor object whose
`increment` updates a `Ref` atomically — stand-in for one-message-at-a-time actor semantics.

## 1. The problem

Many fibers will call `increment` concurrently. Without atomic updates, counts race and lose
increments.

The questions a maintainer must answer are:

- Where does actor state live?
- Is `increment` a real update or a no-op?
- Can 100 concurrent increments yield `100`?

Default TypeScript uses `let count = 0` with plain `++`.

## 2. Default TypeScript solution

This is the normal version most teams write first:

```ts
let count = 0;

const actor = {
  increment: () => {
    // BUG: forgot to increment — or worse, count++ races under concurrency.
  },
  get: () => count,
};

actor.increment();
actor.increment();
console.log(actor.get());
```

Expected output:

```text
0
```

State never moves — same bug as `Effect.void` in the starter.

## 3. What breaks

The starter returns:

```ts
increment: Effect.void,
```

`Effect.void` succeeds without touching the `Ref`. Under concurrency, even `count++` would be racy
without serialization or atomic refs.

- **No state transition:** increment is a no-op.
- **Race window:** shared mutable variables lose updates across fibers.

Real cluster actors use a mailbox for serial processing; this exercise focuses on atomic `Ref.update`.

## 4. Thunk solution by hand

Before Effect, serialize updates through one owner or atomic ops:

```ts
let count = 0;
const lock = { busy: false }; // illustrative — real code uses proper mutex or queue

const incrementOld = (): void => {
  count = count + 1; // still racy without a mailbox; Ref.update is the Effect answer
};

incrementOld();
incrementOld();
console.log(count);
```

Expected output:

```text
2
```

For concurrent pressure, you need either a mailbox fiber or atomic ref updates — the exercise uses
the latter.

## 5. How this maps to Effect

Effect's `Ref` gives atomic modify/update suitable for actor state:

| Hand-written mutable | Real Effect |
| --- | --- |
| `let count = 0` | `yield* Ref.make(0)` |
| no-op increment | `Ref.update(count, (n) => n + 1)` |
| read state | `Ref.get(count)` |
| actor factory | `makeActor: Effect.Effect<Actor>` |

Your exercise:

```ts
export const makeActor: Effect.Effect<Actor> = Effect.gen(function* () {
  const count = yield* Ref.make(0);
  return {
    // TODO: increment the Ref atomically.
    increment: Effect.void,
    get: Ref.get(count),
  };
});
```

Replace `Effect.void` with `Ref.update(count, (n) => n + 1)` (or equivalent). Keep `get` as
`Ref.get(count)`.

## 6. Trade-off

A full actor is Queue + Fiber + mailbox. This mini-actor trades mailbox realism for a small atomic
state core you can test with `Effect.all(..., { concurrency: "unbounded" })`.

## 7. When plain TypeScript is enough

Single-threaded synchronous code with no concurrent callers can use a module-level number. Refs matter
when fibers interleave updates.

## 8. Nearest contrast

Concurrent safety — [05-structured-concurrency](../../../course/contrasts/05-structured-concurrency.md).
Chapter: [09 · Distributed Effect — Actors, Clusters & GenServer](../../../course/09-distributed-cluster.md)
§1 (The actor model — `Ref` + serialized updates).

## 9. Now do the exercise

Open `exercise.ts`. Make `increment` atomically bump the `Ref`. One hundred concurrent increments
should produce a final count of `100`.
