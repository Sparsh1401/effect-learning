import { Brand } from "effect";

export type ProjectId = string & Brand.Brand<"ProjectId">;
export const ProjectId = Brand.nominal<ProjectId>();
export type DeploymentId = string & Brand.Brand<"DeploymentId">;
export const DeploymentId = Brand.nominal<DeploymentId>();

export type DeploymentStatus = "QUEUED" | "BUILDING" | "READY" | "FAILED";

export interface Deployment {
  readonly id: DeploymentId;
  readonly projectId: ProjectId;
  readonly status: DeploymentStatus;
  readonly createdAt: number;
  readonly logs: ReadonlyArray<string>;
  readonly artifactPath: string | null;
}

export const makeDeployment = (
  id: DeploymentId,
  projectId: ProjectId,
  now: number,
): Deployment => ({
  id,
  projectId,
  status: "QUEUED",
  createdAt: now,
  logs: [],
  artifactPath: null,
});
