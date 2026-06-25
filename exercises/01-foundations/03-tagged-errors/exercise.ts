import { Data, Effect } from "effect";

export class ProjectNotFound extends Data.TaggedError("ProjectNotFound")<{
  readonly projectId: string;
}> {}
export class QuotaExceeded extends Data.TaggedError("QuotaExceeded")<{
  readonly limit: number;
  readonly current: number;
}> {}
export class NameTaken extends Data.TaggedError("NameTaken")<{
  readonly name: string;
}> {}

export interface World {
  readonly projects: ReadonlySet<string>; // existing projectIds
  readonly quota: number; // max deployments per project
  readonly counts: Readonly<Record<string, number>>; // current deployment count per project
  readonly names: ReadonlySet<string>; // taken deployment names
}

export interface CreateInput {
  readonly projectId: string;
  readonly name: string;
}

function hasProjectId(
  projects: ReadonlySet<string>,
  projectId: string,
): boolean {
  return projects.has(projectId);
}

export const createDeployment = (
  input: CreateInput,
  world: World,
): Effect.Effect<{ id: string }, ProjectNotFound | QuotaExceeded | NameTaken> =>
  Effect.gen(function* () {
    if (!hasProjectId(world.projects, input.projectId)) {
      return yield* Effect.fail(
        new ProjectNotFound({ projectId: input.projectId }),
      );
    }
    const current = world.counts[input.projectId] ?? 0;
    if (current >= world.quota) {
      return yield* Effect.fail(
        new QuotaExceeded({ limit: world.quota, current }),
      );
    }
    if (world.names.has(input.name)) {
      return yield* Effect.fail(new NameTaken({ name: input.name }));
    }

    return { id: `${input.projectId}:${input.name}` };
  });
