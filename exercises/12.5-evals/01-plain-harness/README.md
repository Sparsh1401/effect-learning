# E·01 · The plain eval harness

**Type:** implementation (pure TS) · **Time:** 20 min

Before Effect, build the harness as plain functions. Run an agent over a dataset, score each case,
average the scores.

- `runEval(dataset, agent, scorer)` -> `{ results: {case, score}[]; avg: number }`.
- `scorer(output, expected)` returns 0..1.

## Hints

1. `dataset.map` to produce `{ case, score }`.
2. `avg` = sum of scores / length.
3. No Effect here — this is the thunk you'll lift next.

## Completion criteria

- [ ] `runEval` returns per-case scores and the correct average. Tests green.
