# OLD.md — Streaming RPC before using Effect

Read this before `exercise.ts`. This exercise is about a streaming RPC method: `TailLogs` returns a
`Stream` that emits every line **including the terminal one**, then completes.

## 1. The problem

Build logs arrive over time. Clients tail them until a line marked `terminal: true` arrives, then
the stream should finish — not hang forever.

The questions a maintainer must answer are:

- How do publishers and subscribers connect?
- Does the stream complete after the terminal line?
- Are lines delivered in order?

Default TypeScript often uses callbacks or polling with no explicit completion.

## 2. Default TypeScript solution

This is the normal version most teams write first:

```ts
type LogLine = { readonly text: string; readonly terminal: boolean };

const listeners: Array<(line: LogLine) => void> = [];

function publish(line: LogLine): void {
  listeners.forEach((fn) => fn(line));
}

function tailLogs(onLine: (line: LogLine) => void): void {
  listeners.push(onLine);
  // BUG: never signals completion on terminal line.
}

publish({ text: "done", terminal: true });
// subscriber keeps waiting forever
```

Without a completion signal, clients never know tailing finished.

## 3. What breaks

The starter exposes:

```ts
TailLogs: () => Stream.fromQueue(queue), // TODO: complete on the terminal line.
```

`Stream.fromQueue` alone runs until the queue is done — it does not stop on `terminal: true`.

- **Hung clients:** integration tests and UIs wait indefinitely after the last line.
- **Missing stream semantics:** streaming RPC is "method returns `Stream`," not an infinite firehose.

## 4. Thunk solution by hand

Before Effect, model a subscriber that stops on terminal:

```ts
type LogLine = { readonly text: string; readonly terminal: boolean };

function tailLogsOld(lines: LogLine[]): LogLine[] {
  const out: LogLine[] = [];
  for (const line of lines) {
    out.push(line);
    if (line.terminal) break;
  }
  return out;
}

const lines = [
  { text: "step 1", terminal: false },
  { text: "done", terminal: true },
  { text: "after", terminal: false },
];
console.log(tailLogsOld(lines));
```

Expected output:

```text
[
  { text: 'step 1', terminal: false },
  { text: 'done', terminal: true }
]
```

Completion is part of the contract — included terminal line, then stop.

## 5. How this maps to Effect

Effect connects pub/sub with `Queue` and expresses termination on the `Stream`:

| Hand-written tail | Real Effect |
| --- | --- |
| push to subscribers | `Queue.offer(queue, line)` |
| subscribe | `Stream.fromQueue(queue)` |
| stop on terminal | `Stream.takeUntil((line) => line.terminal)` |
| factory in `Effect` | `makeLogRpcs` builds queue + handlers |

Your exercise:

```ts
export const makeLogRpcs: Effect.Effect<LogRpcs> = Effect.gen(function* () {
  const queue = yield* Queue.unbounded<LogLine>();
  return {
    TailLogs: () => Stream.fromQueue(queue), // TODO: complete on the terminal line.
    publish: (line) => Queue.offer(queue, line).pipe(Effect.asVoid),
  };
});
```

Pipe `Stream.fromQueue(queue)` through `Stream.takeUntil((line) => line.terminal)` so the terminal
line is emitted and the stream ends.

## 6. Trade-off

WebSockets with manual `close()` work for one client. Effect `Stream` + `Queue` unify in-process
and RPC streaming with the same back-pressure and completion operators.

## 7. When plain TypeScript is enough

A CLI that `fs.readFileSync` on a finished log file does not need a live stream. One-shot reads
are enough when latency and partial delivery do not matter.

## 8. Nearest contrast

Resource lifecycle and completion — [04-resource-cleanup](../../../course/contrasts/04-resource-cleanup.md)
(streams should end). Chapter:
[08 · Bonus — Effect RPC + ManagedRuntime](../../../course/08-bonus-rpc-managed-runtime.md)
(streaming RPC in the contract).

## 9. Now do the exercise

Open `exercise.ts`. Make `TailLogs` return a stream that includes the terminal log line, then
completes. Use `Stream.takeUntil((line) => line.terminal)` (or equivalent). Publish order should
match receive order.
