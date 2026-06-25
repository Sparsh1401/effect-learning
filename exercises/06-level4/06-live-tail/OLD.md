# OLD.md — Live logs as an interruptible Stream

Read this before `exercise.ts`. Deployment logs are not one big string — they arrive over time until
a terminal line marks completion.

See [06 · Level 4 — Scalable Production Architecture](../../../course/06-level4-scalable.md) §6.

## 1. The problem

Builds publish log lines as they run. Clients "tail" logs live until a line with `terminal: true`
arrives (success or failure marker).

You need:

- A hub where the build publishes lines.
- A `Stream` subscribers read from, ending after the terminal line (inclusive).

The starter returns `Stream.empty` — subscribers see nothing.

The questions a maintainer must answer are:

- How do publisher and subscriber connect without polling?
- When does the stream complete?

Default TypeScript often uses event emitters with manual listener cleanup.

## 2. Default TypeScript solution

```ts
interface LogLine {
  message: string;
  terminal: boolean;
}

type Listener = (line: LogLine) => void;

class LogHub {
  private listeners: Listener[] = [];

  publish(line: LogLine): void {
    for (const l of this.listeners) l(line);
  }

  subscribe(onLine: Listener): () => void {
    this.listeners.push(onLine);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== onLine);
    };
  }
}

const hub = new LogHub();
const lines: LogLine[] = [];
const unsub = hub.subscribe((l) => lines.push(l));

hub.publish({ message: "building", terminal: false });
hub.publish({ message: "done", terminal: true });
unsub();

console.log(lines);
```

Output:

```text
[ { message: 'building', terminal: false }, { message: 'done', terminal: true } ]
```

## 3. What breaks

This works for a demo, but production tailing exposes gaps:

- **No backpressure:** a fast publisher can overwhelm slow clients (unbounded listener callbacks).
- **Manual unsubscribe:** disconnecting a websocket must call `unsub()` or listeners leak.
- **No stream algebra:** filtering "until terminal" is ad hoc boolean logic in the callback.

There is no typed "stream until condition" composable.

## 4. Thunk solution by hand

Bridge queue + pull iterator:

```ts
class OldQueue<A> {
  private buffer: A[] = [];
  private waiters: Array<(a: A) => void> = [];

  offer(a: A): void {
    const w = this.waiters.shift();
    if (w) w(a);
    else this.buffer.push(a);
  }

  take(): Promise<A> {
    const next = this.buffer.shift();
    if (next !== undefined) return Promise.resolve(next);
    return new Promise((resolve) => this.waiters.push(resolve));
  }
}

async function* tailUntilTerminal(q: OldQueue<LogLine>) {
  while (true) {
    const line = await q.take();
    yield line;
    if (line.terminal) return;
  }
}
```

Read it as:

> Queue decouples producer and consumer; async generator expresses "read until terminal."

## 5. How this maps to Effect

| Hand-written tail | Real Effect |
| --- | --- |
| `OldQueue` | `Queue.unbounded<LogLine>()` |
| `queue.offer` | `Queue.offer` / your `publish` |
| async generator loop | `Stream.fromQueue(queue).pipe(Stream.takeUntil(...))` |
| manual unsubscribe | Stream scope ends when consumer stops |

Your exercise:

```ts
export const tail = (hub: LogHub): Stream.Stream<LogLine> =>
  Stream.fromQueue(hub.queue).pipe(Stream.takeUntil((line) => line.terminal));
```

`takeUntil` includes the terminal line, then completes. Streams are interruptible — disconnecting
the client tears down the subscription via `Scope`.

## 6. Trade-off

For returning one JSON blob after a build finishes, collect logs in an array.

Use `Queue` + `Stream` when:

- Multiple subscribers tail the same build.
- Lines arrive over time (SSE, websockets).
- You need backpressure and clean teardown on client disconnect.

## 7. When plain TypeScript is enough

A test that waits for one `fetch` response body. Live deployment logs need streaming.

## 8. Nearest contrast

[05 · `Promise.all` has no safety](../../../course/contrasts/05-structured-concurrency.md) — related
theme of lifecycle safety; streaming adds **backpressure** and interruptible consumption (listed as a
future contrast in [`course/contrasts/README.md`](../../../course/contrasts/README.md)).

## 9. Now do the exercise

Open `exercise.ts`. Implement `tail` with `Stream.fromQueue` and `Stream.takeUntil` on
`line.terminal`. Prove subscribers receive every published line through and including the terminal
line.
