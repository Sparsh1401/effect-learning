# E·06 · Model-judge scorer 💯 (stretch)

**Type:** implementation · **Time:** 30 min

A scorer that calls an LLM judge. The LLM is a `Context.Tag`, so the whole thing is testable with a
fake layer — no network.

- `LLMClient` tag: `{ complete(prompt): Effect<string, LLMError> }`.
- `ModelJudgeScorer`: builds on `LLMClient`; parses the judge's JSON `{score, reason}`; returns
  `value = score / 10`.
- `FakeLLM`: a deterministic layer returning a fixed JSON, used in the test.

## Hints

1. `Layer.effect(Scorer, Effect.gen(function*(){ const llm = yield* LLMClient; return { score: ... } }))`.
2. Parse with `Effect.try({ try: () => JSON.parse(raw), catch: ... })`.
3. `ModelJudgeScorer.pipe(Layer.provide(FakeLLM))` makes a runnable, dependency-free layer.

## Completion criteria

- [ ] With `FakeLLM`, the judge returns the parsed, normalized score. Tests green.
