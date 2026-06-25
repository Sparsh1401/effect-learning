import { Effect } from "effect"
import type { TerminalLesson } from "../types"

const sleep = (ms: number) => Effect.sleep(`${ms} millis`)

function eagerPromiseReadings() {
  return Effect.gen(function* () {
    yield* sleep(300)
    let worldReading = 0.3
    const fetchSensor = () => Promise.resolve({ mSv: worldReading })
    const sensorData = fetchSensor()
    const first = (yield* Effect.promise(() => sensorData)).mSv
    worldReading = 9.9
    const second = (yield* Effect.promise(() => sensorData)).mSv
    return { first, second }
  })
}

function lazyEffectReadings() {
  return Effect.gen(function* () {
    yield* sleep(300)
    let worldReading = 0.3
    const sensorData = Effect.promise(() => Promise.resolve({ mSv: worldReading }))
    const first = (yield* sensorData).mSv
    worldReading = 9.9
    const second = (yield* sensorData).mSv
    return { first, second }
  })
}

export const promiseEagernessLesson: TerminalLesson = {
  id: "effect-promise-eagerness",
  name: "Promise eagerness vs Effect laziness",
  description: "A Promise caches its result; an Effect recipe runs fresh each time",
  section: "constructors",
  prose: [
    "A Promise runs the instant it is created and caches one result.",
    "Re-awaiting the same Promise gives yesterday's reading - not a fresh fetch.",
    "An Effect is a lazy recipe: each run performs the work again.",
    "",
    "Press [p] play | [l] list | [q] quit.",
  ],
  code: `let worldReading = 0.3;
const sensorData = fetchSensor(); // Promise runs NOW

console.log(await sensorData); // { mSv: 0.3 }
worldReading = 9.9;
console.log(await sensorData); // { mSv: 0.3 }  STALE

const recipe = Effect.promise(fetchSensor);
yield* recipe; // fresh each time`,
  effects: [
    {
      id: "eager-promise",
      label: "eager-promise",
      highlight: "const sensorData = fetchSensor()",
      run: eagerPromiseReadings,
    },
    {
      id: "lazy-effect",
      label: "lazy-effect",
      highlight: "Effect.promise(fetchSensor)",
      run: lazyEffectReadings,
    },
  ],
}
