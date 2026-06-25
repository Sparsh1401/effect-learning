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
  _id: string,
): Effect.Effect<string, never, DeploymentClient> =>
  // TODO: call DeploymentClient.getDeployment.
  Effect.succeed("unknown");
