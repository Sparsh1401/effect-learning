import { Brand, Effect } from "effect";
import { InvalidTransition } from "./errors.js";

// Branded ids: a ProjectId can never be passed where a DeploymentId is expected.
export type ProjectId = string & Brand.Brand<"ProjectId">;
export const ProjectId = Brand.nominal<ProjectId>();
export type DeploymentId = string & Brand.Brand<"DeploymentId">;
export const DeploymentId = Brand.nominal<DeploymentId>();

export interface Project {
  readonly id: ProjectId;
  readonly name: string;
  readonly createdAt: number;
}

// Status as a closed union — illegal statuses are unrepresentable.
export type DeploymentStatus = "QUEUED" | "BUILDING" | "READY" | "FAILED";

export interface Deployment {
  readonly id: DeploymentId;
  readonly projectId: ProjectId;
  readonly status: DeploymentStatus;
  readonly createdAt: number;
  readonly logs: ReadonlyArray<string>;
  readonly artifactPath: string | null;
}

// The state machine. Edges not listed are illegal.
const allowed: Record<DeploymentStatus, ReadonlyArray<DeploymentStatus>> = {
  QUEUED: ["BUILDING"],
  BUILDING: ["READY", "FAILED"],
  READY: [],
  FAILED: [],
};

/**
 * Pure, immutable transition. Returns a NEW deployment on a legal edge,
 * or fails with InvalidTransition. Never mutates the input.
 */
export const transition = (
  deployment: Deployment,
  to: DeploymentStatus,
): Effect.Effect<Deployment, InvalidTransition> =>
  allowed[deployment.status].includes(to)
    ? Effect.succeed({ ...deployment, status: to })
    : Effect.fail(new InvalidTransition({ from: deployment.status, to }));

export const makeProject = (
  id: ProjectId,
  name: string,
  now: number,
): Project => ({
  id,
  name,
  createdAt: now,
});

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
