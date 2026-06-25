# 01 · Name the channels (A, E, R)

**Type:** concept + implementation · **Time:** 15 min

Three effects, three jobs — one exercises each type parameter of `Effect<A, E, R>`.
Open `exercise.ts` and implement each export so the **explicit type annotation is true**.
The annotations are the whole point: they force you to put values in the right channel.

Read [`OLD.md`](./OLD.md) first. It shows the default TypeScript version, the hand-written thunk
version, and how that maps to `Effect.succeed`, `Effect.fail`, `Effect.gen`, and `Context.Tag`.

1. `succeedFortyTwo` — succeeds with `42`. Channels: `<number, never, never>`.
2. `failWithBoom` — always fails with a `Boom` tagged error. Channels: `<never, Boom, never>`.
3. `greetFromContext` — reads a `Greeter` service and returns its greeting. Channels:
   `<string, never, Greeter>`.

## Run

```bash
npx tsx exercises/01-foundations/01-name-the-channels/exercise.ts
npx vitest run exercises/01-foundations/01-name-the-channels
```

## Staged hints

1. **Directional:** which constructor _produces_ a value? which _produces_ a failure? which
   _reads_ something out of context?
2. **API:** `Effect.succeed`, `Effect.fail`, and `yield*`-ing the `Greeter` tag inside `Effect.gen`.
3. **Partial:** `greetFromContext = Effect.gen(function* () { const g = yield* Greeter; /* ... */ })`.
4. Ask "show me the solution" to reveal `solution.ts` reasoning.

## Completion criteria

- [ ] File typechecks with the annotations unchanged.
- [ ] Test green.
- [ ] You can say out loud what each of the three params means here.
