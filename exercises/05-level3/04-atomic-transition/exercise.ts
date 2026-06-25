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

    // TODO: make this atomic. We mutate field-by-field and only THEN run the fallible
    // commit, so a failing commit leaves a half-built record. Build `next` purely, run
    // the commit first, then write once with Ref.set.
    const finishBuild = (
      logs: ReadonlyArray<string>,
      artifactPath: string,
      commit: Effect.Effect<void, CommitFailed>,
    ): Effect.Effect<void, CommitFailed> =>
      Effect.gen(function* () {
        yield* Ref.update(ref, (d) => ({ ...d, status: "BUILDING" as const }));
        yield* Ref.update(ref, (d) => ({ ...d, logs }));
        yield* commit;
        yield* Ref.update(ref, (d) => ({
          ...d,
          status: "READY" as const,
          artifactPath,
        }));
      });

    return { get: Ref.get(ref), finishBuild };
  });
