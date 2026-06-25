# Real-World Effect — patterns from the `opencode` codebase

You have a production Effect codebase locally at `~/grindOnly/opencode`. This file lifts a few
real patterns out of it and maps each to the course level where you'll use it. Reading code
that ships beats reading toy snippets — these are the shapes you should imitate.

> Source file referenced below:
> `~/grindOnly/opencode/packages/effect-drizzle-sqlite/examples/basic.ts`

---

## 1. `Context.Service` + a `static layer` (Level 3)

> **⚠️ Version note.** `Context.Service` is the **Effect v4-line** API that opencode targets — it
> does **not** exist in this course's pinned `effect@3.21` (verified: no `Service` export on
> `Context`; the v3 equivalent is `Effect.Service`, noted below). The snippet is quoted verbatim from
> opencode so you can read its real source; on v3.21 write `Effect.Service` instead.

opencode defines services as classes with a co-located `static layer`. This keeps the contract,
the implementation, and its wiring in one place:

```ts
class Database extends Context.Service<Database, DatabaseShape>()(
  "@opencode/example/Database",
) {
  static layer = Layer.effect(Database, makeDatabase).pipe(
    Layer.provide(sqliteLayer),
  );
}
```

Two takeaways:

- The service identity is a stable string (`"@opencode/example/Database"`), namespaced.
- `static layer = Layer.effect(Self, build).pipe(Layer.provide(deps))` is the idiom for "this
  service needs other services to be constructed." We use the same shape for our SQL repos in
  Level 3.

(Our course uses `Effect.Service` with `.Default` — the v3.21 API, same idea as opencode's
`Context.Service`, slightly different surface. On this course's pinned version, prefer
`Effect.Service`; reserve `Context.Service` for reading v4-line code like opencode.)

---

## 2. Serializable tagged errors with `Schema.TaggedErrorClass` (Levels 3–5)

```ts
class UserStoreError extends Schema.TaggedErrorClass<UserStoreError>()(
  "UserStoreError",
  {
    message: Schema.String,
    cause: Schema.optional(Schema.Defect),
  },
) {}
```

`Data.TaggedError` (what you used in `effectLearning.ts`) is perfect in-process. The moment an
error must cross a boundary — HTTP body, RPC reply, a queue payload — switch to a
`Schema`-based tagged error so it can be encoded/decoded. Note `Schema.Defect` for carrying an
arbitrary underlying cause safely.

---

## 3. Convert driver errors to tagged errors at the boundary (Level 2 onward)

```ts
const mapStoreError = (message: string) => (cause: unknown) =>
  new UserStoreError({ message, cause })

create: Effect.fn("UserStore.create")(function* (name: string) {
  yield* db.insert(users).values({ name })
    .pipe(Effect.asVoid, Effect.mapError(mapStoreError("Failed to create user")))
}),
```

The raw drizzle/SQL error never escapes the repository. It's mapped to a domain error with
`Effect.mapError` right where it happens. This is the same discipline as our `try`/`tryPromise`
`catch:` rule — the messy world stops at the adapter.

---

## 4. `Effect.fn("Name.method")` — named, traced service methods (Level 5)

Every method above is wrapped in `Effect.fn("UserStore.create")(function* () { ... })`. The
string isn't decoration: with the OpenTelemetry layer installed, that name becomes the **span
name**. So adopting `Effect.fn` from day one means Level 5 tracing is _almost free_ — your
traces are already labeled with `Repo.method`. We introduce `Effect.fn` in Level 3 precisely so
Level 5 lights up without a rewrite.

`Effect.fnUntraced` is the same ergonomics without the span (used for inner transaction bodies).

---

## 5. Transactions as a first-class Effect (Level 3)

```ts
yield *
  db.transaction(
    Effect.fnUntraced(function* (tx) {
      yield* tx.insert(users).values({ name: from });
      yield* tx.update(users).set({ name: to }).where(eq(users.name, from));
    }),
    { behavior: "immediate" },
  );
```

The transaction boundary is an Effect that takes an Effect. If the inner effect fails or is
interrupted, the transaction rolls back — resource safety (`Scope`) and error channel working
together. Our durable `DeploymentRepository.transition` in Level 3 uses this exact shape so a
state change + a log append commit atomically.

---

## 6. Compose the whole app from layers, run at the edge (every level)

```ts
const rows = await Effect.runPromise(
  program.pipe(Effect.provide(UserStore.layer)),
);
```

`UserStore.layer` already has `Database.layer` (and the sqlite client) provided into it, so the
program's `R` collapses to `never` and a single `runPromise` at the very edge runs it. This is
the rule we enforce from Level 1: **wire layers once, run once, at the boundary.**

opencode's larger packages (`packages/llm`, `packages/server`) scale this up: `Layer.mergeAll`
of many services, test layers swapped via `Layer.provide`, recorded HTTP cassettes for
deterministic tests — exactly the testability story of Level 2.
