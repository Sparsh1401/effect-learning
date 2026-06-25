# RPC·02 · Streaming RPC

🎯 Model a streaming RPC with `Stream` and `Queue`.

🛠️ **Do:** expose `TailLogs` as a stream that includes the terminal line, then completes.

💯 **Stretch:** fork the client stream before publishing lines.

## Hints

1. A streaming RPC is just a method returning a `Stream`.
2. `Queue.offer` publishes log lines.
3. `Stream.fromQueue` subscribes.
4. `Stream.takeUntil((line) => line.terminal)` completes correctly.

## 🏁 Gate

- [ ] Client receives all log lines in order and completes.
