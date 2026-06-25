import { describe, expect, it } from "vitest";
import { Effect, Metric } from "effect";
import { buildDuration, buildsTotal, recordBuild } from "./exercise";

describe("L5.01 metrics-core", () => {
  it("records a build count and duration sample", async () => {
    const program = Effect.gen(function* () {
      const before = yield* Metric.value(buildsTotal);
      yield* recordBuild(250);
      const total = yield* Metric.value(buildsTotal);
      const duration = yield* Metric.value(buildDuration);
      return {
        totalDelta: total.count - before.count,
        durationCount: duration.count,
      };
    });

    expect(await Effect.runPromise(program)).toEqual({
      totalDelta: 1,
      durationCount: 1,
    });
  });
});
