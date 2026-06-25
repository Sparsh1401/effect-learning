# OLD.md — Sandbox finalizer

Read this before `exercise.ts`. Tool sandboxes must close on success, failure, and interruption.

## 1. The problem

`withSandbox` currently returns `work` unchanged — no acquire/release around tool execution. An interrupted sandbox never logs `"close"`.

## 2. Default TypeScript solution

```ts
async function withSandbox(log: string[], work: () => Promise<string>): Promise<string> {
  return work(); // no open/close
}
```

## 3. What breaks

Resources leak on failure and interruption. No pairing of `"open"` with `"close"` in the log.

## 4. Thunk solution by hand

```ts
const withSandboxOld = async (
  log: string[],
  work: () => Promise<string>,
): Promise<string> => {
  log.push("open");
  try {
    return await work();
  } finally {
    log.push("close");
  }
};
```

`finally` runs on success, failure, and (in async) most cancellation paths — but Effect's `acquireRelease` integrates with fiber interruption explicitly.

## 5. How this maps to Effect

| Hand-written thunk | Real Effect |
| --- | --- |
| `try/finally` | `Effect.acquireRelease(acquire, release)` |
| run work between | `acquire.pipe(Effect.zipRight(work))` |
| scope at call site | `Effect.scoped` |

See [12 — Agent harness](../../../course/12-capstone-agent-harness.md) — Sandboxes row: `Scope` + `acquireRelease`.

## 6. Trade-off

`try/finally` in one async function is enough for simple scripts. `acquireRelease` composes with Effect interruption and nested scopes.

## 7. When plain TypeScript is enough

Stateless tool handlers with no OS resources to release need no sandbox wrapper.

## 8. Course chapters

- [12 — Capstone agent harness](../../../course/12-capstone-agent-harness.md) — sandbox lifecycle.
- [02 — Services and layers](../../../course/02-services-and-layers.md) — `Scope` and resource safety.

## 9. Now do the exercise

Open `exercise.ts`. Wrap `work` in `Effect.acquireRelease` that logs `"open"` on acquire and `"close"` on release.
