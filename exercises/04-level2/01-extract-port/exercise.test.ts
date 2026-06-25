import { describe, expect, it } from "vitest";
import { Effect, Exit } from "effect";
import {
  DeploymentRepo,
  InMemoryDeploymentRepo,
  getDeployment,
} from "./exercise";

describe("L2.01 extract-port", () => {
  it("create then read via the port", async () => {
    const program = Effect.gen(function* () {
      const repo = yield* DeploymentRepo;
      yield* repo.create({ id: "d1", status: "QUEUED" });
      return yield* getDeployment("d1");
    });
    const out = await Effect.runPromise(
      program.pipe(Effect.provide(InMemoryDeploymentRepo)),
    );
    expect(out).toEqual({ id: "d1", status: "QUEUED" });
  });
  it("missing -> DeploymentNotFound", async () => {
    const exit = await Effect.runPromiseExit(
      getDeployment("nope").pipe(Effect.provide(InMemoryDeploymentRepo)),
    );
    expect(Exit.isFailure(exit)).toBe(true);
  });
});
