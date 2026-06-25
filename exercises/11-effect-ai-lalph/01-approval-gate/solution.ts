import { Data, Effect } from "effect";

export class ApprovalRequired extends Data.TaggedError("ApprovalRequired")<{
  readonly action: string;
}> {}

export const deployTool = (
  deploymentId: string,
  approvalToken: string | null,
): Effect.Effect<string, ApprovalRequired> =>
  approvalToken === "approved"
    ? Effect.succeed(`deployed:${deploymentId}`)
    : Effect.fail(new ApprovalRequired({ action: "deploy" }));
