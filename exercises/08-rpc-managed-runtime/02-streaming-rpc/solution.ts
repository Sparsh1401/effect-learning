import { Effect, Queue, Stream } from "effect";

export interface LogLine {
  readonly text: string;
  readonly terminal: boolean;
}

export interface LogRpcs {
  readonly TailLogs: () => Stream.Stream<LogLine>;
  readonly publish: (line: LogLine) => Effect.Effect<void>;
}

export const makeLogRpcs: Effect.Effect<LogRpcs> = Effect.gen(function* () {
  const queue = yield* Queue.unbounded<LogLine>();
  return {
    TailLogs: () =>
      Stream.fromQueue(queue).pipe(Stream.takeUntil((line) => line.terminal)),
    publish: (line) => Queue.offer(queue, line).pipe(Effect.asVoid),
  };
});
