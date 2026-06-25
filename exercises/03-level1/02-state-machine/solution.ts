import { Data, Effect } from "effect";

export type DeploymentStatus = "QUEUED" | "BUILDING" | "READY" | "FAILED";
export interface Deployment {
  readonly status: DeploymentStatus;
  readonly logs: ReadonlyArray<string>;
}
export class InvalidTransition extends Data.TaggedError("InvalidTransition")<{
  readonly from: DeploymentStatus;
  readonly to: DeploymentStatus;
}> {}

const allowed: Record<DeploymentStatus, ReadonlyArray<DeploymentStatus>> = {
  QUEUED: ["BUILDING"],
  BUILDING: ["READY", "FAILED"],
  READY: [],
  FAILED: [],
};

export const transition = (
  deployment: Deployment,
  to: DeploymentStatus,
): Effect.Effect<Deployment, InvalidTransition> =>
  allowed[deployment.status].includes(to)
    ? Effect.succeed({ ...deployment, status: to })
    : Effect.fail(new InvalidTransition({ from: deployment.status, to }));
