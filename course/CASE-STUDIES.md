# Case Studies — Effect in Production

Real-world Effect, distilled into learnings you can apply to Vlieger. Each maps to a talk/source.

---

## 1. Effect at Datapizza — Services & Layers in Production

> Source: _Effect at Datapizza: Services & Layers in Production_, Leonardo Trapani, Effect Milan
> 2026 (`mQWsm7AVbCM`).

**The story.** A company runs Effect in production and the talk is about how the _services +
layers_ model holds up at scale — the exact architecture this course builds toward in Levels 2–3.

**Learnings to take:**

- **Ports/adapters pay off operationally, not just in tests.** Defining capabilities as
  `Context.Tag` contracts and implementations as `Layer`s means swapping a dependency (a new DB,
  a new vendor) is a layer change, not a refactor — the same lesson as module 04, validated in
  production.
- **One composition root.** A single `AppLive = Layer.mergeAll(...)` assembled at the edge, with
  per-environment variants (`live` / `test` / `staging`). Don't scatter wiring through the code.
- **Typed errors as a team contract.** When every expected failure is a tagged error, code review
  and on-call both become "read the `E` channel." New engineers learn the failure modes from types.
- **Testability is the headline benefit.** Fake layers make business logic testable without
  infrastructure — teams cite this as the reason Effect scales across many contributors.

**Apply to Vlieger:** this is literally Level 2 → Level 3. Treat the Datapizza pattern as the
target architecture: ports in `application/`, adapters in `infrastructure/`, one composition root,
all failures tagged.

---

## 2. Deploying Vlieger with Alchemy (Infrastructure case study)

> Source: _Building AWS Lambda with Alchemy_ (`MLX_tDu3MsM`) + module 10.

**The story.** Ship the platform without leaving TypeScript: app in Effect, infra in Alchemy.

**Learnings:**

- **The handler is the edge.** A Lambda/Worker handler is just another place to `runPromise` an
  Effect program — build a `ManagedRuntime` once, reuse across warm invocations.
- **Infra is code you can test and type.** Bindings between resources are the IaC version of
  `Layer.provide`; finalize/destroy is the `Scope` discipline for cloud resources.
- **One language, one mental model.** Idempotency, lifecycle, and dependency wiring show up the
  same way in the app (Effect) and the infra (Alchemy).

**Apply to Vlieger:** Levels 3–5 give you a durable, observable, multi-tenant service; module 10 +
this study is how you put it on real cloud with a reproducible, typed deploy.

---

## 3. Lalph — a secure autonomous AI orchestrator

> Source: _Lalph AI Orchestrator_ playlist (`waFD0ld7QkY`) + module 11.

**The story.** An orchestrator that runs autonomous, multi-step AI workflows _safely_.

**Learnings (the safety disciplines that separate a demo from production):**

- Bounded budgets (steps/tokens/cost) as typed failures, not hopeful loops.
- Sandboxed tool execution on `Scope` so cleanup is guaranteed under crash/timeout/interrupt.
- Approval gates for dangerous actions, modeled as failures the type system forces you to handle.
- Durable, replayable runs (idempotent steps / `@effect/workflow`) that survive restarts.
- Full audit trail via OpenTelemetry — replay exactly what the agent did and why.

**Apply to Vlieger:** an "auto-remediate failed deployments" agent would use module 12's harness

- these disciplines: detect FAILED → propose a fix (tool calls) → require approval to redeploy →
  durable, traced, budgeted.

---

## How to use these

When you finish a level, re-read the matching case study and ask: _"Does my Vlieger reflect this
production lesson yet?"_ The gap is your next task.

---

## 4. Effect + Better Auth — kitlangton's full-stack example

> Source: [`kitlangton/effect-better-auth-example`](https://github.com/kitlangton/effect-better-auth-example)
> (cloned at [`tools/better-auth-example/`](../tools/better-auth-example/)).

**The story.** A real app that mounts Better Auth alongside an Effect `HttpApi` server on Bun.
Auth sessions, protected routes, and SQL queries all run as typed Effects with explicit layers —
the same architecture this course builds from module 02 onward, at application scale.

| File | What it does | Course concept | Plain-TS equivalent |
| --- | --- | --- | --- |
| `src/server/main.ts` | Composition root: merge Sql, Api, BetterAuth router, CORS, Bun server | **Layer composition at the edge** — one `HttpLive` stack | Express `app.use()` chain + manual `listen()` |
| `src/server/Api.ts` | Declares routes, schemas, tagged `DatabaseError`, auth middleware on protected group | **HttpApi contract** — endpoints + `E` channel in the type | OpenAPI spec + hand-written route handlers |
| `src/server/ApiLive.ts` | Implements handlers with `Effect.fn`, pulls `CurrentUser` + `SqlClient` from context | **Handlers as Effects** — dependencies in `R`, failures in `E` | Express `(req, res) => { try/catch ... }` |
| `src/server/db.ts` | Shared SQLite file: sync Bun DB for BetterAuth + `SqliteClient.layer` for Effect SQL | **Dual adapter** — legacy lib + Effect port on same resource | One `pg` pool imported everywhere |
| `src/server/auth.ts` | BetterAuth config (email/password, GitHub OAuth) | **Third-party at the boundary** — not woven into domain | Passport strategies + session store config |
| `src/server/middleware/AuthMiddleware.ts` | `HttpApiMiddleware` tag: cookie security, provides `CurrentUser` | **Context.Tag + middleware as capability** | `(req, res, next)` reading `req.session` |
| `src/server/middleware/Auth.ts` | `AuthMiddlewareLive` — validates session via BetterAuth, maps to `AuthUser` | **Layer implements port** — swap fake auth in tests | `passport.authenticate()` callback |
| `src/server/middleware/BetterAuthApp.ts` | Mounts BetterAuth web handler at `/api/auth` | **Router composition** — sub-app on prefix | `app.use('/api/auth', authRouter)` |

**Learnings to take:**

- **Split auth library from app API.** BetterAuth owns `/api/auth/*`; your Effect API owns `/api/me`,
  `/api/sessions`. Two routers, one server — clean boundary.
- **Middleware provides `CurrentUser`.** Protected handlers never parse cookies themselves; they
  `yield* CurrentUser` — the same `R`-channel pattern as [`Contrast 03`](./contrasts/03-hidden-dependencies.md).
- **Typed domain errors map to HTTP.** `DatabaseError` carries `HttpApiSchema.annotations({ status: 500 })`
  so the platform knows how to respond — no string-matching in a global error handler.
- **One composition root, testable pieces.** `ApiLive` depends on `SqlLive` and `AuthMiddlewareLive`;
  tests provide fake layers without starting Bun or SQLite.

**Apply to Vlieger:** Level 5's multi-tenant auth and signed URLs follow this same shape — define the
contract in `HttpApi`, implement handlers as Effects, wire Better Auth (or your IdP) at the edge as
layers, never inside domain logic.

**Guided walkthrough:** [`14-better-auth-capstone.md`](./14-better-auth-capstone.md)

