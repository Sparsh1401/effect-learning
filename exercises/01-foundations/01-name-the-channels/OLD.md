# OLD.md — Name the channels before using Effect

Read this before `exercise.ts`. The goal is to see why `Effect<A, E, R>` is not random syntax.
It is the production version of a thunk you could write yourself.

## 1. The problem

You call `getUser("ghost")`. It needs a database and may fail when the user is missing.

The questions a caller must know are:

- What do I get if it succeeds?
- What can fail?
- What dependency must exist before I can run it?

Default TypeScript usually answers only the first question.

## 2. Default TypeScript solution

This is the normal version most teams write first:

```ts
interface User {
  readonly id: string;
  readonly name: string;
}

const db = {
  query: async (id: string): Promise<User | null> =>
    id === "u1" ? { id, name: "Ada" } : null,
};

async function getUser(id: string): Promise<User> {
  const row = await db.query(id);
  if (row === null) throw new Error(`user ${id} not found`);
  return row;
}

async function main() {
  console.log(await getUser("u1"));
  await getUser("ghost").catch((e) => console.log("surprise:", e.message));
}

main();
```

Expected output:

```text
{ id: 'u1', name: 'Ada' }
surprise: user ghost not found
```

## 3. What breaks

The signature is:

```ts
(id: string) => Promise<User>
```

That only shows the success value, `User`.

It hides two production facts:

- Hidden failure: `getUser` can fail with "user not found".
- Hidden requirement: `getUser` needs `db` to exist.

So the type says "I eventually give you a `User`," but the body says "I also need a database and
may throw." The caller has to read the implementation to know the real contract.

## 4. Thunk solution by hand

Before Effect, build the missing shape yourself.

```ts
type Result<A, E> =
  | { readonly _tag: "Ok"; readonly value: A }
  | { readonly _tag: "Err"; readonly error: E };

type OldEffect<A, E = never, R = never> = (env: R) => Result<A, E>;
```

Read it as:

> Give me an environment `R`; when you run me, I either succeed with `A` or fail with `E`.

Now write the same idea without Effect:

```ts
interface User {
  readonly id: string;
  readonly name: string;
}

interface Database {
  readonly query: (id: string) => User | null;
}

class UserNotFound {
  readonly _tag = "UserNotFound";
  constructor(readonly id: string) {}
}

const getUserOld = (id: string): OldEffect<User, UserNotFound, Database> =>
  (db) => {
    const row = db.query(id);
    if (row === null) {
      return { _tag: "Err", error: new UserNotFound(id) };
    }
    return { _tag: "Ok", value: row };
  };

const testDb: Database = {
  query: (id) => (id === "u1" ? { id, name: "Ada" } : null),
};

console.log(getUserOld("u1")(testDb));
console.log(getUserOld("ghost")(testDb));
```

Expected output:

```text
{ _tag: 'Ok', value: { id: 'u1', name: 'Ada' } }
{ _tag: 'Err', error: UserNotFound { id: 'ghost', _tag: 'UserNotFound' } }
```

This is already better than `Promise<User>` because all three channels are visible:

```ts
OldEffect<User, UserNotFound, Database>
//        A     E             R
```

## 5. How this maps to Effect

Effect is this same idea, with a real runtime, async support, interruption, tracing, resource safety,
and many combinators.

| Hand-written thunk | Real Effect |
| --- | --- |
| `OldEffect<A, E, R>` | `Effect.Effect<A, E, R>` |
| `{ _tag: "Ok", value }` | `Effect.succeed(value)` |
| `{ _tag: "Err", error }` | `Effect.fail(error)` |
| `(env: R) => ...` | `Context.Tag` requirement in `R` |
| calling `oldEffect(env)` | `Effect.provide...` then `Effect.runPromise` at the edge |

Your exercise drills these three constructors/channels directly:

```ts
export const succeedFortyTwo: Effect.Effect<number, never, never> =
  Effect.succeed(42);

export const failWithBoom: Effect.Effect<never, Boom, never> =
  Effect.fail(new Boom({ why: "kaboom" }));

export const greetFromContext: Effect.Effect<string, never, Greeter> =
  Effect.gen(function* () {
    const greeter = yield* Greeter;
    return greeter.greet("Effect");
  });
```

The last one is the `R` channel. `yield* Greeter` means: "read the `Greeter` service from the
environment." In the hand-written thunk, that was the `env` argument.

## 6. Where `Effect.gen` fits

`Effect.gen` is like writing a bigger thunk in normal top-to-bottom style.

Hand-written sequencing would look like this:

```ts
const programOld = (greeter: { greet: (name: string) => string }) => {
  const message = greeter.greet("Effect");
  return { _tag: "Ok", value: message } as const;
};
```

The Effect version is:

```ts
const program = Effect.gen(function* () {
  const greeter = yield* Greeter;
  return greeter.greet("Effect");
});
```

`yield* Greeter` is the "get from environment" step. If a yielded Effect fails, `gen` stops there
and returns that failure, just like your hand-written `Result` code would return `Err` early.

## 7. Trade-off

For one tiny local function, passing a parameter and returning `null` might be enough.

Use Effect when the function boundary matters: the caller must know success, failure, and required
services without reading the body.

## 8. Now do the exercise

Open `exercise.ts` and make the three explicit type annotations true:

- `Effect<number, never, never>` means succeeds with a number, cannot fail, needs nothing.
- `Effect<never, Boom, never>` means never succeeds, fails with `Boom`, needs nothing.
- `Effect<string, never, Greeter>` means succeeds with a string, cannot fail, needs `Greeter`.
