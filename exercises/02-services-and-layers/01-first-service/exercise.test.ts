import { describe, expect, it } from "vitest";
import { Effect, Ref } from "effect";
import { IdGen, newDeploymentId } from "./exercise";

describe("01 first-service", () => {
  it("uses the provided IdGen", async () => {
    const program = Effect.gen(function* () {
      const counter = yield* Ref.make(0);
      const deterministic = IdGen.of({
        next: Ref.updateAndGet(counter, (n) => n + 1).pipe(
          Effect.map((n) => String(n)),
        ),
      });
      const a = yield* newDeploymentId.pipe(
        Effect.provideService(IdGen, deterministic),
      );
      const b = yield* newDeploymentId.pipe(
        Effect.provideService(IdGen, deterministic),
      );
      return [a, b];
    });
    expect(await Effect.runPromise(program)).toEqual(["dep_1", "dep_2"]);
  });
});
