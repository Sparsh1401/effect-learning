import { Data, Effect } from "effect";

export interface Deployment {
  readonly id: string;
  readonly projectId: string;
}

export class ProjectNotFound extends Data.TaggedError("ProjectNotFound")<{
  readonly projectId: string;
}> {}

export interface DeploymentRpcs {
  readonly CreateDeployment: (payload: {
    readonly projectId: string;
  }) => Effect.Effect<Deployment, ProjectNotFound>;
}

export const makeDirectClient = (handlers: DeploymentRpcs): DeploymentRpcs =>
  handlers;

export const makeHandlers = (
  knownProjects: ReadonlySet<string>,
): DeploymentRpcs => ({
  CreateDeployment: ({ projectId }) =>
    knownProjects.has(projectId)
      ? Effect.succeed({ id: `dep_${projectId}`, projectId })
      : Effect.fail(new ProjectNotFound({ projectId })),
});
