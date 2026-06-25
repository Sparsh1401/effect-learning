# 04 · Level 2 — Clean Modular Architecture

> **Prerequisites:** Level 1 complete (modules 00–03).
> **Goal (spec):** "Refactor the working version into maintainable services."
> **Estimated time:** 8–10 hours.
> **New muscle:** ports/adapters, `Context.Tag` contracts, `Layer` DI, fake-layer unit tests.

Level 1 works but business logic is welded to concrete in-memory services. Level 2 introduces
**boundaries** so we can later swap in Postgres/Redis/S3 without touching domain or application
code. The target layout is the spec's `folder_structure.modular`:

```
src/platform/level-2/
  domain/        entities/, errors/, state-machine/      (pure; no IO, no Effect deps on infra)
  application/   services/ (use-cases), ports/ (Context.Tag contracts)
  infrastructure/ in-memory adapters now; real ones in L3, + layers/{live,test}.ts
  http/          routes/, middleware/{auth,request-context,error-mapper}, schemas/
  workers/       (stub now; real in L3)
  config/        config.ts
  tests/         unit/, integration/, e2e/
```

## 1. Ports: define contracts, not implementations

A **port** is a `Context.Tag` describing a capability. Domain/application code depends only on
ports. From the spec's port list:

```ts
// application/ports/deployment-repository.ts
export class DeploymentRepository extends Context.Tag(
  "app/DeploymentRepository",
)<
  DeploymentRepository,
  {
    readonly create: (d: Deployment) => Effect.Effect<void, RepoError>;
    readonly findById: (
      id: DeploymentId,
    ) => Effect.Effect<Deployment, DeploymentNotFound | RepoError>;
    readonly transition: (
      id: DeploymentId,
      to: DeploymentStatus,
      patch: Partial<Deployment>,
    ) => Effect.Effect<
      Deployment,
      DeploymentNotFound | InvalidTransition | RepoError
    >;
  }
>() {}
```

Define the other ports the same way: `ProjectRepository`, `DeploymentQueue`
(`offer`/`take`), `ArtifactStorage` (`put`/`signedUrl`), `BuildExecutor`, `EventBus`
(`publish`/`subscribe`). Notice the **error channels are part of the contract** — an adapter
that can't satisfy them won't typecheck.

## 2. Application services depend on ports

```ts
// application/services/create-deployment.ts
export const makeCreateDeployment = Effect.gen(function* () {
  const repo = yield* DeploymentRepository;
  const projects = yield* ProjectRepository;
  const queue = yield* DeploymentQueue;
  const ids = yield* IdGen;

  return (projectId: ProjectId) =>
    Effect.gen(function* () {
      yield* projects.findById(projectId); // ProjectNotFound
      const dep = makeDeployment(
        DeploymentId(yield* ids.next("dep")),
        projectId,
        Date.now(),
      );
      yield* repo.create(dep);
      yield* queue.offer(dep.id); // enqueue; a worker builds it
      return dep;
    });
});
```

No `node:http`, no `HashMap`, no Postgres here — only ports + domain. That's the rule:
**domain code must not know about PostgreSQL, Redis, S3, HTTP, or Docker.**

## 3. Adapters implement ports as Layers

The in-memory `Ref`/`HashMap` store from Level 1 becomes an _adapter_ behind the port:

```ts
// infrastructure/database/in-memory-deployment-repository.ts
export const InMemoryDeploymentRepository = Layer.effect(
  DeploymentRepository,
  Effect.gen(function* () {
    const ref = yield* Ref.make(HashMap.empty<string, Deployment>());
    return DeploymentRepository.of({ create: ..., findById: ..., transition: ... });
  }),
);
```

`infrastructure/layers/live-layer.ts` assembles them: `Layer.mergeAll(InMemoryDeploymentRepository, ...)`.
`test-layer.ts` assembles fakes. Switching environments is switching one import.

## 4. The error-mapper middleware

Level 1 mapped errors to status codes inside each handler. Extract it once:

```ts
// http/middleware/error-mapper.ts
export const toHttp = <A>(effect: Effect.Effect<A, DomainError>) =>
  effect.pipe(
    Effect.map((body) => ({ status: 200, body })),
    Effect.catchTags({
      ProjectNotFound: (e) => Effect.succeed({ status: 404, body: e }),
      DeploymentNotFound: (e) => Effect.succeed({ status: 404, body: e }),
      InvalidTransition: (e) => Effect.succeed({ status: 409, body: e }),
      QuotaExceeded: (e) => Effect.succeed({ status: 429, body: e }),
    }),
  );
```

Now every route is "validate input → call a use-case → `toHttp`". Handlers shrink to nothing.

## Exercises (specs — build under `exercises/04-level2/`)

1. **Extract a port.** Turn Level 1's `DeploymentStore` into a `DeploymentRepository` port + an
   in-memory adapter Layer. Business code must depend on the tag only.
2. **Use-case service.** Implement `makeCreateDeployment` depending on 3 ports; unit-test it
   with a `test-layer` providing all fakes — assert it enqueues exactly once.
3. **Fake the queue.** Implement `InMemoryDeploymentQueue` (`Queue`-backed) and prove FIFO.
4. **Error-mapper.** Implement `toHttp` and test each tag → status, with a defect → 500.
5. **Swap proof.** Write the _same_ use-case test twice: once with the in-memory layer, once
   with a layer that fails `RepoError`, asserting the error propagates untouched.

## Common mistakes

- Importing an adapter from application code (re-introducing coupling). Depend on the tag.
- Leaking infra errors: every adapter maps driver failures to the port's declared `E`.
- Building `live-layer` inside a service. Assemble it once in `main.ts`.

## Completion criteria

- [ ] Domain + application compile with **zero** imports from `infrastructure/` or `node:*`.
- [ ] Every use-case has a unit test using only the `test-layer`.
- [ ] Routes contain no error-to-status logic (it's in `error-mapper`).
