# OLD.md — Queue port before using Effect

Read this before `exercise.ts`. Deployments move through a pipeline; something must hand work from
producers to consumers. This exercise implements a `DeploymentQueue` port backed by Effect's `Queue`.

## 1. The problem

You need a FIFO queue of deployment ids:

- `offer(id)` enqueues without blocking the caller.
- `take` blocks until an id is available, then returns it in order.

The queue is infrastructure. Use-cases should depend on a **port**, not on `Queue` internals.

The questions a caller must know are:

- How do I enqueue work?
- How do I wait for the next id?
- Can I swap an in-memory queue for SQS/RabbitMQ later without rewriting consumers?

Default TypeScript often reaches for a bare array or EventEmitter.

## 2. Default TypeScript solution

A fair, common starting point — an array plus manual waiting:

```ts
const ids: string[] = [];
const waiters: Array<(id: string) => void> = [];

function offer(id: string): void {
  const resume = waiters.shift();
  if (resume) resume(id);
  else ids.push(id);
}

function take(): Promise<string> {
  const next = ids.shift();
  if (next !== undefined) return Promise.resolve(next);
  return new Promise((resolve) => waiters.push(resolve));
}

async function main() {
  offer("d1");
  offer("d2");
  console.log(await take());
  console.log(await take());
}

main();
```

Expected output:

```text
d1
d2
```

## 3. What breaks

The signatures are:

```ts
offer: (id: string) => void
take: () => Promise<string>
```

They hide production facts:

- **No back-pressure contract:** An unbounded array grows forever if producers outrun consumers.
- **Hand-rolled concurrency:** The waiter list is easy to get wrong under race (double resume, lost
  wakeups, no FIFO among waiters).
- **Hidden implementation:** Consumers import `./queue-module` directly. Swapping for a broker means
  rewriting every import — the port boundary does not exist.

So the code "works" in a happy-path demo, but the type says nothing about blocking semantics,
ordering guarantees, or what happens under load.

## 4. Thunk solution by hand

Before Effect, wrap a queue handle in an environment:

```ts
interface DeploymentQueuePort {
  readonly offer: (id: string) => void;
  readonly take: () => Promise<string>;
}

type OldEffect<A, R> = (env: R) => Promise<A>;

const takeNextOld = (): OldEffect<string, DeploymentQueuePort> =>
  (q) => q.take();

// adapter builds handle from an internal array + waiters
const inMemoryAdapter = (): DeploymentQueuePort => ({ ... });
```

Read it as:

> The use-case depends on `{ offer, take }`. The adapter owns the array/waiter machinery.

## 5. How this maps to Effect

Effect provides a battle-tested `Queue` and lets you expose it through a tag + layer:

| Hand-written queue | Real Effect |
| --- | --- |
| `ids[]` + waiter callbacks | `Queue.unbounded<string>()` |
| `offer(id)` | `Queue.offer(q, id)` |
| `take(): Promise<string>` | `Queue.take(q)` (Effect that blocks) |
| adapter closure | `Layer.effect(DeploymentQueue, Effect.gen(...))` |
| import queue module | `yield* DeploymentQueue` |

Your exercise drills these directly:

```ts
export const InMemoryDeploymentQueue: Layer.Layer<DeploymentQueue> =
  Layer.effect(
    DeploymentQueue,
    Effect.gen(function* () {
      const q = yield* Queue.unbounded<string>();
      return DeploymentQueue.of({
        offer: (id) => Queue.offer(q, id),
        take: Queue.take(q),
      });
    }),
  );
```

`Layer.effect` allocates the queue when the layer is provided — fresh state per test run. `take`
blocks as an Effect until `offer` supplies an id; FIFO order is guaranteed by `Queue`.

## 6. Trade-off

A local `async` queue helper inside one file is fine for a spike.

Use a port + Effect `Queue` when:

- Producers and consumers are separate use-cases wired through DI.
- You need correct blocking/FIFO without hand-rolling waiters.
- You may later swap the adapter for an external broker while keeping the tag contract.

## 7. When plain TypeScript is enough

If producer and consumer live in the same function and the queue never crosses a module boundary, a
simple array drain loop is enough. The port pattern pays off when enqueue and dequeue are in
different services under test.

## 8. Nearest contrast

[03-hidden-dependencies](../../../course/contrasts/03-hidden-dependencies.md) — importing a queue
singleton hides the infrastructure requirement. `DeploymentQueue` in `R` makes it explicit.

For concurrency semantics (blocking, ordering under load), see
[05-structured-concurrency](../../../course/contrasts/05-structured-concurrency.md) — hand-rolled
waiter lists are the kind of ad-hoc concurrency Effect's primitives replace.

## 9. Now do the exercise

Open `exercise.ts` and implement `InMemoryDeploymentQueue`:

- Allocate `Queue.unbounded<string>()` inside `Layer.effect`.
- Wire `offer` and `take` to `Queue.offer` / `Queue.take`.
- Verify FIFO: offer three ids, take three → same order. Tests green.
