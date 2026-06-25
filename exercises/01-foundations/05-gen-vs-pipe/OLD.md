# OLD.md — `gen` and `pipe` before choosing a style

Read this before `exercise.ts`. This exercise is not about which style is morally better. It is about
seeing that both styles sequence the same lazy, typed effects.

## 1. The problem

You need to:

1. Find a user.
2. Use the user id to find orders.
3. Return `{ name, orderCount }`.

The second step depends on the first, and the final result needs values from both steps.

## 2. Default TypeScript solution

Plain TypeScript gives you `.then()` or `async`/`await`:

```ts
const findUser = (id: string) => Promise.resolve({ id, name: "Ada" });
const findOrders = (userId: string) => Promise.resolve([{ amount: 3 }, { amount: 4 }]);

function withThen(id: string): Promise<{ user: { name: string }; total: number }> {
  return findUser(id).then((user) =>
    findOrders(user.id).then((orders) => ({
      user,
      total: orders.reduce((s, o) => s + o.amount, 0),
    })),
  );
}

async function withAwait(id: string) {
  const user = await findUser(id);
  const orders = await findOrders(user.id);
  return { user, total: orders.reduce((s, o) => s + o.amount, 0) };
}
```

## 3. What breaks

`.then()` chains compose, but keeping intermediate values often creates nesting.

`async`/`await` reads nicely, but it works over eager Promises and untyped rejection. Attaching retry,
timeout, tracing, or typed recovery to one step requires custom wrapping.

## 4. Thunk solution by hand

A tiny lazy effect can support both styles too:

```ts
type Result<A, E> =
  | { readonly _tag: "Ok"; readonly value: A }
  | { readonly _tag: "Err"; readonly error: E };

type OldEffect<A, E = never> = () => Result<A, E>;

const map = <A, B, E>(effect: OldEffect<A, E>, f: (a: A) => B): OldEffect<B, E> =>
  () => {
    const result = effect();
    return result._tag === "Ok" ? { _tag: "Ok", value: f(result.value) } : result;
  };

const flatMap = <A, B, E1, E2>(
  effect: OldEffect<A, E1>,
  f: (a: A) => OldEffect<B, E2>,
): OldEffect<B, E1 | E2> =>
  () => {
    const result = effect();
    return result._tag === "Ok" ? f(result.value)() : result;
  };
```

`flatMap` is the core operation behind both `pipe` and `gen`: run one effect, unwrap success, stop on
failure.

## 5. How this maps to Effect

Effect gives you two syntaxes over the same operation.

`Effect.gen` is the top-to-bottom style:

```ts
const summaryGen = (id: string) =>
  Effect.gen(function* () {
    const user = yield* getUser(id);
    const orders = yield* getOrders(user.id);
    return { name: user.name, orderCount: orders.length };
  });
```

`pipe` is the value-flow style:

```ts
const summaryPipe = (id: string) =>
  getUser(id).pipe(
    Effect.flatMap((user) =>
      getOrders(user.id).pipe(
        Effect.map((orders) => ({ name: user.name, orderCount: orders.length })),
      ),
    ),
  );
```

Mapping:

| Hand-written thunk | Real Effect |
| --- | --- |
| `map(old, f)` | `Effect.map(f)` |
| `flatMap(old, f)` | `Effect.flatMap(f)` |
| manual early return on `Err` | `yield*` inside `Effect.gen` |
| nested closure to keep values | `const` bindings inside `gen` |

## 6. Runnable mini-example

Both versions should produce the same value:

```text
{ name: 'Ada', orderCount: 2 }
```

Prefer `gen` when you need several intermediate names. Prefer `pipe` when one value flows through a
short sequence of transformations.

## 7. Trade-off

For two plain awaits and no typed errors, `async`/`await` is lighter.

Use `gen`/`pipe` once the steps are Effects and you want typed errors, dependencies, retry, timeout,
or tracing to compose uniformly.

## 8. Now do the exercise

Open `exercise.ts`. Implement the same logic twice: once with `Effect.gen`, once with `pipe`.
