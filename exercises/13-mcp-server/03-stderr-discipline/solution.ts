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
  Ref.update(sinks.stderr, (lines) => [...lines, message]);
