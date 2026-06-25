import { Effect, Option } from "effect";

export interface TraceInfo {
  readonly deployName: string;
  readonly deploymentId: unknown;
  readonly buildName: string;
  readonly buildParentName: string | undefined;
}

export const tracedDeploy = (deploymentId: string) => {
  // The build step should run in its own "build" span, nested under "deploy".
  const build = Effect.gen(function* () {
    const span = yield* Effect.currentSpan;
    const parent = span.parent;
    const buildParentName =
      Option.isSome(parent) && parent.value._tag === "Span"
        ? parent.value.name
        : undefined;
    return { buildName: span.name, buildParentName };
  }).pipe(Effect.withSpan("todo-build")); // TODO: name this span "build"

  return Effect.gen(function* () {
    // TODO: annotate the deployment id on the current span (key "deployment.id").
    const span = yield* Effect.currentSpan;
    const inner = yield* build;
    return {
      deployName: span.name,
      deploymentId: span.attributes.get("deployment.id"),
      ...inner,
    };
  }).pipe(Effect.withSpan("todo-deploy")); // TODO: name this span "deploy"
};
