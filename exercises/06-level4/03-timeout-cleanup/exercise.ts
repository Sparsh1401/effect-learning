import { Data, Effect, Ref, Scope } from "effect";

export class BuildTimedOut extends Data.TaggedError("BuildTimedOut")<{}> {}
export type Log = Ref.Ref<ReadonlyArray<string>>;

export const trackedBuild = (
  _log: Log,
): Effect.Effect<never, never, Scope.Scope> =>
  // TODO: acquire a scoped resource, then run a build that never completes.
  Effect.never;

export const runWithTimeout = (log: Log): Effect.Effect<never, BuildTimedOut> =>
  Effect.scoped(trackedBuild(log)).pipe(
    Effect.timeoutFail({
      duration: "5 millis",
      onTimeout: () => new BuildTimedOut(),
    }),
  );
