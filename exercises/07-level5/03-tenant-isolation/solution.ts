import { Context, Data, Effect, HashMap, Layer } from "effect";

export interface Deployment {
  readonly id: string;
  readonly orgId: string;
  readonly status: string;
}

export class Forbidden extends Data.TaggedError("Forbidden")<{}> {}
export class DeploymentNotFound extends Data.TaggedError("DeploymentNotFound")<{
  readonly id: string;
}> {}

export class TenantRepo extends Context.Tag("l5/TenantRepo")<
  TenantRepo,
  {
    readonly findById: (
      id: string,
    ) => Effect.Effect<Deployment, DeploymentNotFound>;
  }
>() {}

export const RepoLive = Layer.succeed(TenantRepo, {
  findById: (id: string) =>
    Effect.succeed(fixtures).pipe(
      Effect.flatMap((m) => HashMap.get(m, id)),
      Effect.catchTag("NoSuchElementException", () =>
        Effect.fail(new DeploymentNotFound({ id })),
      ),
    ),
});

const fixtures: HashMap.HashMap<string, Deployment> = HashMap.make(
  ["dep_a", { id: "dep_a", orgId: "org_a", status: "READY" }] as const,
  ["dep_b", { id: "dep_b", orgId: "org_b", status: "READY" }] as const,
);

export const getDeploymentForOrg = (
  callerOrgId: string,
  deploymentId: string,
): Effect.Effect<Deployment, DeploymentNotFound | Forbidden, TenantRepo> =>
  Effect.gen(function* () {
    const repo = yield* TenantRepo;
    const deployment = yield* repo.findById(deploymentId);
    if (deployment.orgId !== callerOrgId)
      return yield* Effect.fail(new Forbidden());
    return deployment;
  });
