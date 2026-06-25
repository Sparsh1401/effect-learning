# OLD.md — Shared state before `Ref`

Read this before `exercise.ts`. This exercise teaches why Effect state is not a plain `let` once
concurrency enters the program.

## 1. The problem

You need a tiny in-memory key/value store. Later, that store becomes the seed of the deployment store.

The store should support:

- `set`
- `get`
- `update`
- `size`

At first this sounds like a plain object or `Map`. The problem appears when multiple effects update
the same state concurrently.

## 2. Default TypeScript solution

Here is the classic lost-update bug with a plain `let`:

```ts
let count = 0;

async function increment() {
  const current = count;
  await Promise.resolve();
  count = current + 1;
}

async function main() {
  await Promise.all(Array.from({ length: 1000 }, () => increment()));
  console.log("expected 1000, got", count);
}

main();
```

Typical output:

```text
expected 1000, got 1
```

## 3. What breaks

The update is read-modify-write:

1. Read `count`.
2. Await.
3. Write `current + 1`.

The `await` gives every other task a chance to read the same old value before any write happens.
Nearly every increment writes `1`. The updates clobber each other.

## 4. Thunk solution by hand

Before Effect, you could build an atomic cell by forcing updates through a queue:

```ts
class OldRef<A> {
  private queue = Promise.resolve();

  constructor(private value: A) {}

  get(): Promise<A> {
    return Promise.resolve(this.value);
  }

  update(f: (value: A) => A): Promise<void> {
    this.queue = this.queue.then(() => {
      this.value = f(this.value);
    });
    return this.queue;
  }
}
```

Now every update runs after the previous update. You have created a tiny serialized state cell.

## 5. How this maps to Effect

Effect gives you the production version: `Ref<A>`.

```ts
const program = Effect.gen(function* () {
  const counter = yield* Ref.make(0);

  yield* Effect.all(
    Array.from({ length: 1000 }, () => Ref.update(counter, (n) => n + 1)),
    { concurrency: "unbounded" },
  );

  return yield* Ref.get(counter);
});
```

Mapping:

| Hand-written state cell | Real Effect |
| --- | --- |
| `new OldRef(0)` | `Ref.make(0)` |
| `ref.get()` | `Ref.get(ref)` |
| serialized `update(f)` | `Ref.update(ref, f)` |
| manual queue/mutex | Effect runtime atomicity |

## 6. Runnable mini-example

The Effect version should return:

```text
1000
```

because `Ref.update` applies the function atomically.

## 7. Trade-off

A plain `let` is fine when state is local, synchronous, and not shared across concurrent work.

Use `Ref` when multiple fibers may read/update the same cell, or when you want state operations to
compose as Effects.

## 8. Now do the exercise

Open `exercise.ts`. Build the key/value store around `Ref<HashMap<string, V>>`. Avoid plain mutable
state in the store implementation.
