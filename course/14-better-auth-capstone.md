# Capstone — Effect + Better Auth at application scale

> **Prerequisite:** modules [`00`](./00-mental-model.md)–[`02`](./02-services-and-layers.md),
> [`Contrast 03`](./contrasts/03-hidden-dependencies.md), and case study
> [`CASE-STUDIES.md §4`](./CASE-STUDIES.md).
>
> **Reference codebase:** [`tools/better-auth-example/`](../tools/better-auth-example/) — run with
> `cd tools/better-auth-example && bun install && bun run dev`.

This chapter walks file-by-file through a real Effect server that mounts Better Auth, serves a typed
HTTP API, and keeps dependencies in the type system. Each section follows the course contract:
**default TypeScript approach → what breaks at scale → how this Effect file fixes it**.

---

## 1 · REAL PROBLEM

You need a backend that:

- Lets users sign up / log in (email + OAuth)
- Exposes protected API routes (`/api/me`, `/api/sessions`)
- Queries a database without leaking connections or untyped errors
- Can be tested without starting a real server or monkey-patching globals

That is exactly what Vlieger Level 5 asks for — auth, typed HTTP, SQL — at application scale.

---

## 2 · DEFAULT TYPESCRIPT — Express + Passport mental model

The usual stack:

```ts
import express from "express";
import { db } from "./db";

const app = express();

app.get("/api/me", (req, res) => {
  if (!req.user) return res.status(401).json({ error: "unauthorized" });
  res.json(req.user);
});

app.get("/api/sessions", async (req, res) => {
  try {
    const rows = await db.query("SELECT ...", [req.user.id]);
    res.json(rows);
  } catch (e) {
    res.status(500).json({ error: String(e) });
  }
});
```

Fair version — millions of apps ship like this.

---

## 3 · WHAT BREAKS AT SCALE

| Pain | Express symptom | Production cost |
| --- | --- | --- |
| Hidden dependencies | `import { db }` in handlers | Untestable without global mocks |
| Untyped failures | `catch (e)` → 500 string | Wrong retries; on-call reads logs not types |
| Auth coupling | `req.user` magic | Forgotten middleware on new routes |
| Composition | `app.use` order silent | CORS/auth ordering bugs |
| No resource scope | Pool not tied to lifetime | Leaks under load |

---

## 4 · FILE-BY-FILE WALKTHROUGH

### 4.1 `db.ts`

**Job:** SQLite for BetterAuth + Effect SQL for app queries.

**Effect:** `db` (sync Bun) for BetterAuth; `SqlLive = SqliteClient.layer(...)` for handlers.

**Why:** Library at boundary; app queries in `R`. Tests fake `SqlLive` without touching BetterAuth.

### 4.2 `auth.ts`

**Job:** BetterAuth config (email/password, GitHub OAuth).

**Why:** Domain handlers never import `auth` — they use `CurrentUser` from middleware.

### 4.3 `middleware/AuthMiddleware.ts`

**Job:** Protected routes require session; provides `CurrentUser`.

**Effect:** `HttpApiMiddleware` + `Context.Tag` — see [Contrast 03](./contrasts/03-hidden-dependencies.md).

▶ Watch: `lessons/hidden-dependencies`

### 4.4 `middleware/Auth.ts`

**Job:** Validate cookie via BetterAuth; implement `AuthMiddlewareLive`.

**Why:** Tests swap auth layer — no `jest.mock("better-auth")`.

### 4.5 `middleware/BetterAuthApp.ts`

**Job:** Mount `/api/auth/*`.

**Effect:** `HttpApiBuilder.Router.use` — same as Vlieger `AppLive` composition.

### 4.6 `Api.ts`

**Job:** Routes, schemas, `DatabaseError` in types.

**Why:** [Contrast 02](./contrasts/02-untyped-errors.md) — failures in `E`, not `any`.

### 4.7 `ApiLive.ts`

**Job:** Implement handlers with `Effect.fn`, `yield* CurrentUser`, `yield* SqlClient`.

**Why:** No globals; SQL errors map to `DatabaseError`; tracing names on spans.

### 4.8 `main.ts`

**Job:** Composition root — merge Sql, Api, BetterAuth, CORS, Bun server.

**Why:** One graph; `Effect.runFork` only at edge.

---

## 5 · MODIFY IT

1. Fake `AuthMiddlewareLive` in a test — call `/api/me` handler without HTTP.
2. Break `SqlLive` in a test — confirm `DatabaseError`, not generic 500.
3. List every `yield*` in protected handlers — that is the `R` channel.

---

## 6 · COMMON MISTAKES

- `auth.api.getSession` in every handler instead of `CurrentUser`
- `Effect.runPromise` inside handlers
- One untyped catch for auth + DB failures
- Forgetting `Layer.provide(AuthMiddlewareLive)` on protected group

---

## 7 · TRADE-OFFS

HttpApi + layers add upfront types. Worth it for multi-route APIs with SQL and tests.

---

## 8 · WHEN NOT TO USE EFFECT HERE

Auth fully delegated to BaaS with no custom API — use their SDK.

---

## 9 · TINY EXERCISE

1. Run: `cd tools/better-auth-example && bun run dev`
2. Hit `/api/health` and `/api/me` (401 without cookie)
3. Sketch fake `AuthMiddlewareLive` like [`04-swap-test-layer`](../exercises/02-services-and-layers/04-swap-test-layer)

---

## Connect it

- **Contrasts:** [03](./contrasts/03-hidden-dependencies.md), [02](./contrasts/02-untyped-errors.md)
- **Modules:** [02](./02-services-and-layers.md), [07](./07-level5-vercel-grade.md)
- **Case study:** [CASE-STUDIES §4](./CASE-STUDIES.md)
