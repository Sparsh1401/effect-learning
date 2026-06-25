import { describe, expect, it } from "vitest";
import { Effect, Exit } from "effect";
import { makeDeploymentActor } from "./exercise";

describe("D.02 deployment-genserver", () => {
  it("rejects finish before build starts", async () => {
    const exit = await Effect.runPromiseExit(
      Effect.gen(function* () {
        const actor = yield* makeDeploymentActor;
        yield* actor.finish;
      }),
    );
    expect(Exit.isFailure(exit)).toBe(true);
  });

  it("runs a legal build flow", async () => {
    const status = await Effect.runPromise(
      Effect.gen(function* () {
        const actor = yield* makeDeploymentActor;
        yield* actor.startBuild;
        yield* actor.finish;
        return yield* actor.getStatus;
      }),
    );
    expect(status).toBe("READY");
  });
});
