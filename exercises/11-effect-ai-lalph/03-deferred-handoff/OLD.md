# OLD.md — Deferred handoff

Read this before `exercise.ts`. Reproduce Lalph's `chooseTask`: a tool completes a `Deferred`, and the orchestrator awaits it without polling.

## 1. The problem

An agent runs in a fiber and calls `chooseTask(taskId)` when ready. The orchestrator must return that task id — but `orchestrate` currently returns `"none"` without forking the agent or awaiting the handoff.

The questions a caller must know:

- How does the agent signal completion?
- Does the orchestrator block until the tool runs?
- Is shared mutable state avoided?

## 2. Default TypeScript solution

```ts
let chosen: string | null = null;

async function orchestrate(agent: (tool: { chooseTask: (id: string) => void }) => Promise<void>): Promise<string> {
  void agent({
    chooseTask: (id) => { chosen = id; },
  });
  // race: may return before agent runs
  return chosen ?? "none";
}
```

## 3. What breaks

`Promise<string>` hides a race: the orchestrator may read `chosen` before the agent sets it. Polling or sleep hacks replace a proper async handoff.

## 4. Thunk solution by hand

```ts
type Handoff<T> = { complete: (value: T) => void; wait: () => Promise<T> };

function makeHandoff<T>(): Handoff<T> {
  let resolve!: (v: T) => void;
  const wait = new Promise<T>((r) => { resolve = r; });
  return { complete: resolve, wait: () => wait };
}

async function orchestrateOld(agent: (h: Handoff<string>) => Promise<void>): Promise<string> {
  const handoff = makeHandoff<string>();
  void agent(handoff);
  return handoff.wait();
}
```

## 5. How this maps to Effect

| Hand-written thunk | Real Effect |
| --- | --- |
| `Handoff` promise pair | `Deferred.make<string>()` |
| `complete(value)` | `Deferred.succeed(deferred, taskId)` |
| fork agent + await | `Effect.fork` + `Deferred.await(deferred)` |

See [11 — Effect × AI and Lalph](../../../course/11-effect-ai-and-lalph.md) for Lalph orchestration patterns.

## 6. Trade-off

A shared `Ref` flag works for tests. `Deferred` gives typed, fiber-safe handoff without polling.

## 7. When plain TypeScript is enough

Sequential code where the agent runs to completion before the orchestrator reads the result needs no `Deferred`.

## 8. Course chapters

- [11 — Effect × AI and Lalph](../../../course/11-effect-ai-and-lalph.md) — `chooseTask` and cross-fiber communication.
- [06 — Level 4 scalable](../../../course/06-level4-scalable.md) — fibers and concurrency primitives.

## 9. Now do the exercise

Open `exercise.ts`. Fork the agent with the `ChooseTaskTool`, then `Deferred.await` the chosen task id.
