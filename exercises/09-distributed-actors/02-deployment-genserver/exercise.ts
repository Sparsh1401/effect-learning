import { Data, Effect, Ref } from "effect";

export type DeploymentStatus = "QUEUED" | "BUILDING" | "READY" | "FAILED";

export class IllegalTransition extends Data.TaggedError("IllegalTransition")<{
  readonly from: DeploymentStatus;
  readonly command: string;
}> {}

export interface DeploymentActor {
  readonly startBuild: Effect.Effect<void, IllegalTransition>;
  readonly finish: Effect.Effect<void, IllegalTransition>;
  readonly fail: Effect.Effect<void, IllegalTransition>;
  readonly getStatus: Effect.Effect<DeploymentStatus>;
}

export const makeDeploymentActor: Effect.Effect<DeploymentActor> = Effect.gen(
  function* () {
    const status = yield* Ref.make<DeploymentStatus>("QUEUED");
    return {
      startBuild: Ref.set(status, "BUILDING"),
      // BUG: finish should be legal only from BUILDING.
      finish: Ref.set(status, "READY"),
      fail: Ref.set(status, "FAILED"),
      getStatus: Ref.get(status),
    };
  },
);
