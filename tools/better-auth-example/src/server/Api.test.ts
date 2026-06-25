import {
  Cookies,
  HttpApiBuilder,
  HttpApiClient,
  HttpApp,
  HttpClient
} from "@effect/platform"
import { NodeHttpServer } from "@effect/platform-node"
import { assert, describe, it } from "@effect/vitest"
import { Effect, Layer, Ref } from "effect"
import { Api, DatabaseError, SessionInfo, User } from "./Api.ts"
import { AuthMiddleware, CurrentUser } from "./middleware/AuthMiddleware.ts"

// Test user fixture
const testUser = {
  id: "test-user-id",
  email: "test@example.com",
  name: "Test User",
  image: null,
  createdAt: new Date("2024-01-01"),
  updatedAt: new Date("2024-01-01"),
  emailVerified: true
}

// Mock auth middleware that provides a test user
const MockAuthMiddlewareLive = Layer.succeed(
  AuthMiddleware,
  AuthMiddleware.of({
    cookie: (_token) => Effect.succeed(testUser)
  })
)


// Public API layer (no auth required for health check)
const PublicGroupLive = HttpApiBuilder.group(Api, "public", (handlers) =>
  handlers.handle("health", () => Effect.succeed({ status: "ok" }))
)

// Protected API layer with mock auth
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
        // Return mock sessions for testing
        return [
          new SessionInfo({
            id: "session-1",
            expiresAt: new Date("2025-01-01"),
            ipAddress: "127.0.0.1",
            userAgent: "Test Agent"
          }),
          new SessionInfo({
            id: "session-2",
            expiresAt: new Date("2025-06-01"),
            ipAddress: "192.168.1.1",
            userAgent: "Mobile App"
          })
        ]
      })
    )
).pipe(Layer.provide(MockAuthMiddlewareLive))

// Test API layer
const TestApiLive = Layer.provide(HttpApiBuilder.api(Api), [
  PublicGroupLive,
  ProtectedGroupLive
])

// Full test HTTP layer using Node for vitest compatibility
const HttpLive = HttpApiBuilder.serve().pipe(
  Layer.provide(TestApiLive),
  Layer.provideMerge(NodeHttpServer.layerTest)
)

describe("HttpApi", () => {
  describe("public endpoints", () => {
    it.effect("health check returns ok", () =>
      Effect.gen(function* () {
        const client = yield* HttpApiClient.make(Api)
        const result = yield* client.public.health()
        assert.deepStrictEqual(result, { status: "ok" })
      }).pipe(Effect.provide(HttpLive))
    )

    it.effect("health check returns correct structure", () =>
      Effect.gen(function* () {
        const client = yield* HttpApiClient.make(Api)
        const result = yield* client.public.health()
        assert.hasAllKeys(result, ["status"])
        assert.strictEqual(typeof result.status, "string")
      }).pipe(Effect.provide(HttpLive))
    )
  })

  describe("protected endpoints", () => {
    it.effect("me returns current user with all fields", () =>
      Effect.gen(function* () {
        const ref = yield* Ref.make(
          Cookies.empty.pipe(Cookies.unsafeSet("better-auth.session_token", "test-token"))
        )
        const client = yield* HttpApiClient.makeWith(Api, {
          httpClient: HttpClient.withCookiesRef(yield* HttpClient.HttpClient, ref)
        })

        const result = yield* client.protected.me()

        assert.strictEqual(result.id, "test-user-id")
        assert.strictEqual(result.email, "test@example.com")
        assert.strictEqual(result.name, "Test User")
        assert.isNull(result.image)
        assert.instanceOf(result.createdAt, Date)
        assert.instanceOf(result.updatedAt, Date)
      }).pipe(Effect.provide(HttpLive))
    )

    it.effect("me returns User class instance", () =>
      Effect.gen(function* () {
        const ref = yield* Ref.make(
          Cookies.empty.pipe(Cookies.unsafeSet("better-auth.session_token", "test-token"))
        )
        const client = yield* HttpApiClient.makeWith(Api, {
          httpClient: HttpClient.withCookiesRef(yield* HttpClient.HttpClient, ref)
        })

        const result = yield* client.protected.me()
        assert.instanceOf(result, User)
      }).pipe(Effect.provide(HttpLive))
    )

    it.effect("sessions returns multiple sessions", () =>
      Effect.gen(function* () {
        const ref = yield* Ref.make(
          Cookies.empty.pipe(Cookies.unsafeSet("better-auth.session_token", "test-token"))
        )
        const client = yield* HttpApiClient.makeWith(Api, {
          httpClient: HttpClient.withCookiesRef(yield* HttpClient.HttpClient, ref)
        })

        const result = yield* client.protected.sessions()

        assert.strictEqual(result.length, 2)
      }).pipe(Effect.provide(HttpLive))
    )

    it.effect("sessions returns SessionInfo instances with correct data", () =>
      Effect.gen(function* () {
        const ref = yield* Ref.make(
          Cookies.empty.pipe(Cookies.unsafeSet("better-auth.session_token", "test-token"))
        )
        const client = yield* HttpApiClient.makeWith(Api, {
          httpClient: HttpClient.withCookiesRef(yield* HttpClient.HttpClient, ref)
        })

        const result = yield* client.protected.sessions()

        const session1 = result[0]!
        assert.instanceOf(session1, SessionInfo)
        assert.strictEqual(session1.id, "session-1")
        assert.strictEqual(session1.ipAddress, "127.0.0.1")
        assert.strictEqual(session1.userAgent, "Test Agent")
        assert.instanceOf(session1.expiresAt, Date)

        const session2 = result[1]!
        assert.strictEqual(session2.id, "session-2")
        assert.strictEqual(session2.ipAddress, "192.168.1.1")
        assert.strictEqual(session2.userAgent, "Mobile App")
      }).pipe(Effect.provide(HttpLive))
    )
  })

  describe("Schema classes", () => {
    it("User schema validates correctly", () => {
      const user = new User({
        id: "123",
        email: "user@example.com",
        name: "John Doe",
        image: "https://example.com/avatar.png",
        createdAt: new Date(),
        updatedAt: new Date()
      })
      assert.strictEqual(user.id, "123")
      assert.strictEqual(user.email, "user@example.com")
    })

    it("User schema allows null name and image", () => {
      const user = new User({
        id: "123",
        email: "user@example.com",
        name: null,
        image: null,
        createdAt: new Date(),
        updatedAt: new Date()
      })
      assert.isNull(user.name)
      assert.isNull(user.image)
    })

    it("SessionInfo schema validates correctly", () => {
      const session = new SessionInfo({
        id: "sess-123",
        expiresAt: new Date("2025-12-31"),
        ipAddress: "10.0.0.1",
        userAgent: "Chrome/120"
      })
      assert.strictEqual(session.id, "sess-123")
      assert.strictEqual(session.ipAddress, "10.0.0.1")
    })

    it("DatabaseError is a tagged error", () => {
      const error = new DatabaseError({ message: "Connection failed" })
      assert.strictEqual(error._tag, "DatabaseError")
      assert.strictEqual(error.message, "Connection failed")
    })
  })

  describe("BetterAuth integration pattern", () => {
    // Mock web handler that simulates BetterAuth's behavior
    const mockAuthHandler = async (request: Request): Promise<Response> => {
      const url = new URL(request.url)

      if (url.pathname === "/api/auth/get-session") {
        return new Response(JSON.stringify(null), {
          status: 200,
          headers: { "content-type": "application/json" }
        })
      }

      if (url.pathname === "/api/auth/sign-in/email") {
        return new Response(JSON.stringify({ user: { id: "123", email: "test@test.com" } }), {
          status: 200,
          headers: { "content-type": "application/json" }
        })
      }

      return new Response("Not Found", { status: 404 })
    }

    // Use the official HttpApp.fromWebHandler
    const MockAuthApp = HttpApp.fromWebHandler(mockAuthHandler)

    // Layer that mounts the mock auth app
    const MockAuthRouterLive = HttpApiBuilder.Router.use((router) =>
      Effect.gen(function* () {
        yield* router.mountApp("/api/auth", MockAuthApp, { includePrefix: true })
      })
    )

    // Test layer with mock auth mounted
    const HttpLiveWithAuth = HttpApiBuilder.serve().pipe(
      Layer.provide(MockAuthRouterLive),
      Layer.provide(TestApiLive),
      Layer.provideMerge(NodeHttpServer.layerTest)
    )

    it.effect("mounted auth app handles get-session", () =>
      Effect.gen(function* () {
        const client = yield* HttpClient.HttpClient
        const response = yield* client.get("/api/auth/get-session")
        const body = yield* response.json

        assert.strictEqual(response.status, 200)
        assert.isNull(body)
      }).pipe(Effect.provide(HttpLiveWithAuth))
    )

    it.effect("mounted auth app handles sign-in", () =>
      Effect.gen(function* () {
        const client = yield* HttpClient.HttpClient
        const response = yield* client.post("/api/auth/sign-in/email")
        const body = yield* response.json

        assert.strictEqual(response.status, 200)
        assert.deepStrictEqual(body, { user: { id: "123", email: "test@test.com" } })
      }).pipe(Effect.provide(HttpLiveWithAuth))
    )

    it.effect("mounted auth app returns 404 for unknown routes", () =>
      Effect.gen(function* () {
        const client = yield* HttpClient.HttpClient
        const response = yield* client.get("/api/auth/unknown")

        assert.strictEqual(response.status, 404)
      }).pipe(Effect.provide(HttpLiveWithAuth))
    )

    it.effect("Effect API routes still work alongside mounted auth", () =>
      Effect.gen(function* () {
        const client = yield* HttpApiClient.make(Api)
        const result = yield* client.public.health()
        assert.deepStrictEqual(result, { status: "ok" })
      }).pipe(Effect.provide(HttpLiveWithAuth))
    )
  })
})
