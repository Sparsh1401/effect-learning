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

// TODO: define the allowed edges and implement transition (immutably).
export const transition = (
  deployment: Deployment,
  to: DeploymentStatus,
): Effect.Effect<Deployment, InvalidTransition> => Effect.succeed(deployment); // <- fix me (always succeeds, never validates)
