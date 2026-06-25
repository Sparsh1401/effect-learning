import { describe, expect, it } from "vitest";
import { Effect, Ref } from "effect";
import { processJob, Transient, type DeadLetterEntry } from "./exercise";

describe("L4.05 dead-letter-queue", () => {
  it("records a job after retry exhaustion", async () => {
    const program = Effect.gen(function* () {
      const dlq = yield* Ref.make<ReadonlyArray<DeadLetterEntry>>([]);
      yield* processJob("job_1", Effect.fail(new Transient()), dlq).pipe(
        Effect.ignore,
      );
      return yield* Ref.get(dlq);
    });

    expect(await Effect.runPromise(program)).toEqual([
      { jobId: "job_1", finalTag: "Transient" },
    ]);
  });
});
