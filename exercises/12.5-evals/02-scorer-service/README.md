# E·02 · Scorer as a service

**Type:** implementation · **Time:** 25 min

A scorer is a dependency. Define it as a `Context.Tag` and provide an `ExactMatchScorer` layer.

- `Scorer` tag: `{ score(output, expected): Effect<Score, ScorerError> }`.
- `ExactMatchScorer`: 1.0 on trimmed-equal, else 0.0.
- `scoreOne(output, expected)`: reads the `Scorer` and scores (R = Scorer).

## Hints

1. `class Scorer extends Context.Tag("eval/Scorer")<Scorer, ScorerService>() {}`.
2. `Layer.succeed(Scorer, { score: (o, e) => Effect.succeed({ value: ..., reason: ... }) })`.
3. `scoreOne` does `const s = yield* Scorer; return yield* s.score(...)`.

## Completion criteria

- [ ] Providing `ExactMatchScorer`, equal inputs score 1.0, unequal 0.0. Tests green.
