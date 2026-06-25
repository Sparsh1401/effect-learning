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
  _dlq: DeadLetterQueue,
): Effect.Effect<void, JobError> =>
  // TODO: on retry exhaustion, record the final failure in the DLQ.
  Effect.retry(work, { times: 2, while: (e) => e._tag === "Transient" });
