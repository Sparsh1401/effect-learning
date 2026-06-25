# L5·06 · Trace a deployment end-to-end

**Type:** implementation · **Time:** 25 min · **Bloom:** Apply

🎯 The whole deployment is one trace: a `deploy` span with a nested `build` span, and the deployment
id annotated on the span so a failure is filterable in your tracing backend.

🧠 `Effect.withSpan("name")` opens a span for an effect; spans opened inside it become its children
automatically (context propagation). `Effect.annotateCurrentSpan(k, v)` tags the active span.

🛠️ **Do:** name the outer span `deploy`, annotate `deployment.id`, and run the build step in a nested
`build` span so its parent is `deploy`.

🔬 **Debug:** the starter uses placeholder span names and never annotates the id.

💡 In Level 5 you swap the in-memory span tree for `@effect/opentelemetry`; the `withSpan` calls don't
change — only the exporter layer does.

💯 **Stretch:** add a third nested span for `upload` and assert the full `deploy → build` / `upload` tree.

## Hints

1. `something.pipe(Effect.withSpan("deploy"))`.
2. `yield* Effect.annotateCurrentSpan("deployment.id", id)` inside the deploy span.
3. Read back with `Effect.currentSpan` → `.name`, `.attributes.get(...)`, `.parent`.

## 🏁 Gate

- [ ] Outer span is `deploy` with `deployment.id` annotated; inner span is `build` whose parent is `deploy`.
