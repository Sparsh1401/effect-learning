import { Effect, Ref, Scope } from "effect";

export type Log = Ref.Ref<ReadonlyArray<string>>;

export const withSandbox = <A, E, R>(
  log: Log,
  work: Effect.Effect<A, E, R>,
): Effect.Effect<A, E, R | Scope.Scope> =>
  Effect.acquireRelease(
    Ref.update(log, (lines) => [...lines, "open"]),
    () => Ref.update(log, (lines) => [...lines, "close"]),
  ).pipe(Effect.zipRight(work));
