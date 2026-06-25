# Contrasts — the "default TypeScript vs Effect" example bank

> The heart of the course. Each file here is **one [interactive lesson](../_triptych-template.md)**:
> a real problem, the normal TypeScript solution, a prediction prompt, runnable output, a detailed
> diagnosis of the exact failure, and the Effect version that makes the same task honest.
>
> Chapters and exercises **link into** these files instead of re-explaining the contrast. One
> diagnosis, one "why Effect over default TypeScript," referenced everywhere.

## Why a machine-readable index (the effect-solutions idea)

Each contrast carries YAML front-matter (see [`_triptych-template.md`](../_triptych-template.md)).
That makes the bank **queryable** — by a learner, by an authoring agent, and by the lesson-player
(Workstream B), which reads `visualize:` to turn a contrast into an animated two-pane slide. The
prose is for humans; the front-matter is the contract. The convention:

```yaml
concept: # the ONE Effect idea (laziness, typed-errors, R-channel, Scope, structured-concurrency)
problem: # the real-world situation in plain words
defaultTsSolution: # the normal async/await / Promise / try-catch / manual-DI baseline
plainTsPitfall: # the exact bug/leak/lie in the naive version
effectWin: # the one specific guarantee Effect buys
tradeoffs: # what Effect costs here
whenNotToUseEffect: # where default TypeScript is enough
visualize: # lessons/<slug> — the lesson-player slide id (unique)
chapter: # the chapter that teaches this concept
exercise: # the exercise that drills it (optional)
status: # draft | reviewed | published
```

## The index

| #   | File                                                       | Concept                  | Default TS baseline                    | Why choose Effect here                                      | Chapter                            |
| --- | ---------------------------------------------------------- | ------------------------ | -------------------------------------- | ----------------------------------------------------------- | ---------------------------------- |
| 01  | [Promise eagerness](./01-promise-eagerness.md)             | laziness                 | hold and re-await a `Promise`          | a lazy recipe re-runs fresh; `retry`/`timeout`/`race` work   | [00](../00-mental-model.md)        |
| 02  | [Untyped errors](./02-untyped-errors.md)                   | typed error channel `E`  | `async`/`await` with broad `try/catch` | expected failures are typed; defects are not swallowed       | [01](../01-foundations.md)         |
| 03  | [Hidden dependencies](./03-hidden-dependencies.md)         | requirements channel `R` | singleton import / manual DI           | dependencies live in the type; missing provider fails early  | [02](../02-services-and-layers.md) |
| 04  | [No resource cleanup](./04-resource-cleanup.md)            | `Scope` / acquireRelease | `try/finally` around resources         | finalizers run on success, failure, and interruption         | [02](../02-services-and-layers.md) |
| 05  | [`Promise.all` has no safety](./05-structured-concurrency.md) | structured concurrency   | `Promise.all`                          | failure interrupts siblings; bounded fan-out, no leaks       | [01](../01-foundations.md)         |

> Starter set is five. **Grow it** — when a chapter introduces a concept that has a sharp plain-TS
> failure (schedules/retry, streaming back-pressure, fibers), add a numbered file here and a row above.

## How to run a contrast

Every contrast's code blocks are complete and runnable. The default TypeScript block shows the
bug; the Effect block shows the fix. To watch the bug with your own eyes:

```bash
# paste the PROBLEM block into /tmp/problem.ts, then:
npx tsx /tmp/problem.ts
# paste the EFFECT FIX block into /tmp/fix.ts, then:
npx tsx /tmp/fix.ts
```

(Workstream B will make this a click instead of a copy-paste.)
