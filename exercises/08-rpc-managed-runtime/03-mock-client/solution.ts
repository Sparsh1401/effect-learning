import { Context, Effect } from "effect";

export interface Deployment {
  readonly id: string;
  readonly status: string;
}

export class DeploymentClient extends Context.Tag("rpc/DeploymentClient")<
  DeploymentClient,
  { readonly getDeployment: (id: string) => Effect.Effect<Deployment> }
>() {}

export const deploymentStatusSummary = (
  id: string,
): Effect.Effect<string, never, DeploymentClient> =>
  Effect.gen(function* () {
    const client = yield* DeploymentClient;
    const deployment = yield* client.getDeployment(id);
    return `${deployment.id}:${deployment.status}`;
  });
