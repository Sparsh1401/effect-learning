---
concept: requirements channel
problem: "getUser needs a database; you want to test it without a real DB"
defaultTsSolution: "import a singleton db or manually thread a db object through functions"
plainTsPitfall: "the db is a singleton import — invisible in the type, global, and untestable without monkey-patching the module"
effectWin: "the dependency lives in R (Effect<User, …, Database>); you cannot run without providing it, and tests just provide a different Layer — no mocking framework"
tradeoffs: "Context.Tag and Layer add new names and indirection; constructor injection may be enough for small modules"
whenNotToUseEffect: "use plain parameter passing when a small function has one obvious dependency and no larger composition problem"
visualize: lessons/hidden-dependencies
chapter: 02-services-and-layers.md
exercise: 02-services-and-layers/04-swap-test-layer
status: reviewed
---

# Contrast 03 — Hidden dependencies (the singleton you can't fake)

> The most expensive lie in a codebase isn't a wrong type — it's a **missing** one. A module
> that secretly reaches for a global `db` looks dependency-free in its signature and is a nightmare
> in its tests.

---

## 1 · REAL PROBLEM

You are building a `getUser` function. It needs a database to look up a user by id.

The requirement: you must be able to unit-test `getUser` without a real database — no Postgres,
no SQLite file, no network. The test should be fast, deterministic, and isolated from other tests.

## 2 · DEFAULT TYPESCRIPT SOLUTION — _import the singleton_

The classic "just import the db" service. Runnable — `npx tsx` it:

```ts
// problem.ts
const db = {
  query: async (sql: string): Promise<{ id: string; name: string }> => {
    // a REAL connection in prod — here, pretend it always finds "Ada"
    return { id: "u1", name: "Ada" };
  },
};

async function getUser(id: string): Promise<{ id: string; name: string }> {
  return db.query(`SELECT * FROM users WHERE id = '${id}'`);
}
//   signature says: (id: string) => Promise<User>
//   signature does NOT say: "…and I will hit the production database to do it"

async function main() {
  const user = await getUser("u1");
  console.log("prod result:", user);

  // To unit-test getUser without a database, you must monkey-patch the module:
  const originalQuery = db.query;
  db.query = async () => ({ id: "u1", name: "Mock" });
  console.log("test result:", await getUser("u1"));
  db.query = originalQuery; // restore — but what if another test forgot?
}
main();
```

## 3 · PREDICT BEFORE RUNNING

Before you look at the output, answer this:

> If two test files both patch `db.query`, can they run in parallel without interfering with each other?

If you think "the type system will warn me," this lesson is for you.

## 4 · RUN AND INSPECT OUTPUT

Output:

```
prod result: { id: 'u1', name: 'Ada' }
test result: { id: 'u1', name: 'Mock' }
```

Line by line:

- `getUser("u1")` calls `db.query` and returns `{ id: 'u1', name: 'Ada' }`.
- The test patches `db.query` globally on the shared `db` object.
- The second call returns the mock value — but only because we mutated global state.
- Nothing in the type signature warned us that `getUser` needs a database at all.

---

## 5 · WHAT BREAKS

- **What breaks:** the dependency is **invisible and global**. `getUser`'s type claims it needs
  nothing but an `id`; in reality it needs a live database. There is no *seam* to substitute a fake,
  so testing means **mutating the module** (`jest.mock`, monkey-patching, `proxyquire`).
- **When:** the first time you want to test business logic in isolation, or run two tests with
  different fake data, or swap SQLite for Postgres.
- **What it costs in prod & tests:** unit tests either hit the real DB (slow, flaky, stateful) or
  rely on global mocks that bleed across tests (test A's mock is still installed for test B). And
  because the need for a DB isn't in the type, you can `import` and call `getUser` from a context
  that has no business touching the database — and nothing warns you.

> The lie: a signature that omits its dependencies is **under-typed**. It compiles, runs, and quietly
> couples your logic to one concrete adapter forever.

---

## 6 · WHY EFFECT OVER THE DEFAULT TYPESCRIPT SOLUTION

Default TypeScript gives you two common choices:

- **Singleton import:** easy to write, but the dependency is invisible in the type and global.
- **Constructor / parameter injection:** explicit, but you must thread the dependency through every
  function manually, and the type still doesn't compose when you merge services or build layers.

Effect puts the dependency in the `R` (requirements) channel. The function signature becomes
`Effect<User, never, Database>` — the need for a `Database` is part of the type. You cannot run
the effect without providing it, and substituting a fake is just `Effect.provide(DatabaseTest)`.

## 7 · ONE SMALL EFFECT CONCEPT — the `R` channel

Read `Effect<A, E, R>` as:

> If you provide everything in `R` and run this program, it can succeed with `A` or fail with `E`.

For this lesson, ignore `E`. The key idea is `R`: **requirements are part of the type**, not hidden
imports. `Context.Tag` names a requirement; `Layer` is how you satisfy it.

```ts
const getUser = (id: string): Effect.Effect<User, never, Database> => …
//                                                          ^^^^^^^^
//                                              "I need a Database to run"
```

## 8 · SMALLEST EFFECT EXAMPLE

Put the dependency in the `R` channel. The type now *demands* a `Database`, and you supply it as a
`Layer` — a real one in prod, a fake one in tests. Runnable:

```ts
// fix.ts
import { Context, Effect, Layer } from "effect";

// 1. The contract (the port) — what a Database can do, not how:
class Database extends Context.Tag("app/Database")<
  Database,
  { readonly query: (sql: string) => Effect.Effect<{ id: string; name: string }> }
>() {}

// 2. Business logic depends on the CONTRACT. Look at the type:
const getUser = (id: string) =>
  Effect.gen(function* () {
    const db = yield* Database; // ← pull the dep from context
    return yield* db.query(`SELECT * FROM users WHERE id = '${id}'`);
  });
//   getUser: (id: string) => Effect<User, never, Database>
//                                              ^^^^^^^^ the need is IN THE TYPE

// 3a. The production implementation:
const DatabaseLive = Layer.succeed(Database, {
  query: () => Effect.succeed({ id: "u1", name: "Ada (from Postgres)" }),
});

// 3b. The test implementation — same contract, no IO, deterministic:
const DatabaseTest = Layer.succeed(Database, {
  query: () => Effect.succeed({ id: "u1", name: "Ada (fake)" }),
});

// Run the SAME logic against either Layer — no mocking framework, no monkey-patching:
Effect.runPromise(getUser("u1").pipe(Effect.provide(DatabaseTest))).then(console.log);
// → { id: 'u1', name: 'Ada (fake)' }
```

### What the `R` channel buys

- **Forgetting a dependency is a compile error.** `Effect.runPromise(getUser("u1"))` — with no
  `provide` — **won't compile**, because `R` is still `Database`, not `never`. The 3am null-pointer
  becomes a red squiggle at author time.
- **A "mock" is just another `Layer`.** `DatabaseTest` is type-checked against the *same contract*
  as `DatabaseLive`. Change the contract and your fake fails to compile — so your tests can never
  drift from reality.
- **No global state.** Each `provide` is local to one effect; two tests provide two layers with zero
  cross-talk.

**WHY BETTER (the guarantee):** dependencies live in the type, so forgetting one is a compile error,
and substituting a fake is just providing a different `Layer` — no mocking framework, no global
patching.

▶ **Watch it run:** `lessons/hidden-dependencies` _(Workstream B)_

## 9 · MODIFY IT

Change the test layer to return a different name:

```ts
const DatabaseTest = Layer.succeed(Database, {
  query: () => Effect.succeed({ id: "u1", name: "Grace (fake)" }),
});
```

Predict the output before running. You should get `{ id: 'u1', name: 'Grace (fake)' }` — same
`getUser` logic, different provided layer, zero code changes in the business function.

## 10 · COMMON MISTAKES

- Calling `Effect.runPromise(getUser("u1"))` without `provide`. The compiler should stop you; if
  you force it with a cast, you get a runtime "Service not found" error.
- Putting implementation details in the tag instead of the contract. The tag should describe *what*
  the service does, not *how* (Postgres vs SQLite).
- Creating a new `Layer` per test call instead of reusing a shared `DatabaseTest` layer.
- Using `Effect.provideService` inline everywhere instead of composing layers once at the edge.

## 11 · TRADE-OFFS

Effect adds `Context.Tag`, `Layer`, and the `R` channel — new names and indirection compared to
`import { db } from "./db"`.

We choose Effect here because the dependency is real, shared across many functions, and must be
swappable for tests. Constructor injection works for a small class with one dependency; Effect
scales when you compose many services into an application graph.

## 12 · WHEN NOT TO USE EFFECT HERE

Use plain parameter passing when a small function has one obvious dependency and no larger
composition problem:

```ts
function greet(user: { name: string }, clock: () => Date) {
  return `Hello ${user.name}, it is ${clock().toISOString()}`;
}
```

If the dependency is passed explicitly and the function never joins a larger service graph, Effect's
`R` channel is ceremony without payoff.

## 13 · TINY EXERCISE

Open [`02-services-and-layers/01-first-service`](../../exercises/02-services-and-layers/01-first-service)
and define your first `Context.Tag`. Then open
[`04-swap-test-layer`](../../exercises/02-services-and-layers/04-swap-test-layer) and run the same
business logic with a live layer and a test layer — confirm the type demands `R` until you `provide`.

---

## Connect it

- **Taught in:** [`02-services-and-layers.md`](../02-services-and-layers.md) §1–§5 and
  [`00-mental-model.md`](../00-mental-model.md) §4 (why `R` is DI that can't be faked badly).
- **Drilled in:** [`02-services-and-layers/01-first-service`](../../exercises/02-services-and-layers/01-first-service)
  → [`04-swap-test-layer`](../../exercises/02-services-and-layers/04-swap-test-layer).
