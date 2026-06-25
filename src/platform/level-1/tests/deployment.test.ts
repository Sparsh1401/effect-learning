import { describe, expect, it } from "vitest";
import { Cause, Effect, Exit, Layer } from "effect";
import {
  BuildExecutor,
  DeploymentService,
  DeploymentStore,
  IdGen,
  ProjectStore,
} from "../services/deployment-service.js";
import {
  DeploymentId as makeDeploymentId,
  ProjectId,
  makeDeployment,
} from "../domain/deployment.js";
import { BuildFailed } from "../domain/errors.js";

// Deterministic build executors for testing. Override an Effect.Service by constructing it
// (`new BuildExecutor({...})`) and providing that instance as a Layer.
const AlwaysSucceed = Layer.succeed(
  BuildExecutor,
  new BuildExecutor({
    run: (d) => Effect.succeed({ logs: ["ok"], artifactPath: `/a/${d.id}` }),
  }),
);
const AlwaysFail = Layer.succeed(
  BuildExecutor,
  new BuildExecutor({
    run: () => Effect.fail(new BuildFailed({ reason: "boom", logs: ["x"] })),
  }),
);

const baseDeps = Layer.mergeAll(
  ProjectStore.Default,
  DeploymentStore.Default,
  IdGen.Default,
);
// provideMerge (not provide) so the *same* memoized DeploymentStore the service uses
// is also visible to the test program — letting us seed a QUEUED deployment directly.
const ServiceWith = (builder: Layer.Layer<BuildExecutor>) =>
  DeploymentService.Default.pipe(
    Layer.provideMerge(Layer.mergeAll(baseDeps, builder)),
  );

describe("level-1 deployment workflow", () => {
  // We construct the QUEUED deployment directly and drive `runBuild` ourselves.
  // Going through `createDeployment` would ALSO fork a daemon fiber that runs the
  // build, racing our explicit `runBuild` to write the terminal state into the store.
  // The test would still pass today (both write the same outcome), but it would be a
  // latent race — exactly the anti-pattern this course warns against. Drive the build
  // explicitly instead.
  const queuedDeployment = (svc: DeploymentService, store: DeploymentStore) =>
    Effect.gen(function* () {
      const project = yield* svc.createProject("web");
      const dep = makeDeployment(
        makeDeploymentId("dep_test"),
        project.id,
        Date.now(),
      );
      yield* store.put(dep);
      return dep;
    });

  it("create project -> deployment -> READY", async () => {
    const program = Effect.gen(function* () {
      const svc = yield* DeploymentService;
      const store = yield* DeploymentStore;
      const dep = yield* queuedDeployment(svc, store);
      return yield* svc.runBuild(dep); // run synchronously for a deterministic assert
    });
    const final = await Effect.runPromise(
      program.pipe(Effect.provide(ServiceWith(AlwaysSucceed))),
    );
    expect(final.status).toBe("READY");
    expect(final.artifactPath).not.toBeNull();
  });

  it("records FAILED when the build fails (does not crash)", async () => {
    const program = Effect.gen(function* () {
      const svc = yield* DeploymentService;
      const store = yield* DeploymentStore;
      const dep = yield* queuedDeployment(svc, store);
      return yield* svc.runBuild(dep);
    });
    const final = await Effect.runPromise(
      program.pipe(Effect.provide(ServiceWith(AlwaysFail))),
    );
    expect(final.status).toBe("FAILED");
  });

  it("createDeployment fails ProjectNotFound for unknown project", async () => {
    const program = Effect.gen(function* () {
      const svc = yield* DeploymentService;
      return yield* svc.createDeployment(ProjectId("ghost"));
    });
    const exit = await Effect.runPromiseExit(
      program.pipe(Effect.provide(ServiceWith(AlwaysSucceed))),
    );
    // Assert the *typed* failure, not merely that something failed. A defect (die)
    // would also make Exit.isFailure true — we want to prove the error channel.
    expect(Exit.isFailure(exit)).toBe(true);
    const failure = Exit.isFailure(exit)
      ? Cause.failureOption(exit.cause)
      : undefined;
    expect(failure?._tag).toBe("Some");
    expect(
      (failure as { value?: { _tag?: string } } | undefined)?.value?._tag,
    ).toBe("ProjectNotFound");
  });
});
