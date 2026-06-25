# OLD.md — Durable session stretch

Read this before `exercise.ts`. Resuming an agent should not repeat tool calls already persisted in the session log.

## 1. The problem

`resumeAgent` calls `model.decide([])` with empty history. Persisted tool results are ignored, so the model may re-request tools that already ran.

## 2. Default TypeScript solution

```ts
async function resumeAgent(sessionId: string, store: SessionStore, model: Model, tools: Tools) {
  const decision = await model.decide([]); // ignores stored events
  if (decision.type === "final") return decision.text;
  return tools[decision.name](decision.input);
}
```

## 3. What breaks

No event sourcing: crash recovery repeats side effects. Tool call count rises on resume; idempotency is lost.

## 4. Thunk solution by hand

```ts
const resumeOld = async (store: SessionStore, model: Model, tools: Tools, sessionId: string) => {
  const history = await store.load(sessionId);
  const decision = model.decide(history);
  if (decision.type === "final") return decision.text;
  // only run tools for NEW decisions not already in history
  const output = tools[decision.name](decision.input);
  await store.save(sessionId, [
    ...history,
    { type: "toolCall", ...decision },
    { type: "toolResult", output },
  ]);
  return output;
};
```

## 5. How this maps to Effect

| Hand-written thunk | Real Effect |
| --- | --- |
| `store.load` | `yield* store.load(sessionId)` |
| pass history to model | `yield* model.decide(events)` |
| append events | `yield* store.save(sessionId, [...])` |

See [12 — Agent harness](../../../course/12-capstone-agent-harness.md) — Durable Execution row.

## 6. Trade-off

Ephemeral agents need no session store. Event-sourced resume matters when tool calls are expensive or non-idempotent.

## 7. When plain TypeScript is enough

Stateless one-shot agents with no persistence requirement.

## 8. Course chapters

- [12 — Capstone agent harness](../../../course/12-capstone-agent-harness.md) — durable execution and session logs.
- [05 — Level 3 durable](../../../course/05-level3-durable.md) — durability patterns from earlier levels.

## 9. Now do the exercise

Open `exercise.ts`. Load stored events first, pass them to `model.decide`, and only execute tools for new tool decisions not already in the log.
