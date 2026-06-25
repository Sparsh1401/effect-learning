import { Data } from "effect";
import type { DeploymentStatus } from "./deployment.js";

/** Expected, recoverable failures. Each distinct situation gets its own tag. */
export class ProjectNotFound extends Data.TaggedError("ProjectNotFound")<{
  readonly projectId: string;
}> {}

export class DeploymentNotFound extends Data.TaggedError("DeploymentNotFound")<{
  readonly deploymentId: string;
}> {}

export class InvalidTransition extends Data.TaggedError("InvalidTransition")<{
  readonly from: DeploymentStatus;
  readonly to: DeploymentStatus;
}> {}

export class BuildFailed extends Data.TaggedError("BuildFailed")<{
  readonly reason: string;
  readonly logs: ReadonlyArray<string>;
}> {}

export type DomainError =
  | ProjectNotFound
  | DeploymentNotFound
  | InvalidTransition
  | BuildFailed;
