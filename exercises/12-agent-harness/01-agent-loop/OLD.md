# OLD.md — Agent loop

Read this before `exercise.ts`. Run a tiny agent loop: model chooses a tool, tool returns an observation, model finalizes.

## 1. The problem

`runAgent` maps the first model decision directly to output. When the model asks for a tool, the handler never runs — you get `"tool-not-run"` instead of a completed conversation.

The questions a harness must answer:

- Does the loop continue until a `final` decision?
- Are tool observations appended to message history?
- Which tools exist in the registry?

## 2. Default TypeScript solution

```ts
type Decision =
  | { type: "tool"; name: string; input: string }
  | { type: "final"; text: string };

async function runAgent(
  decide: (messages: Message[]) => Promise<Decision>,
  tools: Record<string, (input: string) => Promise<string>>,
  messages: Message[],
): Promise<string> {
  const d = await decide(messages);
  return d.type === "final" ? d.text : "tool-not-run";
}
```

## 3. What breaks

One-shot execution hides the multi-turn contract. Tool calls are ignored; the model never sees observations; the loop never runs.

## 4. Thunk solution by hand

```ts
const runAgentOld = async (
  decide: (msgs: Message[]) => Decision,
  tools: Record<string, (input: string) => string>,
  messages: Message[],
): Promise<string> => {
  const d = decide(messages);
  if (d.type === "final") return d.text;
  const output = tools[d.name](d.input);
  return runAgentOld(decide, tools, [
    ...messages,
    { role: "tool", content: output },
  ]);
};
```

## 5. How this maps to Effect

| Hand-written thunk | Real Effect |
| --- | --- |
| recursive loop | `Effect.gen` helper calling itself via `flatMap` |
| tool side effect | `yield* tools[name].run(input)` |
| message history | accumulate `messages` array in each iteration |

See [12 — Agent harness](../../../course/12-capstone-agent-harness.md) for the full Flue-style mapping table.

## 6. Trade-off

Hard-coding two turns works for a demo. A recursive loop scales when tool count and turns vary.

## 7. When plain TypeScript is enough

A fixed pipeline (always one tool, always one final) can be written as straight-line code.

## 8. Course chapters

- [12 — Capstone agent harness](../../../course/12-capstone-agent-harness.md) — agent loop design.
- [11 — Effect × AI](../../../course/11-effect-ai-and-lalph.md) — tool calling and model ports.

## 9. Now do the exercise

Open `exercise.ts`. Loop until the model returns `final`: on `tool`, run the handler, append an observation message, and call the model again.
