import { Effect, Option } from "effect";

export interface TraceInfo {
  readonly deployName: string;
  readonly deploymentId: unknown;
  readonly buildName: string;
  readonly buildParentName: string | undefined;
}

export const tracedDeploy = (deploymentId: string) => {
  const build = Effect.gen(function* () {
    const span = yield* Effect.currentSpan;
    const parent = span.parent;
    const buildParentName =
      Option.isSome(parent) && parent.value._tag === "Span"
        ? parent.value.name
        : undefined;
    return { buildName: span.name, buildParentName };
  }).pipe(Effect.withSpan("build")); // nested under "deploy" automatically

  return Effect.gen(function* () {
    yield* Effect.annotateCurrentSpan("deployment.id", deploymentId);
    const span = yield* Effect.currentSpan;
    const inner = yield* build;
    return {
      deployName: span.name,
      deploymentId: span.attributes.get("deployment.id"),
      ...inner,
    };
  }).pipe(Effect.withSpan("deploy"));
};
