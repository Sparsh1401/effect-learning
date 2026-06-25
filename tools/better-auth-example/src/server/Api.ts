import { Schema } from "effect"
import { HttpApi, HttpApiEndpoint, HttpApiGroup, HttpApiSchema } from "@effect/platform"
import { AuthMiddleware } from "./middleware/AuthMiddleware.ts"

// User schema for API responses
export class User extends Schema.Class<User>("User")({
  id: Schema.String,
  email: Schema.String,
  name: Schema.NullOr(Schema.String),
  image: Schema.NullOr(Schema.String),
  createdAt: Schema.Date,
  updatedAt: Schema.Date
}) {}

// Session schema (from BetterAuth's session table)
export class SessionInfo extends Schema.Class<SessionInfo>("SessionInfo")({
  id: Schema.String,
  expiresAt: Schema.Date,
  ipAddress: Schema.NullOr(Schema.String),
  userAgent: Schema.NullOr(Schema.String)
}) {}

// Domain error for database failures
export class DatabaseError extends Schema.TaggedError<DatabaseError>()(
  "DatabaseError",
  { message: Schema.String },
  HttpApiSchema.annotations({ status: 500 })
) {}

// Public endpoints (no authentication required)
export class PublicGroup extends HttpApiGroup.make("public")
  .add(
    HttpApiEndpoint.get("health", "/health").addSuccess(
      Schema.Struct({ status: Schema.String })
    )
  )
  .prefix("/api")
{}

// Protected endpoints (authentication required)
export class ProtectedGroup extends HttpApiGroup.make("protected")
  .add(HttpApiEndpoint.get("me", "/me").addSuccess(User))
  .add(
    HttpApiEndpoint.get("sessions", "/sessions")
      .addSuccess(Schema.Array(SessionInfo))
      .addError(DatabaseError)
  )
  .middleware(AuthMiddleware)
  .prefix("/api")
{}

// Main API definition
export class Api extends HttpApi.make("Api")
  .add(PublicGroup)
  .add(ProtectedGroup)
{}
