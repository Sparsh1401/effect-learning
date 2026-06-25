import { Effect, Either, HashMap, Layer, Ref } from "effect";
import {
  type Deployment,
  type DeploymentId,
  DeploymentId as makeDeploymentId,
  type Project,
  type ProjectId,
  ProjectId as makeProjectId,
  makeDeployment,
  makeProject,
  transition,
} from "../domain/deployment.js";
import {
  BuildFailed,
  DeploymentNotFound,
  ProjectNotFound,
} from "../domain/errors.js";

// --- IdGen: monotonic ids (deterministic, good enough for Level 1) ---
export class IdGen extends Effect.Service<IdGen>()("level1/IdGen", {
  effect: Effect.gen(function* () {
    const counter = yield* Ref.make(0);
    return {
      next: (prefix: string) =>
        Ref.updateAndGet(counter, (n) => n + 1).pipe(
          Effect.map((n) => `${prefix}_${n}`),
        ),
    };
  }),
}) {}

// --- ProjectStore: in-memory ---
export class ProjectStore extends Effect.Service<ProjectStore>()(
  "level1/ProjectStore",
  {
    effect: Effect.gen(function* () {
      const ref = yield* Ref.make(HashMap.empty<string, Project>());
      return {
        put: (p: Project) => Ref.update(ref, (m) => HashMap.set(m, p.id, p)),
        get: (id: ProjectId): Effect.Effect<Project, ProjectNotFound> =>
          Ref.get(ref).pipe(
            Effect.flatMap((m) => HashMap.get(m, id)),
            Effect.catchTag("NoSuchElementException", () =>
              Effect.fail(new ProjectNotFound({ projectId: id })),
            ),
          ),
      };
    }),
  },
) {}

// --- DeploymentStore: in-memory ---
export class DeploymentStore extends Effect.Service<DeploymentStore>()(
  "level1/DeploymentStore",
  {
    effect: Effect.gen(function* () {
      const ref = yield* Ref.make(HashMap.empty<string, Deployment>());
      return {
        put: (d: Deployment) => Ref.update(ref, (m) => HashMap.set(m, d.id, d)),
        get: (
          id: DeploymentId,
        ): Effect.Effect<Deployment, DeploymentNotFound> =>
          Ref.get(ref).pipe(
            Effect.flatMap((m) => HashMap.get(m, id)),
            Effect.catchTag("NoSuchElementException", () =>
              Effect.fail(new DeploymentNotFound({ deploymentId: id })),
            ),
          ),
        list: Ref.get(ref).pipe(
          Effect.map((m) => Array.from(HashMap.values(m))),
        ),
      };
    }),
  },
) {}

// --- BuildExecutor: the FAKE build. Default randomly fails ~30%. ---
export interface BuildOutcome {
  readonly logs: ReadonlyArray<string>;
  readonly artifactPath: string;
}
export class BuildExecutor extends Effect.Service<BuildExecutor>()(
  "level1/BuildExecutor",
  {
    succeed: {
      run: (deployment: Deployment): Effect.Effect<BuildOutcome, BuildFailed> =>
        Effect.gen(function* () {
          const logs = [
            `cloning ${deployment.projectId}`,
            "installing dependencies",
            "running build",
          ];
          yield* Effect.sleep("50 millis");
          if (Math.random() < 0.3) {
            return yield* Effect.fail(
              new BuildFailed({
                reason: "compilation error",
                logs: [...logs, "BUILD FAILED"],
              }),
            );
          }
          return {
            logs: [...logs, "build succeeded"],
            artifactPath: `/artifacts/${deployment.id}.tar`,
          };
        }),
    },
  },
) {}

// --- DeploymentService: the application workflow ---
export class DeploymentService extends Effect.Service<DeploymentService>()(
  "level1/DeploymentService",
  {
    effect: Effect.gen(function* () {
      const projects = yield* ProjectStore;
      const deployments = yield* DeploymentStore;
      const builder = yield* BuildExecutor;
      const ids = yield* IdGen;
      const now = () => Date.now();

      // All methods below close over resolved services -> their R is `never`.
      const createProject = (name: string) =>
        Effect.gen(function* () {
          const id = makeProjectId(yield* ids.next("prj"));
          const project = makeProject(id, name, now());
          yield* projects.put(project);
          return project;
        });

      /** Run the build and persist the terminal state. Never throws; records FAILED instead. */
      const runBuild = (deployment: Deployment): Effect.Effect<Deployment> =>
        Effect.gen(function* () {
          const building = yield* transition(deployment, "BUILDING").pipe(
            Effect.orDie,
          );
          yield* deployments.put(building);

          const result = yield* Effect.either(builder.run(building));
          const final = Either.isRight(result)
            ? yield* transition(
                {
                  ...building,
                  logs: result.right.logs,
                  artifactPath: result.right.artifactPath,
                },
                "READY",
              ).pipe(Effect.orDie)
            : yield* transition(
                { ...building, logs: result.left.logs },
                "FAILED",
              ).pipe(Effect.orDie);

          yield* deployments.put(final);
          return final;
        });

      const createDeployment = (projectId: ProjectId) =>
        Effect.gen(function* () {
          yield* projects.get(projectId); // ProjectNotFound if missing
          const id = makeDeploymentId(yield* ids.next("dep"));
          const deployment = makeDeployment(id, projectId, now());
          yield* deployments.put(deployment);
          // Fire-and-forget the build as a daemon fiber; GET reflects progress.
          yield* Effect.forkDaemon(runBuild(deployment));
          return deployment;
        });

      const getDeployment = (id: DeploymentId) => deployments.get(id);

      return {
        createProject,
        createDeployment,
        getDeployment,
        runBuild,
      } as const;
    }),
  },
) {}

/** Live wiring of all in-memory services. Provide this at the edge. */
export const Level1Live = DeploymentService.Default.pipe(
  Layer.provide(
    Layer.mergeAll(
      ProjectStore.Default,
      DeploymentStore.Default,
      BuildExecutor.Default,
      IdGen.Default,
    ),
  ),
);
