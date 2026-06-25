# OLD.md — Service construction before `Effect.Service`

Read this before `exercise.ts`. This exercise teaches a service that owns setup state.

## 1. The problem

You need a `Counter` service backed by internal state. It should be fresh when its layer is built,
and callers should use the service through a contract rather than a global singleton.

## 2. Default TypeScript solution

Plain TypeScript often creates the service at module load:

```ts
function buildCounter() {
  let value = 0;
  return {
    increment: () => ++value,
    value: () => value,
  };
}

export const counter = buildCounter();

export function bumpTwice() {
  counter.increment();
  counter.increment();
  return counter.value();
}
```

## 3. What breaks

Construction runs when the module is imported, not when the app chooses to build that dependency.

There is one global instance. Tests can leak state into each other unless they reset the module.

If construction can fail or needs other services, the failure/dependencies are not represented in a
service layer.

## 4. Thunk solution by hand

Before Effect, make construction lazy:

```ts
type Layer<R> = () => R;

interface Counter {
  readonly increment: () => number;
  readonly value: () => number;
}

const CounterLayer: Layer<Counter> = () => {
  let current = 0;
  return {
    increment: () => ++current,
    value: () => current,
  };
};

const counter = CounterLayer();
counter.increment();
counter.increment();
console.log(counter.value());
```

Expected output:

```text
2
```

This is already closer: service construction is a recipe, not an import-time singleton.

## 5. How this maps to Effect

`Effect.Service` bundles the tag, interface, and default layer:

```ts
export class Counter extends Effect.Service<Counter>()("Counter", {
  effect: Effect.gen(function* () {
    const ref = yield* Ref.make(0);
    return {
      increment: Ref.updateAndGet(ref, (n) => n + 1),
      value: Ref.get(ref),
    };
  }),
}) {}
```

Mapping:

| Hand-written layer | Real Effect |
| --- | --- |
| `() => Counter` | `Counter.Default` layer |
| internal `let` | `Ref` allocated during layer construction |
| global singleton | service provided to one program/runtime |
| manual constructor | `Effect.Service(... { effect })` |

## 6. Runnable mini-example

```ts
const bumpTwice = Effect.gen(function* () {
  const counter = yield* Counter;
  yield* counter.increment;
  yield* counter.increment;
  return yield* counter.value;
});
```

Provided with `Counter.Default`, this should return `2` from a fresh counter.

## 7. Trade-off

A plain module export is simpler for a stateless helper that cannot fail and never needs swapping.

Use `Effect.Service` when construction has state, setup, dependencies, failure, or environment-specific
implementations.

## 8. Now do the exercise

Open `exercise.ts`. Implement `Counter` with `Effect.Service`, allocate a `Ref`, and make `bumpTwice`
use the service.
