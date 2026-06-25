import { Data, Effect, Ref } from "effect";

export type DeploymentStatus = "QUEUED" | "BUILDING" | "READY" | "FAILED";

export class IllegalTransition extends Data.TaggedError("IllegalTransition")<{
  readonly from: DeploymentStatus;
  readonly command: string;
}> {}

export interface DeploymentActor {
  readonly startBuild: Effect.Effect<void, IllegalTransition>;
  readonly finish: Effect.Effect<void, IllegalTransition>;
  readonly fail: Effect.Effect<void, IllegalTransition>;
  readonly getStatus: Effect.Effect<DeploymentStatus>;
}

export const makeDeploymentActor: Effect.Effect<DeploymentActor> = Effect.gen(
  function* () {
    const status = yield* Ref.make<DeploymentStatus>("QUEUED");

    const requireStatus = (
      expected: DeploymentStatus,
      next: DeploymentStatus,
      command: string,
    ): Effect.Effect<void, IllegalTransition> =>
      Ref.get(status).pipe(
        Effect.flatMap((current) =>
          current === expected
            ? Ref.set(status, next)
            : Effect.fail(new IllegalTransition({ from: current, command })),
        ),
      );

    return {
      startBuild: requireStatus("QUEUED", "BUILDING", "startBuild"),
      finish: requireStatus("BUILDING", "READY", "finish"),
      fail: requireStatus("BUILDING", "FAILED", "fail"),
      getStatus: Ref.get(status),
    };
  },
);
