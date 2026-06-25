import { describe, expect, it } from "vitest";
import { Effect } from "effect";
import { makeDeploymentSupervisor } from "./exercise";

describe("L4.04 cancel-deployment", () => {
  it("interrupts the build fiber and clears active state", async () => {
    const program = Effect.gen(function* () {
      const supervisor = yield* makeDeploymentSupervisor;
      yield* supervisor.start("dep_1");
      yield* supervisor.cancel("dep_1");
      return {
        status: yield* supervisor.status,
        activeCount: yield* supervisor.activeCount,
      };
    });

    expect(await Effect.runPromise(program)).toEqual({
      status: "CANCELLED",
      activeCount: 0,
    });
  });
});
