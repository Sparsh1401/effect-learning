import { Effect, Fiber, Layer, Logger, LogLevel, ManagedRuntime } from "effect";
import {
  DeploymentService,
  Level1Live,
} from "./services/deployment-service.js";
import { makeServer } from "./http/routes.js";

const PORT = Number(process.env.PORT ?? 3000);

// A long-lived runtime holding the live layers. This is the Lucas-Barake pattern:
// build the runtime once, run effects against it, dispose on shutdown.
const runtime = ManagedRuntime.make(
  Layer.provide(Level1Live, Logger.minimumLogLevel(LogLevel.Info)),
);

const program = Effect.gen(function* () {
  const service = yield* DeploymentService;

  yield* Effect.acquireRelease(
    Effect.sync(() => {
      // Run each request against the *managed* runtime so the already-initialized
      // layer graph is reused. `Effect.runPromise` would bootstrap a brand-new
      // default runtime per request — wasteful and not how production Effect runs.
      const server = makeServer(service, (effect) =>
        runtime.runPromise(effect),
      );
      server.listen(PORT);
      return server;
    }).pipe(
      Effect.tap(() => Effect.log(`Vlieger (level 1) listening on :${PORT}`)),
    ),
    // NOTE (Level 1 scope): server.close() stops accepting new connections but does
    // not await in-flight requests. Production graceful shutdown would track active
    // connections (or use server.closeAllConnections() on Node 18.2+) before resolving.
    (server) => Effect.sync(() => server.close()),
  );

  // Keep the server alive until interrupted (Ctrl-C).
  yield* Effect.never;
});

const fiber = runtime.runFork(Effect.scoped(program));

// Graceful shutdown: interrupt the root fiber, then dispose the runtime.
const shutdown = () => {
  void Effect.runPromise(Fiber.interrupt(fiber)).finally(() =>
    runtime.dispose(),
  );
};
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
