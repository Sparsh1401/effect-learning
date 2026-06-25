# Effect Combinators, by Example — _what happens when it runs_

> **How to read this file.** Every entry is the same four beats, in the spirit of Kit Langton's
> [visual-effect](https://github.com/kitlangton/visual-effect):
>
> 1. **What it does** — one sentence.
> 2. **Example** — a tiny, real snippet.
> 3. **▶ When it runs** — a step-by-step trace of what actually happens.
> 4. **= Output** — what you'd see.
>
> Two rules that make all of it make sense:
>
> - An `Effect` is a **recipe**, exactly like your `type Effect<A> = () => A` thunk. Building one runs
>   **nothing**. Execution happens only at `Effect.runSync` / `Effect.runPromise` — "the edge."
> - `map` vs `flatMap` comes down to one question: does your function return a **plain value** (`map`)
>   or **another Effect** (`flatMap`)?
>
> Run any example yourself: drop it in a file and `npx tsx file.ts`.
> Deeper interactive practice: Kit Langton's [effect.institute](https://www.effect.institute/) and
> [effect-solutions](https://github.com/kitlangton/effect-solutions).

```ts
import { Effect } from "effect";
```

---

## 1 · Constructors — getting _into_ an Effect

### `Effect.succeed` — wrap a value you already have

**What it does:** lifts a plain value into an Effect that always succeeds.

```ts
const program = Effect.succeed(42);
console.log(Effect.runSync(program));
```

**▶ When it runs:** `runSync` looks at the recipe, sees "already a value: 42," hands it back. No work.

**= Output:** `42`

---

### `Effect.sync` — wrap a thunk that _does_ something (and can't fail)

**What it does:** defers a synchronous side-effect until the Effect is run.

```ts
const now = Effect.sync(() => Date.now());
console.log(Effect.runSync(now));
console.log(Effect.runSync(now)); // runs the thunk AGAIN
```

**▶ When it runs:** each `runSync` calls the thunk fresh — so you get two different timestamps. (This is
laziness: the recipe is reusable.)

**= Output:** `1718000000000` then `1718000000005` (two different numbers)

---

### `Effect.fail` — your `throw`, but typed

**What it does:** produces a **typed, expected** failure that lives in the `E` channel.

```ts
import { Data } from "effect";
class NotFound extends Data.TaggedError("NotFound")<{ id: string }> {}

const program = Effect.fail(new NotFound({ id: "u1" }));
console.log(Effect.runSyncExit(program)); // use *Exit to see the failure
```

**▶ When it runs:** the recipe says "fail with this value." `runSyncExit` returns a `Failure` carrying
the `NotFound`. (`runSync` would throw it instead.)

**= Output:** `{ _tag: 'Failure', cause: { _tag: 'Fail', error: NotFound { id: 'u1' } } }`

---

### `Effect.try` — run code that might `throw`, capture it as a failure

**What it does:** wraps throwing sync code; the thrown error becomes a typed failure.

```ts
const parsed = Effect.try({
  try: () => JSON.parse("{ broken"),
  catch: (e) => new Error(`bad json: ${e}`),
});
console.log(Effect.runSyncExit(parsed));
```

**▶ When it runs:** `JSON.parse` throws → `try` catches it → runs your `catch` → fails with that Error.

**= Output:** a `Failure` carrying `bad json: SyntaxError...`

---

### `Effect.promise` / `Effect.tryPromise` — async work

**What it does:** `promise` wraps an async op that won't reject; `tryPromise` wraps one that might.

```ts
const user = Effect.tryPromise({
  try: () => fetch("https://api.example.com/u1").then((r) => r.json()),
  catch: (e) => new Error(`network: ${e}`),
});
// Effect<any, Error>  — async, so you run it with runPromise:
Effect.runPromise(user).then(console.log);
```

**▶ When it runs:** `runPromise` starts the fetch, awaits it; on reject your `catch` maps it into the
`E` channel instead of an unhandled rejection.

**= Output:** the parsed JSON, or a `Failure` with `network: ...`

---

## 2 · Transforming the success value

### `Effect.map` — transform the value; `f` returns a **plain value**

**What it does:** runs the effect, applies `f` to the success, wraps the result back up.

```ts
const program = Effect.succeed(10).pipe(
  Effect.map((n) => n * 2),
  Effect.map((n) => `result: ${n}`),
);
console.log(Effect.runSync(program));
```

**▶ When it runs:**

```
succeed(10)        -> 10
map(n => n*2)      -> 20
map(n => `...`)    -> "result: 20"
```

**= Output:** `result: 20`

> Thunk view: `map(eff, f) = () => f(eff())`.

---

### `Effect.as` — replace the value with a constant

**What it does:** ignores the success value, substitutes a fixed one.

```ts
const program = Effect.sync(() => console.log("saving...")).pipe(
  Effect.as("done"),
);
console.log(Effect.runSync(program));
```

**▶ When it runs:** the thunk logs `saving...`, then `as` throws away its `undefined` and yields `"done"`.

**= Output:**

```
saving...
done
```

---

### `Effect.flatMap` — sequence; `f` returns **another Effect**

**What it does:** runs the effect, feeds the value into `f`, then runs the Effect `f` returns.

```ts
const getId = Effect.succeed("u1");
const fetchName = (id: string) => Effect.succeed(`name-of-${id}`);

const program = getId.pipe(Effect.flatMap((id) => fetchName(id)));
console.log(Effect.runSync(program));
```

**▶ When it runs:**

```
getId              -> "u1"
flatMap: call fetchName("u1") -> Effect.succeed("name-of-u1")
                   run THAT effect -> "name-of-u1"
```

**= Output:** `name-of-u1`

> Thunk view: `flatMap(eff, f) = () => f(eff())()` — note the **extra `()`**: you must also run the
> effect `f` returns. That extra run is the entire difference from `map`. Use `map` if `f` returns a
> value; use `flatMap` if `f` returns an Effect (otherwise you'd get `Effect<Effect<...>>`).

---

### `Effect.andThen` — flexible "do this next" (value, Effect, or function)

**What it does:** the swiss-army sequencer — accepts a value, an Effect, a function, or a Promise.

```ts
const program = Effect.succeed(5).pipe(
  Effect.andThen((n) => Effect.succeed(n + 1)), // function returning Effect
  Effect.andThen((n) => n * 10), // function returning value
  Effect.andThen("constant"), // plain value, ignores previous
);
console.log(Effect.runSync(program));
```

**▶ When it runs:** `5 → 6 → 60 → "constant"` (the last `andThen` discards `60`).

**= Output:** `constant`

> Rule of thumb: reach for `map`/`flatMap` when you want clarity about value-vs-Effect; `andThen` when
> you just want "then do this."

---

### `Effect.tap` — run a side-effect, keep the **original** value

**What it does:** like `flatMap`, but the original value passes through unchanged (great for logging).

```ts
const program = Effect.succeed(99).pipe(
  Effect.tap((n) => Effect.sync(() => console.log(`got ${n}`))),
  Effect.map((n) => n + 1),
);
console.log(Effect.runSync(program));
```

**▶ When it runs:**

```
succeed(99)  -> 99
tap: run the log effect (prints "got 99"), THROW AWAY its result, keep 99
map(+1)      -> 100
```

**= Output:**

```
got 99
100
```

> `map` returns `f`'s result; `tap` returns the original. That's the only difference.

---

### `Effect.flatten` — collapse a nested Effect

**What it does:** turns `Effect<Effect<A>>` into `Effect<A>`.

```ts
const nested = Effect.succeed(Effect.succeed("deep"));
console.log(Effect.runSync(Effect.flatten(nested)));
```

**▶ When it runs:** run outer → get an inner Effect → run that → `"deep"`. (`flatten` is `flatMap(x => x)`.)

**= Output:** `deep`

---

## 3 · Sequencing many steps — `Effect.gen`

**What it does:** write a chain of `flatMap`s as straight-line code. `yield*` "unwraps" each Effect's value.

```ts
const program = Effect.gen(function* () {
  const a = yield* Effect.succeed(2);
  const b = yield* Effect.succeed(3);
  console.log(`a=${a} b=${b}`);
  return a + b;
});
console.log(Effect.runSync(program));
```

**▶ When it runs:** each `yield*` runs that effect and binds its value, like `await`. If any step
**failed**, the rest is skipped and the whole thing fails with that error.

**= Output:**

```
a=2 b=3
5
```

> `yield*` is your thunk's `const a = eff()` line. `gen` is just nested `flatMap` made readable.

---

## 4 · Combining multiple effects

### `Effect.all` — run several, collect all results

**What it does:** runs a collection of effects and gathers their successes (array in → array out;
object in → object out).

```ts
const program = Effect.all([
  Effect.succeed(1),
  Effect.succeed(2),
  Effect.succeed(3),
]);
console.log(Effect.runSync(program)); // tuple

const obj = Effect.all({ x: Effect.succeed("a"), y: Effect.succeed("b") });
console.log(Effect.runSync(obj)); // object
```

**▶ When it runs:** runs each effect (sequentially by default; add `{ concurrency: n }` for parallel),
collects results positionally. **If any one fails, `all` fails** with that error.

**= Output:**

```
[ 1, 2, 3 ]
{ x: 'a', y: 'b' }
```

---

### `Effect.zip` / `zipLeft` / `zipRight` — combine exactly two

**What it does:** `zip` → both values as a pair; `zipLeft` keeps the left; `zipRight` keeps the right.

```ts
console.log(
  Effect.runSync(Effect.zip(Effect.succeed("L"), Effect.succeed("R"))),
);
console.log(
  Effect.runSync(Effect.zipRight(Effect.succeed("L"), Effect.succeed("R"))),
);
```

**▶ When it runs:** both effects run; `zip` returns `["L","R"]`; `zipRight` runs both but returns only `"R"`.

**= Output:**

```
[ 'L', 'R' ]
R
```

---

### `Effect.forEach` — map each item to an effect, collect results

**What it does:** your `repeat`, generalized — runs an effect per item, with optional bounded concurrency.

```ts
const program = Effect.forEach([1, 2, 3], (n) => Effect.succeed(n * n), {
  concurrency: 2,
});
console.log(Effect.runSync(program));
```

**▶ When it runs:** runs the function for each item (≤2 in flight here), collects results **in input
order** regardless of finish order.

**= Output:** `[ 1, 4, 9 ]`

---

## 5 · The error channel — recovering from failures

> The thunk model fakes these with `try/catch`. Real Effect makes them **typed**: the compiler tracks
> which errors remain.

### `Effect.catchAll` — handle _any_ failure with a new effect

```ts
class Boom extends Data.TaggedError("Boom")<{}> {}
const risky = Effect.fail(new Boom());

const safe = risky.pipe(Effect.catchAll(() => Effect.succeed("recovered")));
console.log(Effect.runSync(safe));
```

**▶ When it runs:** `risky` fails → `catchAll` catches it → runs your fallback effect → succeeds.
After this, the error type is `never` (you handled everything).

**= Output:** `recovered`

---

### `Effect.catchTag` — handle _one specific_ error, leave the rest

```ts
class NotFound extends Data.TaggedError("NotFound")<{}> {}
class Timeout extends Data.TaggedError("Timeout")<{}> {}

const program = (e: NotFound | Timeout) =>
  Effect.fail(e).pipe(
    Effect.catchTag("NotFound", () => Effect.succeed("used default")),
  );

console.log(Effect.runSync(program(new NotFound()))); // caught
console.log(Effect.runSyncExit(program(new Timeout()))); // NOT caught -> still fails
```

**▶ When it runs:** matches the `_tag`. `NotFound` is handled → success. `Timeout` is **not** handled →
stays a failure, and stays in the type (`Effect<string, Timeout>`).

**= Output:**

```
used default
{ _tag: 'Failure', cause: { _tag: 'Fail', error: Timeout {} } }
```

> This is _why_ tagged errors exist: `_tag` is how `catchTag` knows what to catch, and the compiler
> subtracts the handled error from `E`. (`catchTags({ NotFound: ..., Timeout: ... })` handles several.)

---

### `Effect.mapError` — transform the error (success untouched)

```ts
const program = Effect.fail("low-level db error").pipe(
  Effect.mapError((e) => new Error(`public: ${e}`)),
);
console.log(Effect.runSyncExit(program));
```

**▶ When it runs:** the effect fails → `mapError` rewrites the error value → it fails with the new one.
A success would pass straight through untouched.

**= Output:** a `Failure` carrying `public: low-level db error`

---

### `Effect.orElse` — on failure, try a completely different effect

```ts
const primary = Effect.fail("primary down");
const program = primary.pipe(
  Effect.orElse(() => Effect.succeed("from replica")),
);
console.log(Effect.runSync(program));
```

**▶ When it runs:** `primary` fails → `orElse` ignores the error and runs the fallback effect.

**= Output:** `from replica`

---

### `Effect.either` — turn failure into a value you can branch on

**What it does:** converts `Effect<A, E>` into `Effect<Either<E, A>>` — it **never fails** anymore.

```ts
import { Either } from "effect";
const program = Effect.fail("nope").pipe(Effect.either);
const result = Effect.runSync(program);
console.log(
  Either.isLeft(result) ? `failed: ${result.left}` : `ok: ${result.right}`,
);
```

**▶ When it runs:** the failure is caught and packaged as `Left("nope")`; a success would be
`Right(value)`. The error channel becomes `never`, so you must inspect the `Either` yourself.

**= Output:** `failed: nope`

---

### `Effect.option` / `Effect.ignore` — discard the error

```ts
const asOption = Effect.fail("x").pipe(Effect.option); // Effect<Option<A>>
console.log(Effect.runSync(asOption)); // Option.none()

const ignored = Effect.fail("x").pipe(Effect.ignore); // Effect<void>, can't fail
console.log(Effect.runSync(ignored)); // undefined
```

**▶ When it runs:** `option` maps success→`Some`, failure→`None`. `ignore` drops both value and error,
yielding `void`.

**= Output:**

```
{ _tag: 'None' }
undefined
```

---

### `Effect.retry` — re-run on failure with a policy

```ts
import { Ref, Schedule } from "effect";
const program = Effect.gen(function* () {
  const calls = yield* Ref.make(0);
  const flaky = Effect.gen(function* () {
    const n = yield* Ref.updateAndGet(calls, (x) => x + 1);
    if (n < 3) return yield* Effect.fail("transient");
    return n;
  });
  return yield* flaky.pipe(Effect.retry(Schedule.recurs(5)));
});
console.log(Effect.runSync(program));
```

**▶ When it runs:** fails on calls 1 and 2, the schedule says "retry," call 3 succeeds → returns `3`.
(See `06.5-schedules.md` for the full `Schedule` story.)

**= Output:** `3`

---

## 6 · Running — the edge (your `run`)

### `Effect.runSync` — run a synchronous effect, return the value

```ts
console.log(Effect.runSync(Effect.succeed(1))); // 1
// throws if the effect fails OR contains async work
```

### `Effect.runSyncExit` — run sync, get an `Exit` (success _or_ failure as a value)

```ts
console.log(Effect.runSyncExit(Effect.fail("x")));
// { _tag: 'Failure', cause: { _tag: 'Fail', error: 'x' } }
```

### `Effect.runPromise` — run an async-capable effect, get a `Promise`

```ts
Effect.runPromise(Effect.succeed("hi")).then(console.log); // hi
// rejects if the effect fails; use runPromiseExit to get the failure as a value
```

### `Effect.runFork` — start it as a background fiber

```ts
const fiber = Effect.runFork(
  Effect.repeat(Effect.log("tick"), Schedule.spaced("1 second")),
);
// later: Effect.runPromise(Fiber.interrupt(fiber))
```

**▶ When they run:** these are the **only** functions that actually execute a recipe. Everything above
just builds bigger recipes. Call them once, at your program's entry point — never inside business logic.

---

## The one-page cheat sheet

| You want to…              | Use                            | `f` returns      | Fails?                |
| ------------------------- | ------------------------------ | ---------------- | --------------------- |
| wrap a ready value        | `succeed`                      | —                | no                    |
| wrap sync side-effect     | `sync`                         | —                | no                    |
| wrap throwing sync code   | `try`                          | —                | yes (typed)           |
| wrap async work           | `promise` / `tryPromise`       | —                | no / yes              |
| transform the value       | `map`                          | **value**        | unchanged             |
| swap in a constant        | `as`                           | —                | unchanged             |
| run another effect next   | `flatMap`                      | **Effect**       | unchanged + new       |
| log/peek, keep value      | `tap`                          | Effect (ignored) | unchanged             |
| write it like async/await | `gen` + `yield*`               | —                | short-circuits        |
| run many, collect all     | `all` / `forEach`              | —                | any failure fails all |
| combine two               | `zip` / `zipLeft` / `zipRight` | —                | either fails          |
| handle every error        | `catchAll`                     | Effect           | → `never`             |
| handle one error          | `catchTag`                     | Effect           | removes that tag      |
| rewrite the error         | `mapError`                     | value (error)    | unchanged shape       |
| fall back                 | `orElse`                       | Effect           | → fallback's          |
| failure as a value        | `either` / `option`            | —                | → `never`             |
| retry on failure          | `retry`                        | —                | per policy            |
| **execute it**            | `runSync` / `runPromise`       | —                | —                     |

**The two ideas behind everything here:** an Effect is a lazy recipe that only runs at the edge, and
`map` vs `flatMap` is just _"does my function hand back a value or another recipe?"_
