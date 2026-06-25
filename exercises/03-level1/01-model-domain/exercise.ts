import { Brand } from "effect";

// TODO: brand both id types so they are not interchangeable.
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

// TODO: return a fresh QUEUED deployment.
export const makeDeployment = (
  id: DeploymentId,
  projectId: ProjectId,
  now: number,
): Deployment => ({
  id,
  projectId,
  status: "FAILED", // <- fix me
  createdAt: now,
  logs: ["nope"], // <- fix me
  artifactPath: "nope", // <- fix me
});
