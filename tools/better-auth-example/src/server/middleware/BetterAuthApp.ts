import { HttpApiBuilder, HttpApp } from "@effect/platform"
import { auth } from "../auth.ts"

/** BetterAuth wrapped as an Effect HttpApp. */
export const BetterAuthApp = HttpApp.fromWebHandler(auth.handler)

/** Layer that mounts BetterAuth at /api/auth on the HttpApiBuilder Router. */
export const BetterAuthRouterLive = HttpApiBuilder.Router.use((router) =>
  router.mountApp("/api/auth", BetterAuthApp, { includePrefix: true })
)
