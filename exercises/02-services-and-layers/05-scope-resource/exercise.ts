import { Effect, Ref, Scope } from "effect";

export type Log = Ref.Ref<ReadonlyArray<string>>;

// TODO: acquireRelease logging "open" on acquire and "close" on release.
export const tracked = (
  log: Log,
): Effect.Effect<"handle", never, Scope.Scope> => Effect.succeed("handle"); // <- fix me (this never registers a finalizer)
