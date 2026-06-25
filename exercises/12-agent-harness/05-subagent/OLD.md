# OLD.md — Subagent

Read this before `exercise.ts`. A parent agent delegates to a subagent with an independent step budget.

## 1. The problem

`delegateTool` runs the subagent with `parentRemainingSteps` instead of `subagentMaxSteps`. A parent with budget `1` cannot delegate a subagent that needs two steps.

## 2. Default TypeScript solution

```ts
function delegate(parentSteps: number, subMax: number, subagent: Model): string {
  if (parentSteps <= 0) throw new Error("parent exhausted");
  return runSubagent(subagent, parentSteps); // BUG: should use subMax
}
```

## 3. What breaks

Parent and subagent budgets are conflated. Delegation starves child work or over-consumes parent budget incorrectly.

## 4. Thunk solution by hand

```ts
const delegateOld = (
  parentRemaining: number,
  subagentMax: number,
  subagent: Model,
): Result<string, StepLimitReached> => {
  if (parentRemaining <= 0)
    return { _tag: "Err", error: { maxSteps: parentRemaining } };
  return runSubagentOld(subagent, subagentMax); // independent child budget
};
```

## 5. How this maps to Effect

| Hand-written thunk | Real Effect |
| --- | --- |
| parent gate | check `parentRemainingSteps <= 0` before delegating |
| child loop | `runSubagent(subagent, subagentMaxSteps)` |
| budget isolation | two counters, two roles |

See [12 — Agent harness](../../../course/12-capstone-agent-harness.md) — Subagents row: `Effect.fork` / bounded delegation.

## 6. Trade-off

Sharing one global step counter is simpler. Separate budgets prevent parent loops from starving specialists.

## 7. When plain TypeScript is enough

Flat agent with no delegation needs no subagent budget split.

## 8. Course chapters

- [12 — Capstone agent harness](../../../course/12-capstone-agent-harness.md) — subagent delegation.
- [11 — Effect × AI](../../../course/11-effect-ai-and-lalph.md) — orchestration patterns.

## 9. Now do the exercise

Open `exercise.ts`. Fix `delegateTool` to call `runSubagent(subagent, subagentMaxSteps)`, not `parentRemainingSteps`.
