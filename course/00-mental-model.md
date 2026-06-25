# 00 · The Mental Model — From Your Thunk to `Effect<A, E, R>`

> **Prerequisite:** you've written `type Effect<A> = () => A` (you did, in `src/index.ts`).
> **Objective:** understand _exactly_ what the three type parameters mean and why a lazy
> description with a typed error channel and a typed requirements channel changes how you
> design systems.
> **Estimated time:** 45–60 min.

> **▶ Read the contrast first.** Every concept below opens as the answer to a concrete
> plain-TypeScript pain. Before the API, watch the pain:
> [Contrast 01 — Promise eagerness](./contrasts/01-promise-eagerness.md) (for §1 laziness),
> [Contrast 02 — Untyped errors](./contrasts/02-untyped-errors.md) (for §3 the `E` channel),
> [Contrast 03 — Hidden dependencies](./contrasts/03-hidden-dependencies.md) (for §4 the `R` channel).
> See the [Triptych template](./_triptych-template.md) for why the course is built this way.

---

## 1. You already invented Effect

> **The pain this answers:** [Contrast 01 — Promise eagerness](./contrasts/01-promise-eagerness.md).
> A `Promise` runs the instant it's born and caches one stale result; your `() => A` thunk doesn't.
> That single difference is the seed of everything below — read it, then come back.

Here is your code, trimmed:

```ts
type Effect<A> = () => A;

const randomNumberEffect: Effect<number> = () => Math.random();
const run = <A>(effect: Effect<A>) => console.log(effect());
```

Three ideas are hiding in there, and they are _the whole point of Effect_:

1. **Laziness / referential transparency.** `randomNumberEffect` is a _value_. Nothing
   happens until `run` calls the thunk. You can pass it around, store it, repeat it
   (`repeat`), wrap it (`retryEffect`) — all without executing it. A `Promise`, by contrast,
   is **already running** the moment you create it. That single difference is why Effect can
   retry, time out, interrupt, and race things that Promises fundamentally cannot.

2. **Effects compose into bigger effects.** Your `andThen`, `repeat`, `retryEffect` take
   effects and return new effects. You never "ran and got a value then decided what to do" —
   you _described_ a bigger program. Effect is this taken to its limit: `Effect.flatMap`,
   `Effect.retry`, `Effect.timeout`, `Effect.race` are your combinators, industrial-strength.

3. **The edge is the only place you run.** You called `run(...)` once, at the bottom. In real
   Effect that's `Effect.runPromise(program)` in `main.ts`. Everything above it is description.

What your thunk model is _missing_ is the two things production code is actually about:
**what can go wrong**, and **what this code needs to exist.** That's `E` and `R`.

---

## 2. The real type: `Effect<A, E, R>`

```ts
import { Effect } from "effect";

// "A program that, when run, either succeeds with A or fails with E,
//  and requires R to be provided before it can run."
type Program = Effect.Effect<A, E, R>;
```

| Param | Name                   | Your thunk had it?    | Means                                                  |
| ----- | ---------------------- | --------------------- | ------------------------------------------------------ |
| `A`   | Success / value        | yes (the return type) | What you get on success.                               |
| `E`   | Error                  | no (you used `throw`) | The set of **expected** failures, tracked in the type. |
| `R`   | Requirements / context | no                    | The services this effect needs in order to run.        |

Read it as one English sentence: **"give me an `R`, run me, and I'll hand you back either an
`A` or an `E`."**

```ts
Effect.Effect<number, never, never>; // can't fail, needs nothing (like randomNumberEffect)
Effect.Effect<User, UserNotFound, Database>; // gives a User, may fail UserNotFound, needs a Database
Effect.Effect<void, never, Logger>; // side-effect, can't fail, needs a Logger
```

`never` is the "nothing here" marker:

- `E = never` -> **provably cannot fail** (the compiler knows you handled everything).
- `R = never` -> **fully self-contained**, ready to run.

A runnable program is `Effect<A, never, never>`. Getting `E` and `R` to `never` is literally
the job: handle every error, provide every dependency. The compiler won't let you
`runPromise` something that still needs an `R`.

---

## 3. Why the error channel beats `throw`

> **The pain this answers:** [Contrast 02 — Untyped errors](./contrasts/02-untyped-errors.md).
> Watch a `catch (e: any)` retry a real bug because it couldn't tell a `CardDeclined` from a
> `TypeError`. Then read why `E` fixes exactly that.

In your `failingEffect` you did `throw new Error("KABOOM")`. Problems:

- The signature `() => number` **lies**. Nothing tells the caller it can blow up.
- `retryEffect` retries **every** throw — including a `TypeError` from a real bug. You can't
  tell "expected failure" (network blip) from "my code is broken" (defect).

Effect splits failures into two universes:

- **Failures (`E`)** — expected, modeled, recoverable. `DeploymentNotFound`, `QuotaExceeded`,
  `BuildTimeout`. These live in the type. You handle them with `catchTag`, `catchAll`, etc.
- **Defects** — bugs, broken invariants, the unexpected. A thrown `Error`, an `undefined.foo`.
  These are _not_ in `E`; they blow up the fiber and should page someone.

This is the single most important production idea in the course:

> **Make every failure you expect a value in `E`. Let everything else be a defect.**
> Then "what can this code do to me?" is answered by reading the type, not the source.

You already started: `class SumVeryBig extends Data.TaggedError("SumVeryBig") {}`. That's an
expected failure with a discriminating `_tag`. We lean on that tag _hard_ — it's how
`Effect.catchTag("SumVeryBig", ...)` knows what it's catching, with full type narrowing.

---

## 4. Why the requirements channel (`R`) is DI that can't be faked badly

> **The pain this answers:** [Contrast 03 — Hidden dependencies](./contrasts/03-hidden-dependencies.md).
> Watch a singleton `import { db }` make a function untestable without monkey-patching the module.
> Then read why putting the dependency in `R` turns "forgot a dependency" into a compile error.

Normal TS DI: pass objects around, import a singleton, or reach for a framework. Effect's `R`
channel makes dependencies **part of the type**. If your effect needs a `Database`, the type
says `Effect<..., ..., Database>`, and you **cannot run it** until a `Database` is provided.
Forgetting a dependency is a _compile error_, not a null-pointer at 3am.

```ts
const getUser = (id: string): Effect.Effect<User, UserNotFound, Database> => ...
//                                                              ^^^^^^^^ needs a Database

// Won't compile — R is not `never` yet:
// Effect.runPromise(getUser("u1"))

// Provide it, R collapses to never, now it runs:
Effect.runPromise(getUser("u1").pipe(Effect.provide(DatabaseLive)));
```

In tests you provide `DatabaseTest` instead. Same code, different `Layer`. No mocking
framework, no monkey-patching — just give a different `R`. This is why Effect code is so
testable, and it is the backbone of every level from 2 onward.

---

## 5. The shape of a real Effect program

```ts
import { Effect } from "effect";

const program = Effect.gen(function* () {
  //  describe
  const a = yield* stepOne; //  yield* unwraps Effect<X, E, R> to X
  const b = yield* stepTwo(a); //  errors short-circuit automatically
  return a + b;
}); //  ^ program is still just a value

Effect.runPromise(program); //  run — only here, at the edge
```

`yield*` is your thunk's `andThen` with superpowers: it sequences, and if any step fails with
an `E`, the rest is skipped and that `E` becomes the program's failure — _with the error type
accumulated into the signature automatically._ You never write try/catch to get this.

---

## Concept checks (answer before moving on)

1. In `Effect<string, NetworkError, HttpClient>`, what does each param mean, one phrase each?

- Effect<A, E, R> A = Answer, E = Error , R = Required
- string(A) , NetworkError(E), HttpClient(R)

2. Your `failingEffect` threw an `Error`. If the failure is _expected_ (the number is just too
   big sometimes), should it be in `E` or be a defect? Why?
   It should be a error because eventually it is something anticipated right which is valid return type, Defect is one thing that throws and stop code execution and can't be prepared for
3. Why can you `retry` an Effect but not meaningfully "retry" a `Promise` handed to you?
   (When does each start running?)
4. What does `E = never` guarantee a caller? What does `R = never` guarantee a runtime?
5. Given `Effect<User, DbError, Database>`, after you `Effect.provide` a `Database`, what is
   the new type?

When you can answer all five crisply, do `exercises/01-foundations/01-name-the-channels`.

> **How to check yourself.** Answer out loud or in writing _first_, then expand the key below.
> If your wording differs but the idea matches, you're fine — these are understanding checks,
> not fill-in-the-blank. (The hands-on exercises self-check differently: see "Self-checking" below.)

<details>
<summary>📝 Answer key — Concept checks</summary>

1. **`Effect<string, NetworkError, HttpClient>`** — `A = string`: the value you get on success.
   `E = NetworkError`: the one expected, modeled failure, tracked in the type. `R = HttpClient`:
   the service that must be provided before this effect can run.
2. **In `E`.** "Sometimes the number is too big" is an _anticipated, recoverable_ outcome of normal
   operation, so it belongs in the typed error channel as a tagged error (`SumVeryBig`). A defect is
   for bugs and broken invariants (a `TypeError`, an impossible state) — things you don't model and
   that should page someone. The test: _did I expect this could happen?_ → failure. _Is this my code
   being wrong?_ → defect.
3. **Timing of execution.** An Effect is a lazy _description_ — nothing has run yet — so `retry`
   re-executes that description from scratch as many times as you like. A `Promise` is **already
   running** the instant it's created; by the time it's handed to you it's either pending or settled.
   "Retrying" it can only re-read the same single result — you can't re-invoke the work, because you
   never had the recipe, only the in-flight outcome.
4. **`E = never`** guarantees the caller there are _no expected failures left to handle_ — every error
   has been caught/mapped, so it provably cannot fail. **`R = never`** guarantees the runtime the effect
   is _fully self-contained_ — every dependency is provided — so it's safe to `runPromise`.
5. **`Effect<User, DbError, never>`.** Providing a `Database` discharges that requirement, collapsing
   `R` toward `never`. `A` and `E` are untouched — you've satisfied a dependency, not handled an error.

</details>

---

## Common mistakes this module prevents

- Treating an Effect like a Promise ("it's already running"). It is **not** — it's a recipe.
- Putting bugs in `E` (modeling `TypeError` as a failure). That's a defect; leave it out.
- Calling `Effect.runPromise` deep inside business logic to "get the value out." That throws
  away laziness, error tracking, and DI at once. Run **only at the edge.**

## Completion criteria

- [ ] You can explain `A`, `E`, `R` without notes.
- [ ] You can give one failure and one defect example from a deployment system.
- [ ] You understand that providing a `Layer` collapses `R` toward `never`.
