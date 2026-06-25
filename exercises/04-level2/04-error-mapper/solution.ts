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

export const toHttp = <A>(
  effect: Effect.Effect<A, DomainError>,
): Effect.Effect<Reply> =>
  effect.pipe(
    Effect.map((body): Reply => ({ status: 200, body })),
    Effect.catchTags({
      ProjectNotFound: (e) => Effect.succeed<Reply>({ status: 404, body: e }),
      DeploymentNotFound: (e) =>
        Effect.succeed<Reply>({ status: 404, body: e }),
      InvalidTransition: (e) => Effect.succeed<Reply>({ status: 409, body: e }),
      QuotaExceeded: (e) => Effect.succeed<Reply>({ status: 429, body: e }),
    }),
  );
