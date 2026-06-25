import { Effect, HashMap, Ref } from "effect";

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
    const active = yield* Ref.make(HashMap.empty<string, unknown>());

    const start = (_id: string) => Ref.set(status, "BUILDING");
    const cancel = (_id: string) => Ref.set(status, "CANCELLED"); // TODO: interrupt and remove the fiber.

    return {
      start,
      cancel,
      status: Ref.get(status),
      activeCount: Ref.get(active).pipe(Effect.map(HashMap.size)),
    };
  });
