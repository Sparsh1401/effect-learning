import { Data, Effect, Ref } from "effect";

export type Status = "QUEUED" | "BUILDING" | "READY" | "FAILED";

export interface Deployment {
  readonly status: Status;
  readonly logs: ReadonlyArray<string>;
  readonly artifactPath: string | null;
}

export class CommitFailed extends Data.TaggedError("CommitFailed")<{}> {}

export interface Store {
  readonly get: Effect.Effect<Deployment>;
  readonly finishBuild: (
    logs: ReadonlyArray<string>,
    artifactPath: string,
    commit: Effect.Effect<void, CommitFailed>,
  ) => Effect.Effect<void, CommitFailed>;
}

export const makeStore = (initial: Deployment): Effect.Effect<Store> =>
  Effect.gen(function* () {
    const ref = yield* Ref.make(initial);

    const finishBuild = (
      logs: ReadonlyArray<string>,
      artifactPath: string,
      commit: Effect.Effect<void, CommitFailed>,
    ): Effect.Effect<void, CommitFailed> =>
      Effect.gen(function* () {
        const current = yield* Ref.get(ref);
        const next: Deployment = {
          ...current,
          status: "READY",
          logs,
          artifactPath,
        };
        yield* commit; // fallible work first — if it fails we never mutate
        yield* Ref.set(ref, next); // single atomic commit of all fields together
      });

    return { get: Ref.get(ref), finishBuild };
  });
