import { Data, Effect, Ref, Scope } from "effect";

export class BuildTimedOut extends Data.TaggedError("BuildTimedOut")<{}> {}
export type Log = Ref.Ref<ReadonlyArray<string>>;

export const trackedBuild = (
  log: Log,
): Effect.Effect<never, never, Scope.Scope> =>
  Effect.acquireRelease(
    Ref.update(log, (lines) => [...lines, "open"]),
    () => Ref.update(log, (lines) => [...lines, "close"]),
  ).pipe(Effect.zipRight(Effect.never));

export const runWithTimeout = (log: Log): Effect.Effect<never, BuildTimedOut> =>
  Effect.scoped(trackedBuild(log)).pipe(
    Effect.timeoutFail({
      duration: "5 millis",
      onTimeout: () => new BuildTimedOut(),
    }),
  );
