import { Effect, Ref, Scope } from "effect";

export type Log = Ref.Ref<ReadonlyArray<string>>;

export const tracked = (
  log: Log,
): Effect.Effect<"handle", never, Scope.Scope> =>
  Effect.acquireRelease(
    Ref.update(log, (a) => [...a, "open"]).pipe(Effect.as("handle" as const)),
    () => Ref.update(log, (a) => [...a, "close"]),
  );
