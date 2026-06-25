import { Effect, Layer } from "effect"
import { HttpApiBuilder } from "@effect/platform"
import { SqlClient } from "@effect/sql"
import { Api, DatabaseError, SessionInfo, User } from "./Api.ts"
import { AuthMiddlewareLive, CurrentUser } from "./middleware/Auth.ts"

// Implementation of public endpoints
const PublicGroupLive = HttpApiBuilder.group(Api, "public", (handlers) =>
  handlers.handle("health", () => Effect.succeed({ status: "ok" }))
)

// Implementation of protected endpoints using Effect.fn for tracing
const ProtectedGroupLive = HttpApiBuilder.group(Api, "protected", (handlers) =>
  handlers
    .handle(
      "me",
      Effect.fn("ProtectedGroup.me")(function* () {
        const user = yield* CurrentUser
        return new User({
          id: user.id,
          email: user.email,
          name: user.name,
          image: user.image ?? null,
          createdAt: user.createdAt,
          updatedAt: user.updatedAt
        })
      })
    )
    .handle(
      "sessions",
      Effect.fn("ProtectedGroup.sessions")(function* () {
        const user = yield* CurrentUser
        const sql = yield* SqlClient.SqlClient

        // Query BetterAuth's session table using Effect SQL
        const rows = yield* sql<{
          id: string
          expiresAt: Date
          ipAddress: string | null
          userAgent: string | null
        }>`
          SELECT id, expiresAt, ipAddress, userAgent
          FROM session
          WHERE userId = ${user.id}
          ORDER BY expiresAt DESC
        `.pipe(
          // Map SqlError to our domain error
          Effect.mapError(
            (error) => new DatabaseError({ message: `Failed to fetch sessions: ${error.message}` })
          )
        )

        return rows.map(
          (row) =>
            new SessionInfo({
              id: row.id,
              expiresAt: row.expiresAt,
              ipAddress: row.ipAddress,
              userAgent: row.userAgent
            })
        )
      })
    )
).pipe(Layer.provide(AuthMiddlewareLive))

// Combined API layer
export const ApiLive = Layer.provide(HttpApiBuilder.api(Api), [
  PublicGroupLive,
  ProtectedGroupLive
])
