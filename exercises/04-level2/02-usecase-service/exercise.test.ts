import { describe, expect, it } from "vitest";
import { Effect, Exit, Layer, Ref } from "effect";
import {
  DeploymentQueue,
  DeploymentRepo,
  IdGen,
  createDeployment,
} from "./exercise";

const makeFakes = (knownProjects: ReadonlyArray<string>) =>
  Effect.gen(function* () {
    const creates = yield* Ref.make<ReadonlyArray<string>>([]);
    const offers = yield* Ref.make<ReadonlyArray<string>>([]);
    const repo = Layer.succeed(DeploymentRepo, {
      projectExists: (id) => Effect.succeed(knownProjects.includes(id)),
      create: (d) => Ref.update(creates, (xs) => [...xs, d.id]),
    });
    const queue = Layer.succeed(DeploymentQueue, {
      offer: (id) => Ref.update(offers, (xs) => [...xs, id]),
    });
    const ids = Layer.succeed(IdGen, { next: Effect.succeed("dep_1") });
    return { layer: Layer.mergeAll(repo, queue, ids), creates, offers };
  });

describe("L2.02 usecase-service", () => {
  it("creates and enqueues exactly once", async () => {
    const program = Effect.gen(function* () {
      const f = yield* makeFakes(["p1"]);
      yield* createDeployment("p1").pipe(Effect.provide(f.layer));
      return {
        creates: yield* Ref.get(f.creates),
        offers: yield* Ref.get(f.offers),
      };
    });
    const { creates, offers } = await Effect.runPromise(program);
    expect(creates).toEqual(["dep_1"]);
    expect(offers).toEqual(["dep_1"]);
  });
  it("unknown project -> ProjectNotFound, nothing enqueued", async () => {
    const program = Effect.gen(function* () {
      const f = yield* makeFakes(["p1"]);
      const exit = yield* Effect.exit(
        createDeployment("ghost").pipe(Effect.provide(f.layer)),
      );
      return { exit, offers: yield* Ref.get(f.offers) };
    });
    const { exit, offers } = await Effect.runPromise(program);
    expect(Exit.isFailure(exit)).toBe(true);
    expect(offers).toEqual([]);
  });
});
