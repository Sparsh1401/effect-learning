import { describe, expect, it } from "vitest";
import { Effect, Exit } from "effect";
import { createDeployment, makeDeploymentStore } from "./exercise";

describe("L1.03 create-deployment", () => {
  it("creates and reads back a QUEUED deployment", async () => {
    const program = Effect.gen(function* () {
      const store = yield* makeDeploymentStore();
      const d = yield* createDeployment(store, new Set(["p1"]), "p1", "d1");
      const fetched = yield* store.get("d1");
      return { d, fetched };
    });
    const { d, fetched } = await Effect.runPromise(program);
    expect(d.status).toBe("QUEUED");
    expect(fetched).toEqual(d);
  });
  it("ProjectNotFound for unknown project", async () => {
    const program = Effect.gen(function* () {
      const store = yield* makeDeploymentStore();
      return yield* createDeployment(store, new Set(["p1"]), "ghost", "d1");
    });
    expect(Exit.isFailure(await Effect.runPromiseExit(program))).toBe(true);
  });
  it("DeploymentNotFound for missing id", async () => {
    const program = Effect.gen(function* () {
      const store = yield* makeDeploymentStore();
      return yield* store.get("nope");
    });
    expect(Exit.isFailure(await Effect.runPromiseExit(program))).toBe(true);
  });
});
