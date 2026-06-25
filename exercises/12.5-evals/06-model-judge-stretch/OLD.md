# OLD.md — Model-judge scorer (stretch)

Read this before `exercise.ts`. A scorer that calls an LLM judge via `Context.Tag`, testable with a fake layer.

## 1. The problem

`ModelJudgeScorer` ignores `LLMClient`. `FakeLLM` returns `{}` instead of judge JSON.

## 2. Default TypeScript solution

```ts
const raw = await fetch("https://api.openai.com/...");
const parsed = JSON.parse(await raw.text());
return { value: parsed.score / 10, reason: parsed.reason };
```

Network-bound, untestable, errors untyped.

## 3. What breaks

Hard-coded HTTP hides `LLMError`, `ScorerError`, and test doubles.

## 4. Thunk solution by hand

`(env: { llm: LLMClient }) => parseJudge(env.llm.complete(prompt))`.

## 5. How this maps to Effect

| Hand-written thunk | Real Effect |
| --- | --- |
| env.llm | `yield* LLMClient` |
| build scorer | `Layer.effect(Scorer, Effect.gen(...))` |
| fake in tests | `Layer.provide(FakeLLM)` |
| parse JSON | `Effect.try({ try: () => JSON.parse(raw), catch: ... })` |

See [12.5 — Evals](../../../course/12.5-evals.md).

## 6. Trade-off

Exact-match is free; model judges cost tokens but handle fuzzy correctness.

## 7. When plain TypeScript is enough

Exact string match or manual review.

## 8. Course chapters

- [12.5 — Evals](../../../course/12.5-evals.md) — model-judge stretch.
- [11 — Effect × AI](../../../course/11-effect-ai-and-lalph.md) — LLM as typed service.

## 9. Now do the exercise

Open `exercise.ts`. Implement `ModelJudgeScorer` with `LLMClient`, parse score/reason, set `value = score / 10`. Fix `FakeLLM` to return deterministic JSON.
