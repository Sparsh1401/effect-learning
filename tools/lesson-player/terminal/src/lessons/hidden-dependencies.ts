import { Context, Effect, Layer } from "effect"
import type { TerminalLesson } from "../types.ts"

class Database extends Context.Tag("app/Database")<
  Database,
  { readonly query: (sql: string) => Effect.Effect<{ id: string; name: string }> }
>() {}

const getUser = (id: string) =>
  Effect.gen(function* () {
    const db = yield* Database
    return yield* db.query(`SELECT * FROM users WHERE id = '${id}'`)
  })

const DatabaseTest = Layer.succeed(Database, {
  query: () => Effect.succeed({ id: "u1", name: "Ada (fake layer)" }),
})

type User = { id: string; name: string }

/** Demo boundary: run getUser without provide so learners see real missing-R failure. */
const missingR = getUser("u1") as Effect.Effect<User, never, never>
const providedR = getUser("u1").pipe(Effect.provide(DatabaseTest))

export const hiddenDependenciesLesson: TerminalLesson = {
  id: "effect-hidden-dependencies",
  name: "Context.Tag + Layer",
  description: "Dependencies live in R; provide a Layer or fail",
  section: "constructors",
  prose: [
    "getUser needs a Database - but the dependency must be visible in the type.",
    "Without a Layer, the effect cannot run (missing R channel).",
    "With DatabaseTest provided, the same logic succeeds with a fake DB.",
    "",
    "Press [p] play | [l] list | [q] quit.",
  ],
  code: `const getUser = (id) =>
  Effect.gen(function* () {
    const db = yield* Database;
    return yield* db.query(...);
  });

Effect.runPromise(getUser("u1")); // missing Layer

getUser("u1").pipe(Effect.provide(DatabaseTest));`,
  effects: [
    {
      id: "missing-r",
      label: "missing-r",
      highlight: "yield* Database",
      run: () => missingR,
    },
    {
      id: "provided-r",
      label: "provided-r",
      highlight: "Effect.provide(DatabaseTest)",
      run: () => providedR,
    },
  ],
}
