import { Data, Effect, Ref } from "effect";

export class Transient extends Data.TaggedError("Transient")<{}> {}
export class Fatal extends Data.TaggedError("Fatal")<{}> {}
export type JobError = Transient | Fatal;

export interface DeadLetterEntry {
  readonly jobId: string;
  readonly finalTag: JobError["_tag"];
}

export type DeadLetterQueue = Ref.Ref<ReadonlyArray<DeadLetterEntry>>;

export const processJob = (
  jobId: string,
  work: Effect.Effect<void, JobError>,
  dlq: DeadLetterQueue,
): Effect.Effect<void, JobError> =>
  Effect.retry(work, { times: 2, while: (e) => e._tag === "Transient" }).pipe(
    Effect.catchAll((error) =>
      Ref.update(dlq, (entries) => [
        ...entries,
        { jobId, finalTag: error._tag },
      ]).pipe(Effect.zipRight(Effect.fail(error))),
    ),
  );
