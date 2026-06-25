# OLD.md — The plain eval harness

Read this before `exercise.ts`. Before Effect, build the eval harness as plain functions — the thunk you will lift in later exercises.

## 1. The problem

You need to measure a non-deterministic agent: run it on a dataset, score each output, average the scores. `runEval` currently returns empty results and zero average.

## 2. Default TypeScript solution

```ts
type Case = { input: string; expected: string };
type Scorer = (output: string, expected: string) => number;
type Agent = (input: string) => string;

function runEval(dataset: Case[], agent: Agent, scorer: Scorer) {
  const results = dataset.map((c) => ({
    case: c,
    score: scorer(agent(c.input), c.expected),
  }));
  const avg = results.reduce((s, r) => s + r.score, 0) / results.length;
  return { results, avg };
}
```

## 3. What breaks

Once you add async agents, flaky LLMs, concurrency limits, and injectable scorers, plain functions hide typed errors, dependency injection, and bounded concurrency. This exercise stops before those gaps.

## 4. Thunk solution by hand

The plain harness is already the thunk — map cases to scores, fold to average. No `E`, no `R`.

## 5. How this maps to Effect

| Plain harness | Later Effect exercises |
| --- | --- |
| `scorer(...)` function | `Scorer` `Context.Tag` (E·02) |
| `dataset.map` sync | `Effect.forEach` with concurrency (E·03) |
| manual sum | `Ref` aggregation (E·04) |
| no retry | `Effect.retry` per case (E·05) |

See [12.5 — Evals](../../../course/12.5-evals.md) section 1.

## 6. Trade-off

Ten lines of plain TS is the right start. Lift to Effect when errors, deps, concurrency, and retry belong in the type.

## 7. When plain TypeScript is enough

Deterministic agents, sync scoring, small datasets.

## 8. Course chapters

- [12.5 — Evals](../../../course/12.5-evals.md) — from plain harness to typed pipeline.
- [12 — Agent harness](../../../course/12-capstone-agent-harness.md) — the agent you are measuring.

## 9. Now do the exercise

Open `exercise.ts`. Implement `runEval`: map each case through `agent` and `scorer`, return per-case scores and the correct average.
