import { Data, Effect, Either } from "effect";

export type DeploymentStatus = "QUEUED" | "BUILDING" | "READY" | "FAILED";
export interface Deployment {
  readonly id: string;
  readonly status: DeploymentStatus;
  readonly logs: ReadonlyArray<string>;
  readonly artifactPath: string | null;
}
export class InvalidTransition extends Data.TaggedError("InvalidTransition")<{
  readonly from: DeploymentStatus;
  readonly to: DeploymentStatus;
}> {}
export class BuildFailed extends Data.TaggedError("BuildFailed")<{
  readonly reason: string;
  readonly logs: ReadonlyArray<string>;
}> {}

export interface Builder {
  readonly run: (
    d: Deployment,
  ) => Effect.Effect<
    { logs: ReadonlyArray<string>; artifactPath: string },
    BuildFailed
  >;
}

const allowed: Record<DeploymentStatus, ReadonlyArray<DeploymentStatus>> = {
  QUEUED: ["BUILDING"],
  BUILDING: ["READY", "FAILED"],
  READY: [],
  FAILED: [],
};
export const transition = (
  d: Deployment,
  to: DeploymentStatus,
): Effect.Effect<Deployment, InvalidTransition> =>
  allowed[d.status].includes(to)
    ? Effect.succeed({ ...d, status: to })
    : Effect.fail(new InvalidTransition({ from: d.status, to }));

export const runBuild = (
  deployment: Deployment,
  builder: Builder,
): Effect.Effect<Deployment> =>
  Effect.gen(function* () {
    const building = yield* transition(deployment, "BUILDING").pipe(
      Effect.orDie,
    );
    const result = yield* Effect.either(builder.run(building));
    if (Either.isRight(result)) {
      return yield* transition(
        {
          ...building,
          logs: result.right.logs,
          artifactPath: result.right.artifactPath,
        },
        "READY",
      ).pipe(Effect.orDie);
    }
    return yield* transition(
      { ...building, logs: result.left.logs },
      "FAILED",
    ).pipe(Effect.orDie);
  });
