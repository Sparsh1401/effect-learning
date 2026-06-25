# L4·06 · Live tail

🎯 Model live deployment logs as a stream that completes on a terminal line.

🛠️ **Do:** publish lines into a queue and expose a `Stream` that reads until `terminal` is true.

💯 **Stretch:** fork the subscriber first, publish multiple lines, and prove it receives all lines in order.

## Hints

1. `Queue.unbounded<LogLine>()` gives a simple in-process hub.
2. `Stream.fromQueue(queue)` turns queued messages into a stream.
3. `Stream.takeUntil((line) => line.terminal)` includes the terminal line, then completes.
4. `Stream.runCollect` gathers output in tests.

## 🏁 Gate

- [ ] Subscriber receives every published line up to and including terminal.
