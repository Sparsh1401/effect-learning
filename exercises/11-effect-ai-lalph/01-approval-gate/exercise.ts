import { Data, Effect } from "effect";

export class ApprovalRequired extends Data.TaggedError("ApprovalRequired")<{
  readonly action: string;
}> {}

export const deployTool = (
  deploymentId: string,
  approvalToken: string | null,
): Effect.Effect<string, ApprovalRequired> =>
  // TODO: require token "approved" before deploying.
  Effect.succeed(`deployed:${deploymentId}:${approvalToken ?? "none"}`);
