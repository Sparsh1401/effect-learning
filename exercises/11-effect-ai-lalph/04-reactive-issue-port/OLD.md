# OLD.md — Reactive issue port

Read this before `exercise.ts`. Wrap an issue-source adapter as a reactive port whose subscriber survives transient fetch failures.

## 1. The problem

`makeIssuePort` publishes adapter results to a queue-backed stream. When `adapter.issues` fails, `refresh` fails too — killing the feed instead of skipping the bad fetch.

The questions a subscriber must know:

- Will a failed refresh stop future updates?
- Where do successful snapshots appear?
- Is the adapter failure typed?

## 2. Default TypeScript solution

```ts
type Issue = { id: string; title: string };

async function refresh(fetchIssues: () => Promise<Issue[]>, subscribers: Array<(issues: Issue[]) => void>) {
  const issues = await fetchIssues(); // throws on failure — feed dies
  subscribers.forEach((s) => s(issues));
}
```

## 3. What breaks

No separation between "fetch failed" (transient) and "port dead" (permanent). One flaky network call removes the subscriber's ability to receive the next good snapshot.

## 4. Thunk solution by hand

```ts
const refreshOld = async (
  fetchIssues: () => Result<Issue[], "fetch">,
  publish: (issues: Issue[]) => void,
): Promise<void> => {
  const result = fetchIssues();
  if (result._tag === "Ok") publish(result.value);
  // Err: swallow — feed stays alive
};
```

## 5. How this maps to Effect

| Hand-written thunk | Real Effect |
| --- | --- |
| `publish` callback | `Queue.offer(queue, issues)` |
| ignore transient Err | `Effect.catchAll(() => Effect.void)` on refresh |
| change feed | `Stream.fromQueue(queue)` |

See [11 — Effect × AI and Lalph](../../../course/11-effect-ai-and-lalph.md) for reactive ports around AI data sources.

## 6. Trade-off

Failing fast on fetch errors is simpler when the UI should show an error state. Swallow and continue when the feed must outlive flaky upstreams.

## 7. When plain TypeScript is enough

A one-shot `fetch` in a React `useEffect` with local error state does not need a persistent port.

## 8. Course chapters

- [11 — Effect × AI and Lalph](../../../course/11-effect-ai-and-lalph.md) — reactive adapters and ports.
- [06 — Level 4 scalable](../../../course/06-level4-scalable.md) — `Stream` and `Queue` patterns.

## 9. Now do the exercise

Open `exercise.ts`. On `refresh`, catch fetch failures with `Effect.catchAll(() => Effect.void)` so later successful refreshes still publish to the stream.
