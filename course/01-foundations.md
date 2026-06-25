# 01 · Foundations — The Effect Type in Anger

> **Prerequisite:** [`00-mental-model.md`](./00-mental-model.md).
> **Objective:** fluently construct, sequence, transform, and recover Effects; know when to
> use `gen` vs `pipe`; model expected failures as tagged errors; hold mutable state with `Ref`.
> **Estimated time:** 3–4 hours including drills.
> **Exercises:** `exercises/01-foundations/01..07`.

You will use _every_ idea here in Level 1. Don't skim.

> **▶ Read the contrasts first.** Each concept here is the fix for a plain-TS failure:
> constructors & laziness → [Contrast 01](./contrasts/01-promise-eagerness.md);
> the error channel → [Contrast 02](./contrasts/02-untyped-errors.md);
> `Effect.all` & concurrency → [Contrast 05](./contrasts/05-structured-concurrency.md).
> (See the [Triptych template](./_triptych-template.md) for the pattern.)

---

## 1. Constructors — getting _into_ Effect

> **The pain this answers:** [Contrast 01 — Promise eagerness](./contrasts/01-promise-eagerness.md).
> `Effect.promise` / `Effect.tryPromise` wrap a `Promise` *lazily* — you hold the recipe, not a
> result that already ran. That's why the constructors below take `() => Promise<A>`, not `Promise<A>`.

| You have                                   | Use                                 | Result                   |
| ------------------------------------------ | ----------------------------------- | ------------------------ |
| A plain value                              | `Effect.succeed(42)`                | `Effect<number>`         |
| A known failure                            | `Effect.fail(new MyError())`        | `Effect<never, MyError>` |
| A synchronous side effect that can't fail  | `Effect.sync(() => Date.now())`     | `Effect<number>`         |
| A sync thing that _might throw_            | `Effect.try({ try, catch })`        | `Effect<A, E>`           |
| A `Promise` that can't reject meaningfully | `Effect.promise(() => p)`           | `Effect<A>`              |
| A `Promise` that can reject                | `Effect.tryPromise({ try, catch })` | `Effect<A, E>`           |

The `catch` in `try`/`tryPromise` is where you **convert a thrown error into a typed `E`** —
this is the boundary between the messy outside world and your honest type signatures.

```ts
const readConfig = Effect.tryPromise({
  try: () => fs.promises.readFile("config.json", "utf8"),
  catch: (cause) => new ConfigUnreadable({ cause }), // <- typed E, not a raw throw
});
// Effect<string, ConfigUnreadable>
```

> **Rule:** every `try`/`tryPromise` must map to a _tagged_ error. A bare `new Error()` in
> `catch` is a code smell — you've smuggled an untyped failure back in.

---

## 2. `gen` vs `pipe` — two ways to sequence

**`Effect.gen`** reads like async/await. Best for multi-step logic with intermediate values:

```ts
const program = Effect.gen(function* () {
  const user = yield* findUser(id); // unwrap Effect<User, ...>
  const orders = yield* findOrders(user.id);
  return { user, orders };
});
```

**`pipe`** is point-free, best for a single value flowing through transforms:

```ts
const program = findUser(id).pipe(
  Effect.map((u) => u.email),
  Effect.flatMap(sendWelcome),
  Effect.tap((sent) => Effect.log(`sent: ${sent}`)),
);
```

Rules of thumb:

- Branching, multiple bindings, early returns -> **`gen`**.
- A clean pipeline of `map`/`flatMap`/`tap`/`catch` over one value -> **`pipe`**.
- They mix freely: `gen` bodies often `yield*` something built with `pipe`.

Key combinators (memorize):

- `Effect.map(f)` — transform the success value `A -> B`.
- `Effect.flatMap(f)` — sequence: `A -> Effect<B, ...>`. (In `gen`, this is just `yield*`.)
- `Effect.tap(f)` — run an effect for its side effect, keep the original value.
- `Effect.as(b)` — replace success value with a constant.
- `Effect.zip` / `Effect.all` — combine multiple effects.

> **The pain `Effect.all` answers:** [Contrast 05 — `Promise.all` has no safety](./contrasts/05-structured-concurrency.md).
> `Promise.all` rejects on first failure but leaves the siblings running unobserved; `Effect.all`
> interrupts them and bounds fan-out with `{ concurrency: n }`. Read it before reaching for parallelism.

---

## 3. The error channel — short-circuit by default

> **The pain this answers:** [Contrast 02 — Untyped errors](./contrasts/02-untyped-errors.md).
> A `Promise<A>` has one untyped failure slot; the `E` channel below names each failure so the
> compiler forces you to handle it and keeps bugs out of your retry logic.

If any step fails, the rest is skipped and the failure propagates — automatically, typed.

```ts
const createDeployment = Effect.gen(function* () {
  const project = yield* findProject(projectId); // may fail ProjectNotFound
  const quota = yield* checkQuota(project.orgId); // may fail QuotaExceeded
  return yield* insertDeployment(project, quota); // may fail DbError
});
// Effect<Deployment, ProjectNotFound | QuotaExceeded | DbError, ...>
//                    ^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^ UNION, inferred for you
```

The error type is the **union** of everything that can go wrong. This is the superpower:
your signature is a precise, machine-checked list of failure modes.

### Recovering

- `Effect.catchAll((e) => ...)` — handle _every_ error, returning a new Effect.
- `Effect.catchTag("ProjectNotFound", (e) => ...)` — handle exactly one tag; the rest stay in `E`.
- `Effect.catchTags({ TagA: ..., TagB: ... })` — handle several by tag.
- `Effect.orElse(() => fallback)` — try something else on any failure.
- `Effect.either` — turn `Effect<A, E>` into `Effect<Either<A, E>>` (move error into success).
- `Effect.option` — turn failure into `Option.none`.

`catchTag` is the workhorse. Because errors are tagged, the handler gets the **narrowed** type:

```ts
program.pipe(
  Effect.catchTag(
    "QuotaExceeded",
    (e) => Effect.succeed({ status: 429, retryAfter: e.resetSeconds }), // e is QuotaExceeded here
  ),
);
```

### Failure vs defect vs interruption (the three ways an Effect ends abnormally)

- **Failure** — an `E` you modeled. Recoverable with `catch*`.
- **Defect** — a bug (thrown error, broken invariant). Surfaced via `Effect.catchAllCause` /
  `Effect.sandbox` if you must, but normally you let it crash and fix the bug.
- **Interruption** — the fiber was cancelled (timeout, race lost, parent died). Handled by
  `Scope`/`ensuring`/`onInterrupt`, not by `catch`.

`Cause<E>` is the full tree describing _why_ an effect ended (fail, die, interrupt, or several
in parallel). You rarely build it, but knowing it exists explains why `catchAll` doesn't catch
defects.

---

## 4. Tagged errors — your error vocabulary

You used `Data.TaggedError`. Two idiomatic forms:

```ts
import { Data, Schema } from "effect";

// Form A: Data.TaggedError — quick, with typed fields
class DeploymentNotFound extends Data.TaggedError("DeploymentNotFound")<{
  readonly deploymentId: string;
}> {}

// Form B: Schema.TaggedError — same, but the error is also (de)serializable.
// Use this the moment the error must cross a wire (HTTP, RPC, queue). Levels 3+.
class QuotaExceeded extends Schema.TaggedError<QuotaExceeded>()(
  "QuotaExceeded",
  {
    orgId: Schema.String,
    resetSeconds: Schema.Number,
  },
) {}
```

Why tags matter: `_tag` is a literal discriminator, so `catchTag` can pick one error out of a
union and TypeScript narrows the type for you. This is exhaustive, refactor-safe error
handling — add a new error and unhandled branches become type errors.

> **Design rule:** one tagged error per _distinct recoverable situation_, named for the
> situation (`BuildTimedOut`), not the mechanism (`Error5`). Put the data a caller needs to
> react on the error (ids, retry-after, limits).

---

## 5. `Ref` — honest mutable state

You can't reassign across effects safely with a plain `let`. `Ref<A>` is a mutable cell whose
reads/writes are themselves effects (atomic, concurrency-safe):

```ts
const program = Effect.gen(function* () {
  const counter = yield* Ref.make(0);
  yield* Ref.update(counter, (n) => n + 1);
  const value = yield* Ref.get(counter); // 1
  return value;
});
```

`Ref.update` and `Ref.modify` are atomic — critical once we have concurrent fibers (Level 4).
In Level 1 we use `Ref<HashMap<Id, Deployment>>` as our in-memory database.

---

## 6. Running at the edge

```ts
Effect.runPromise(program); // -> Promise<A>, rejects on failure. Async entrypoints.
Effect.runSync(program); // -> A, throws on failure. Pure sync only (no async inside).
Effect.runFork(program); // -> Fiber. Long-running roots (servers, workers). Level 3+.
```

`runPromiseExit` / `runSyncExit` give you the full `Exit<A, E>` (success | failure-with-cause)
instead of throwing — useful at the very top when you want to format failures yourself.

---

## Exercises (do these in order)

| #   | Folder                  | Skill                                         | Type           |
| --- | ----------------------- | --------------------------------------------- | -------------- |
| 1   | `01-name-the-channels`  | Read & annotate `Effect<A,E,R>` types         | Concept check  |
| 2   | `02-pure-to-effect`     | Wrap throwing/Promise code into typed Effects | Refactor       |
| 3   | `03-tagged-errors`      | Design a tagged error union for a domain      | Implementation |
| 4   | `04-catch-and-recover`  | `catchTag`/`catchTags` with narrowing         | Implementation |
| 5   | `05-gen-vs-pipe`        | Express the same logic both ways              | Implementation |
| 6   | `06-ref-counter`        | Build a tiny in-memory store with `Ref`       | Implementation |
| 7   | `07-debug-broken-retry` | Find why a retry is unsafe                    | Debug          |

Each folder has `README.md` (prompt + staged hints), `exercise.ts` (your work), `solution.ts`
(reference), and `exercise.test.ts` (must pass). Run:

```bash
npx tsx exercises/01-foundations/01-name-the-channels/exercise.ts
npx vitest run exercises/01-foundations
```

## Completion criteria

- [ ] All 7 exercise tests green.
- [ ] You can choose `gen` vs `pipe` and justify it.
- [ ] You never write `catch: () => new Error(...)` — always a tagged error.
- [ ] You can state the difference between failure, defect, and interruption.

---

## Addendum · Failure depth (die vs fail, causes) + comparisons

> Distilled from: _When should you use `Effect.die` instead of `Effect.fail`_ (`GTOl1YiA0Z4`),
> _How to log Errors & Causes in Effect_ (`9JAzzGOOX_0`), _Neverthrow vs Effect.ts_
> (`2mf2a9wx8Mc`), _Cache | Effect in 5(ish)_ (`e0qYYn4deWs`).

### `Effect.fail` vs `Effect.die` — recoverable vs not

- `Effect.fail(new MyError())` puts an **expected** error in `E`. Callers can `catch*` it. Use for
  everything a caller might reasonably handle (`DeploymentNotFound`, `QuotaExceeded`).
- `Effect.die(defect)` raises a **defect** — an unrecoverable bug/broken-invariant. It is **not**
  in `E`; it crashes the fiber. Use when reaching a branch means _your code is wrong_ (e.g. an
  "impossible" state-machine edge). `Effect.orDie` converts a failure you've proven can't happen
  into a defect (we used it in Level 1's `transition(...).pipe(Effect.orDie)`).

Rule of thumb: **if a caller could sensibly recover, `fail`; if recovery makes no sense, `die`.**

### `Cause` — the full story of how an effect ended

`Cause<E>` is the tree behind a failure: `Fail` (your `E`), `Die` (a defect), `Interrupt`
(cancellation), and `Sequential`/`Parallel` combinations. Why it matters for ops:

- `Effect.catchAll` catches `Fail` only. To see _everything_ (including defects) use
  `Effect.catchAllCause` / `Effect.sandbox`.
- Log the **cause**, not just the message: `Effect.tapErrorCause((cause) => Effect.logError("build failed", cause))`
  preserves the defect/interrupt context and stack — essential at 3am. `Cause.pretty(cause)`
  renders it readably.

### Effect vs neverthrow (why the `R` channel matters)

`neverthrow` gives you a `Result<T, E>` — typed errors, like Effect's `E`. But that's _all_ it
gives. Effect adds:

- the **`R`** channel (dependency injection that can't be forgotten),
- **interruption / structured concurrency** (fibers, races, timeouts),
- **resource safety** (`Scope`), retries/schedules, streams, tracing.

`Result` makes errors honest; Effect makes errors, dependencies, concurrency, _and_ resources
honest. If all you need is typed errors in pure code, `Result` is lighter. The moment you have
IO, dependencies, or concurrency, that's the Effect sweet spot.

### Caching (a quick, high-value tool)

For expensive/repeated effects, `Effect.cached` memoizes a single effect's result; `Effect.cachedWithTTL`
expires it; `Cache.make({ capacity, timeToLive, lookup })` is a full keyed cache (lookup is an
effect, results memoized per key, with TTL + capacity). In Vlieger we cache org-quota lookups and
project metadata so the hot path doesn't hit the DB every request — and because the lookup is an
Effect, failures and concurrency are handled for you (no thundering herd on a cache miss).
