import { Data, Effect } from "effect";

export class ProjectNotFound extends Data.TaggedError("ProjectNotFound")<{
  readonly projectId: string;
}> {}
export class DeploymentNotFound extends Data.TaggedError("DeploymentNotFound")<{
  readonly id: string;
}> {}
export class InvalidTransition extends Data.TaggedError("InvalidTransition")<{
  readonly from: string;
  readonly to: string;
}> {}
export class QuotaExceeded extends Data.TaggedError("QuotaExceeded")<{
  readonly limit: number;
}> {}

export type DomainError =
  | ProjectNotFound
  | DeploymentNotFound
  | InvalidTransition
  | QuotaExceeded;
export interface Reply {
  readonly status: number;
  readonly body: unknown;
}

// TODO: map success -> 200 and each tagged error to its status code.
export const toHttp = <A>(
  effect: Effect.Effect<A, DomainError>,
): Effect.Effect<Reply> => Effect.succeed({ status: 0, body: null }); // <- fix me
