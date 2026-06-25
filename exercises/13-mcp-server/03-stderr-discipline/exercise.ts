import { Effect, Ref } from "effect";

export interface StdioSinks {
  readonly stdout: Ref.Ref<ReadonlyArray<string>>;
  readonly stderr: Ref.Ref<ReadonlyArray<string>>;
}

export const makeSinks: Effect.Effect<StdioSinks> = Effect.gen(function* () {
  const stdout = yield* Ref.make<ReadonlyArray<string>>([]);
  const stderr = yield* Ref.make<ReadonlyArray<string>>([]);
  return { stdout, stderr };
});

export const writeLog = (
  sinks: StdioSinks,
  message: string,
): Effect.Effect<void> =>
  // BUG: stdout is the protocol channel; logs belong on stderr.
  Ref.update(sinks.stdout, (lines) => [...lines, message]);
