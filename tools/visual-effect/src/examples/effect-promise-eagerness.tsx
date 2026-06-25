"use client"

import { Effect } from "effect"
import { useMemo } from "react"
import { EffectExample } from "@/components/display"
import { useVisualEffect } from "@/hooks/useVisualEffects"
import type { ExampleComponentProps } from "@/lib/example-types"
import { getDelay } from "./helpers"

/** Eager Promise: create once, await twice — second read is stale. */
function eagerPromiseReadings(): Effect.Effect<{ first: number; second: number }, never, never> {
  return Effect.gen(function* () {
    yield* Effect.sleep(getDelay(400, 700))
    let worldReading = 0.3
    const fetchSensor = () => Promise.resolve({ mSv: worldReading })
    const sensorData = fetchSensor()
    const first = (yield* Effect.promise(() => sensorData)).mSv
    worldReading = 9.9
    const second = (yield* Effect.promise(() => sensorData)).mSv
    return { first, second }
  })
}

/** Lazy Effect: run the recipe twice — second read is fresh. */
function lazyEffectReadings(): Effect.Effect<{ first: number; second: number }, never, never> {
  return Effect.gen(function* () {
    yield* Effect.sleep(getDelay(400, 700))
    let worldReading = 0.3
    const sensorData = Effect.promise(() => Promise.resolve({ mSv: worldReading }))
    const first = (yield* sensorData).mSv
    worldReading = 9.9
    const second = (yield* sensorData).mSv
    return { first, second }
  })
}

export function EffectPromiseEagernessExample({ exampleId, index, metadata }: ExampleComponentProps) {
  const eagerTask = useVisualEffect("eager-promise", eagerPromiseReadings)
  const lazyTask = useVisualEffect("lazy-effect", lazyEffectReadings)

  const codeSnippet = `let worldReading = 0.3;
const sensorData = fetchSensor(); // Promise runs NOW

console.log(await sensorData); // { mSv: 0.3 }
worldReading = 9.9;
console.log(await sensorData); // { mSv: 0.3 }  STALE

// Effect version — recipe, not result:
const recipe = Effect.promise(fetchSensor);
yield* recipe; // fresh each time`

  const taskHighlightMap = useMemo(
    () => ({
      "eager-promise": { text: "const sensorData = fetchSensor()" },
      "lazy-effect": { text: "Effect.promise(fetchSensor)" },
    }),
    [],
  )

  return (
    <EffectExample
      name={metadata.name}
      description={
        <>
          <p>
            A <strong>Promise</strong> runs the instant it is created and caches one result. Re-awaiting
            gives yesterday&apos;s reading.
          </p>
          <p>
            An <strong>Effect</strong> is a lazy recipe — each run performs fresh work.
          </p>
        </>
      }
      code={codeSnippet}
      effects={useMemo(() => [eagerTask, lazyTask], [eagerTask, lazyTask])}
      effectHighlightMap={taskHighlightMap}
      {...(index !== undefined && { index })}
      exampleId={exampleId}
    />
  )
}

export default EffectPromiseEagernessExample
