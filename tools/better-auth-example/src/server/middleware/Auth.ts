import { Effect, Layer, Redacted } from "effect"
import { auth } from "../auth.ts"
import { AuthMiddleware, CurrentUser } from "./AuthMiddleware.ts"

// Re-export types for convenience
export { AuthMiddleware, CurrentUser, type AuthUser } from "./AuthMiddleware.ts"

// Implementation layer for the auth middleware (uses BetterAuth)
export const AuthMiddlewareLive = Layer.succeed(
  AuthMiddleware,
  AuthMiddleware.of({
    cookie: (token) =>
      Effect.promise(async () => {
        const session = await auth.api.getSession({
          headers: new Headers({
            cookie: `better-auth.session_token=${Redacted.value(token)}`
          })
        })

        if (!session) {
          throw new Error("No active session")
        }

        return session.user
      })
  })
)
