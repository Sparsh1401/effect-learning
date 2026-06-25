import { Effect, Ref, Scope } from "effect";

export type Log = Ref.Ref<ReadonlyArray<string>>;

export const withSandbox = <A, E, R>(
  _log: Log,
  work: Effect.Effect<A, E, R>,
): Effect.Effect<A, E, R | Scope.Scope> =>
  // TODO: acquire/release the sandbox around work.
  work;
