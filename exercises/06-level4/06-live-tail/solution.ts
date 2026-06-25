import { Effect, Queue, Stream } from "effect";

export interface LogLine {
  readonly message: string;
  readonly terminal: boolean;
}

export interface LogHub {
  readonly queue: Queue.Queue<LogLine>;
}

export const makeLogHub: Effect.Effect<LogHub> = Effect.gen(function* () {
  const queue = yield* Queue.unbounded<LogLine>();
  return { queue };
});

export const publish = (hub: LogHub, line: LogLine): Effect.Effect<void> =>
  Queue.offer(hub.queue, line).pipe(Effect.asVoid);

export const tail = (hub: LogHub): Stream.Stream<LogLine> =>
  Stream.fromQueue(hub.queue).pipe(Stream.takeUntil((line) => line.terminal));
