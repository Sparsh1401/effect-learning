import { Context } from "effect"
import { HttpApiMiddleware, HttpApiSecurity } from "@effect/platform"

// User type that matches BetterAuth's session user
export interface AuthUser {
  id: string
  email: string
  name: string
  image?: string | null | undefined
  createdAt: Date
  updatedAt: Date
  emailVerified: boolean
}

// Service tag for the current authenticated user
export class CurrentUser extends Context.Tag("CurrentUser")<
  CurrentUser,
  AuthUser
>() {}

// Middleware that validates BetterAuth sessions
export class AuthMiddleware extends HttpApiMiddleware.Tag<AuthMiddleware>()(
  "AuthMiddleware",
  {
    provides: CurrentUser,
    security: {
      // BetterAuth uses cookies for session management
      cookie: HttpApiSecurity.apiKey({
        in: "cookie",
        key: "better-auth.session_token"
      })
    }
  }
) {}
