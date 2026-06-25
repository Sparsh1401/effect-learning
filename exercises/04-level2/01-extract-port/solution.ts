import { Context, Data, Effect, HashMap, Layer, Ref } from "effect";

export interface Deployment {
  readonly id: string;
  readonly status: string;
}
export class DeploymentNotFound extends Data.TaggedError("DeploymentNotFound")<{
  readonly id: string;
}> {}

export class DeploymentRepo extends Context.Tag("app/DeploymentRepo")<
  DeploymentRepo,
  {
    readonly create: (d: Deployment) => Effect.Effect<void>;
    readonly findById: (
      id: string,
    ) => Effect.Effect<Deployment, DeploymentNotFound>;
  }
>() {}

export const InMemoryDeploymentRepo: Layer.Layer<DeploymentRepo> = Layer.effect(
  DeploymentRepo,
  Effect.gen(function* () {
    const ref = yield* Ref.make(HashMap.empty<string, Deployment>());
    return DeploymentRepo.of({
      create: (d) => Ref.update(ref, (m) => HashMap.set(m, d.id, d)),
      findById: (id) =>
        Ref.get(ref).pipe(
          Effect.flatMap((m) => HashMap.get(m, id)),
          Effect.catchTag("NoSuchElementException", () =>
            Effect.fail(new DeploymentNotFound({ id })),
          ),
        ),
    });
  }),
);

export const getDeployment = (
  id: string,
): Effect.Effect<Deployment, DeploymentNotFound, DeploymentRepo> =>
  Effect.gen(function* () {
    const repo = yield* DeploymentRepo;
    return yield* repo.findById(id);
  });
