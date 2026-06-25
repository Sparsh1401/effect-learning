import { Effect, Fiber, HashMap, Option, Ref } from "effect";

export type DeploymentStatus = "IDLE" | "BUILDING" | "CANCELLED";

export interface DeploymentSupervisor {
  readonly start: (id: string) => Effect.Effect<void>;
  readonly cancel: (id: string) => Effect.Effect<void>;
  readonly status: Effect.Effect<DeploymentStatus>;
  readonly activeCount: Effect.Effect<number>;
}

export const makeDeploymentSupervisor: Effect.Effect<DeploymentSupervisor> =
  Effect.gen(function* () {
    const status = yield* Ref.make<DeploymentStatus>("IDLE");
    const active = yield* Ref.make(
      HashMap.empty<string, Fiber.RuntimeFiber<never, never>>(),
    );

    const start = (id: string): Effect.Effect<void> =>
      Effect.gen(function* () {
        yield* Ref.set(status, "BUILDING");
        const fiber = yield* Effect.fork(
          Effect.never.pipe(Effect.ensuring(Ref.set(status, "CANCELLED"))),
        );
        yield* Ref.update(active, (m) => HashMap.set(m, id, fiber));
      });

    const cancel = (id: string): Effect.Effect<void> =>
      Effect.gen(function* () {
        const fiber = HashMap.get(yield* Ref.get(active), id);
        if (Option.isSome(fiber)) {
          yield* Fiber.interrupt(fiber.value);
        }
        yield* Ref.set(status, "CANCELLED");
        yield* Ref.update(active, (m) => HashMap.remove(m, id));
      });

    return {
      start,
      cancel,
      status: Ref.get(status),
      activeCount: Ref.get(active).pipe(Effect.map(HashMap.size)),
    };
  });
