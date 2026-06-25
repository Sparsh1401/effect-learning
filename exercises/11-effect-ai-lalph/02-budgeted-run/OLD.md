# OLD.md — Budgeted run

Read this before `exercise.ts`. Agent loops need token and step budgets, not only a happy-path final answer.

## 1. The problem

`runBudgeted` calls the model once and returns `"not-budgeted"` for non-final decisions. A runaway model can loop forever and spend unbounded tokens.

The questions a caller must know:

- What are the remaining step and token budgets?
- When does the run fail with `BudgetExceeded`?
- Are both `continue` and `final` decisions charged?

## 2. Default TypeScript solution

```ts
type Decision =
  | { type: "continue"; tokenCost: number }
  | { type: "final"; text: string; tokenCost: number };

async function runBudgeted(model: { decide: () => Promise<Decision> }, maxSteps: number, maxTokens: number): Promise<string> {
  const d = await model.decide();
  return d.type === "final" ? d.text : "not-budgeted";
}
```

One decision, no budget enforcement.

## 3. What breaks

`Promise<string>` hides that the model may never finalize, token spend is unbounded, and exhaustion should be typed `BudgetExceeded` — not an infinite loop or silent `"not-budgeted"`.

## 4. Thunk solution by hand

```ts
const runBudgetedOld = (
  decide: () => Decision,
  steps: number,
  tokens: number,
): Result<string, { reason: "steps" | "tokens" }> => {
  if (steps <= 0) return { _tag: "Err", error: { reason: "steps" } };
  if (tokens <= 0) return { _tag: "Err", error: { reason: "tokens" } };
  const d = decide();
  const nextTokens = tokens - d.tokenCost;
  if (d.type === "final") return { _tag: "Ok", value: d.text };
  return runBudgetedOld(decide, steps - 1, nextTokens);
};
```

## 5. How this maps to Effect

| Hand-written thunk | Real Effect |
| --- | --- |
| recursive budget check | `Effect.gen` loop or recursive helper |
| `BudgetExceeded` | `Effect.fail(new BudgetExceeded(...))` |
| charge each decision | subtract `tokenCost` before next `decide` |

See [11 — Effect × AI](../../../course/11-effect-ai-and-lalph.md) for budgeted autonomous workflows.

## 6. Trade-off

A hard `for` loop with a counter is fine for demos. Typed budgets matter when failures must be handled as data in orchestration pipelines.

## 7. When plain TypeScript is enough

A single-turn chat with one model call needs no step budget.

## 8. Course chapters

- [11 — Effect × AI and Lalph](../../../course/11-effect-ai-and-lalph.md) — token/step limits in agent runs.
- [12 — Agent harness](../../../course/12-capstone-agent-harness.md) — step-limit loop reused in harness exercises.

## 9. Now do the exercise

Open `exercise.ts`. Loop while both budgets are positive, charge `tokenCost` each decision, and fail with `BudgetExceeded` when either budget is exhausted.
