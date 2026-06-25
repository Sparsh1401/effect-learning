import { Effect, Layer } from "effect"
import { HttpApiBuilder, HttpMiddleware } from "@effect/platform"
import { BunHttpServer } from "@effect/platform-bun"
import { ApiLive } from "./ApiLive.ts"
import { SqlLive } from "./db.ts"
import { BetterAuthRouterLive } from "./middleware/BetterAuthApp.ts"

// ApiLive requires SqlClient, so provide SqlLive to it first
const ApiWithSql = Layer.provide(ApiLive, SqlLive)

// Main application layer using BunHttpServer
// BetterAuth is mounted at /api/auth via BetterAuthRouterLive
const HttpLive = HttpApiBuilder.serve(HttpMiddleware.logger).pipe(
  Layer.provide(HttpApiBuilder.middlewareCors({
    allowedOrigins: ["http://localhost:5173"],
    credentials: true
  })),
  Layer.provide(BetterAuthRouterLive),
  Layer.provide(ApiWithSql),
  Layer.provideMerge(BunHttpServer.layer({ port: 4000 }))
)

// Run the Effect server
Effect.runFork(
  Layer.launch(HttpLive).pipe(
    Effect.tap(() => Effect.log("Server running on http://localhost:4000")),
    Effect.tap(() => Effect.log("  - Effect API: /api/health, /api/me, /api/sessions")),
    Effect.tap(() => Effect.log("  - BetterAuth: /api/auth/*")),
    Effect.catchAllCause((cause) =>
      Effect.sync(() => {
        console.error("Server failed to start:")
        console.error(cause)
      })
    )
  )
)
