# OLD.md — Scorer as a service

Read this before `exercise.ts`. A scorer is a dependency — define it as a `Context.Tag` and provide an `ExactMatchScorer` layer.

## 1. The problem

`ExactMatchScorer` always returns `0`, and `scoreOne` ignores the tag.

## 2. Default TypeScript solution

```ts
const exactMatch = (output: string, expected: string) =>
  output.trim() === expected.trim() ? 1.0 : 0.0;
```

Works until you need a model-judge scorer or typed `ScorerError`.

## 3. What breaks

Functions hide swap points for tests and the error channel.

## 4. Thunk solution by hand

Make scoring an environment requirement: `(env: ScorerEnv) => Result<Score, ScorerError>`.

## 5. How this maps to Effect

| Hand-written thunk | Real Effect |
| --- | --- |
| `ScorerEnv` | `Scorer` `Context.Tag` |
| inject in main | `Layer.succeed(Scorer, ...)` |
| `scoreOne` | `yield* Scorer` then `yield* s.score(...)` |

See [12.5 — Evals](../../../course/12.5-evals.md).

## 6. Trade-off

Function parameter for one scorer; tags when scorers vary.

## 7. When plain TypeScript is enough

Single deterministic scorer passed everywhere.

## 8. Course chapters

- [12.5 — Evals](../../../course/12.5-evals.md) — scorer services.
- [02 — Services and layers](../../../course/02-services-and-layers.md) — `Context.Tag`.

## 9. Now do the exercise

Open `exercise.ts`. Implement `ExactMatchScorer` (1.0 on trimmed-equal, else 0.0) and `scoreOne` by reading the `Scorer` tag.
