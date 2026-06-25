# OLD.md — Step limit

Read this before `exercise.ts`. Agent loops need a hard step budget so a bad model cannot run forever.

## 1. The problem

`runAgent` takes one model decision. A model that never returns `final` would loop forever if uncapped.

## 2. Default TypeScript solution

```ts
async function runAgent(model: { decide: () => Promise<Decision> }): Promise<string> {
  const d = await model.decide();
  return d.type === "final" ? d.text : "not-limited";
}
```

## 3. What breaks

No step counter, no `StepLimitReached` in the error channel, no guarantee the loop terminates.

## 4. Thunk solution by hand

```ts
const runAgentOld = (decide: () => Decision, remaining: number): Result<string, StepLimitReached> => {
  if (remaining <= 0) return { _tag: "Err", error: { maxSteps: remaining } };
  const d = decide();
  if (d.type === "final") return { _tag: "Ok", value: d.text };
  return runAgentOld(decide, remaining - 1);
};
```

## 5. How this maps to Effect

| Hand-written thunk | Real Effect |
| --- | --- |
| decrement counter | recursive `loop(remaining - 1)` |
| exhausted budget | `Effect.fail(new StepLimitReached({ maxSteps }))` |
| count model decisions | budget applies to each `decide`, not only tool calls |

See [12 — Agent harness](../../../course/12-capstone-agent-harness.md) and [11 — Budgeted run](../../11-effect-ai-lalph/02-budgeted-run/OLD.md).

## 6. Trade-off

Infinite retry is fine for human-in-the-loop demos. Production harnesses need hard caps.

## 7. When plain TypeScript is enough

Single-turn completions need no step budget.

## 8. Course chapters

- [12 — Capstone agent harness](../../../course/12-capstone-agent-harness.md) — bounded agent loops.
- [11 — Effect × AI](../../../course/11-effect-ai-and-lalph.md) — combined step/token budgets.

## 9. Now do the exercise

Open `exercise.ts`. Recurse with `remaining - 1` on non-final decisions; fail with `StepLimitReached` when the budget hits zero.
