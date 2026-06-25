"use client"

import { Context, Effect, Layer } from "effect"
import { useMemo } from "react"
import { EffectExample } from "@/components/display"
import { useVisualEffect } from "@/hooks/useVisualEffects"
import type { ExampleComponentProps } from "@/lib/example-types"
import { getDelay } from "./helpers"

class Database extends Context.Tag("app/Database")<
  Database,
  {
    readonly query: (sql: string) => Effect.Effect<{ id: string; name: string }>
  }
>() {}

const getUser = (id: string) =>
  Effect.gen(function* () {
    const db = yield* Database
    return yield* db.query(`SELECT * FROM users WHERE id = '${id}'`)
  })

const DatabaseTest = Layer.succeed(Database, {
  query: () =>
    Effect.gen(function* () {
      yield* Effect.sleep(getDelay(400, 700))
      return { id: "u1", name: "Ada (fake layer)" }
    }),
})

type User = { id: string; name: string }

/** Cast lets the demo runner execute an effect the type system normally rejects (unsatisfied R). */
const missingR = getUser("u1") as Effect.Effect<User, never, never>
const providedR = getUser("u1").pipe(Effect.provide(DatabaseTest))

export function EffectHiddenDependenciesExample({ exampleId, index, metadata }: ExampleComponentProps) {
  const missingTask = useVisualEffect("missing-r", () => missingR)
  const providedTask = useVisualEffect("provided-r", () => providedR)

  const codeSnippet = `const getUser = (id) =>
  Effect.gen(function* () {
    const db = yield* Database; // needs R channel
    return yield* db.query(...);
  });

// missing Layer → fails at runtime
Effect.runPromise(getUser("u1"));

// test Layer → succeeds
getUser("u1").pipe(Effect.provide(DatabaseTest));`

  const taskHighlightMap = useMemo(
    () => ({
      "missing-r": { text: "yield* Database" },
      "provided-r": { text: "Effect.provide(DatabaseTest)" },
    }),
    [],
  )

  return (
    <EffectExample
      name={metadata.name}
      description={
        <>
          <p>
            Same <code>getUser</code> logic — without a <code>Layer</code> the dependency is missing; with
            <code> DatabaseTest</code> the fake DB is provided. No monkey-patching.
          </p>
        </>
      }
      code={codeSnippet}
      effects={useMemo(() => [missingTask, providedTask], [missingTask, providedTask])}
      effectHighlightMap={taskHighlightMap}
      {...(index !== undefined && { index })}
      exampleId={exampleId}
    />
  )
}

export default EffectHiddenDependenciesExample
