# OLD.md — Trace deployment before using Effect

Read this before `exercise.ts`. This exercise is about one coherent trace per deployment: a `deploy`
span, a nested `build` span, and `deployment.id` on the span for filtering in your backend.

## 1. The problem

When a deployment fails at 3am, you need one trace id that shows deploy → build hierarchy and
carries `deployment.id` on every relevant span.

The questions a maintainer must answer are:

- What is the outer span name?
- What is the parent of the build step?
- Where is `deployment.id` stored on the span?

Default TypeScript usually logs strings with no parent/child relationship.

## 2. Default TypeScript solution

This is the normal version most teams write first:

```ts
function tracedDeploy(deploymentId: string) {
  console.log("todo-deploy start", deploymentId);
  const build = () => {
    console.log("todo-build start");
    return { buildName: "todo-build", buildParentName: undefined };
  };
  const inner = build();
  return {
    deployName: "todo-deploy",
    deploymentId: undefined, // never annotated
    ...inner,
  };
}

console.log(tracedDeploy("dep_1"));
```

Expected output:

```text
todo-deploy start dep_1
todo-build start
{
  deployName: 'todo-deploy',
  deploymentId: undefined,
  buildName: 'todo-build',
  buildParentName: undefined
}
```

Logs exist, but there is no span tree and no searchable deployment id.

## 3. What breaks

The starter uses placeholder names and skips annotation:

```ts
Effect.withSpan("todo-deploy")  // should be "deploy"
Effect.withSpan("todo-build")   // should be "build"
// TODO: annotate deployment.id — never runs
```

Two production facts are missing:

- **Wrong span names:** filters in Jaeger/Tempo look for `deploy`, not `todo-deploy`.
- **Broken hierarchy:** without nesting under a real deploy span, `buildParentName` stays `undefined`.
- **Missing attribute:** `deployment.id` is never set — you cannot slice traces by deployment.

## 4. Thunk solution by hand

Before Effect, thread a manual span stack:

```ts
interface Span {
  readonly name: string;
  readonly attributes: Map<string, unknown>;
  readonly parent?: Span;
}

const withSpan = <A>(name: string, parent: Span | undefined, attrs: Record<string, unknown>, run: (span: Span) => A): A => {
  const span: Span = { name, attributes: new Map(Object.entries(attrs)), parent };
  return run(span);
};

const tracedDeployOld = (deploymentId: string) =>
  withSpan("deploy", undefined, { "deployment.id": deploymentId }, (deploySpan) => {
    const build = withSpan("build", deploySpan, {}, (buildSpan) => ({
      buildName: buildSpan.name,
      buildParentName: buildSpan.parent?.name,
    }));
    return {
      deployName: deploySpan.name,
      deploymentId: deploySpan.attributes.get("deployment.id"),
      ...build,
    };
  });

console.log(tracedDeployOld("dep_1"));
```

Expected output:

```text
{
  deployName: 'deploy',
  deploymentId: 'dep_1',
  buildName: 'build',
  buildParentName: 'deploy'
}
```

Context propagation is manual but the shape matches what OpenTelemetry will export later.

## 5. How this maps to Effect

Effect's tracing combinators do the propagation for you:

| Hand-written span stack | Real Effect |
| --- | --- |
| outer `withSpan("deploy", ...)` | `Effect.withSpan("deploy")` on the outer `gen` |
| annotate attribute | `yield* Effect.annotateCurrentSpan("deployment.id", id)` |
| inner nested span | inner effect `.pipe(Effect.withSpan("build"))` |
| read name/parent/attrs | `yield* Effect.currentSpan` |

Your exercise scaffold:

```ts
export const tracedDeploy = (deploymentId: string) => {
  const build = Effect.gen(function* () {
    const span = yield* Effect.currentSpan;
    const parent = span.parent;
    const buildParentName =
      Option.isSome(parent) && parent.value._tag === "Span"
        ? parent.value.name
        : undefined;
    return { buildName: span.name, buildParentName };
  }).pipe(Effect.withSpan("todo-build")); // TODO: "build"

  return Effect.gen(function* () {
    // TODO: annotate deployment.id
    const span = yield* Effect.currentSpan;
    const inner = yield* build;
    return {
      deployName: span.name,
      deploymentId: span.attributes.get("deployment.id"),
      ...inner,
    };
  }).pipe(Effect.withSpan("todo-deploy")); // TODO: "deploy"
};
```

Rename spans, annotate inside the deploy span, and nested `build` automatically picks up `deploy` as
parent. Level 5 swaps the in-memory tree for `@effect/opentelemetry` — these calls stay the same.

## 6. Trade-off

Manual `console.log` tracing is zero-deps but does not correlate with metrics/logs or survive
refactors.

`Effect.withSpan` adds fiber-scoped context — worth it once you have more than one nested step.

## 7. When plain TypeScript is enough

A single script with one log line per step does not need spans. Plain structured JSON logs with a
`deploymentId` field are enough until you cross service boundaries or need flame graphs.

## 8. Nearest contrast

Cross-cutting context propagation resembles making requirements visible — see
[03-hidden-dependencies](../../../course/contrasts/03-hidden-dependencies.md). Chapter:
[07 · Level 5 — Vercel-Grade Reliability & Operations](../../../course/07-level5-vercel-grade.md)
§1 (End-to-end tracing).

## 9. Now do the exercise

Open `exercise.ts`. Name the outer span `deploy`, annotate `deployment.id`, name the inner span
`build`. Assert outer span is `deploy` with the id attribute; inner span is `build` whose parent
is `deploy`.
