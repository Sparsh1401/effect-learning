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

// TODO: BUILDING -> run builder -> persist READY or FAILED. Never fails.
export const runBuild = (
  deployment: Deployment,
  builder: Builder,
): Effect.Effect<Deployment> => Effect.succeed(deployment); // <- fix me
