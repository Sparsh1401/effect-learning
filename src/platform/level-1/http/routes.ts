import * as http from "node:http";
import { Effect } from "effect";
import { DeploymentId, ProjectId } from "../domain/deployment.js";
import {
  type DeploymentNotFound,
  type InvalidTransition,
  type ProjectNotFound,
} from "../domain/errors.js";
import type { DeploymentService } from "../services/deployment-service.js";

interface Reply {
  readonly status: number;
  readonly body: unknown;
}

// Errors that can reach the HTTP layer and get mapped to status codes.
type RouteError = ProjectNotFound | DeploymentNotFound | InvalidTransition;

const readBody = (req: http.IncomingMessage): Promise<string> =>
  new Promise((resolve, reject) => {
    let data = "";
    req.on("data", (c) => (data += c));
    req.on("end", () => resolve(data));
    // Without this, a client disconnect emits an unhandled 'error' event (crashes
    // the process) and the Promise would hang forever. Reject so callers can handle it.
    req.on("error", reject);
  });

const parseName = (raw: string): string => {
  try {
    const j = JSON.parse(raw) as { name?: unknown };
    return typeof j?.name === "string" ? j.name : "untitled";
  } catch {
    return "untitled";
  }
};

/**
 * Build a request handler as an Effect<Reply>. Tagged domain errors are mapped to HTTP
 * status codes here — the single place that knows about HTTP. Any defect becomes a 500.
 */
const route = (
  service: DeploymentService,
  method: string,
  path: string,
  rawBody: string,
): Effect.Effect<Reply> => {
  // Annotate the union so catchTags can narrow each handler argument.
  const handler: Effect.Effect<Reply, RouteError> = (() => {
    if (method === "POST" && path === "/projects") {
      return service
        .createProject(parseName(rawBody))
        .pipe(Effect.map((p): Reply => ({ status: 201, body: p })));
    }
    const depMatch = path.match(/^\/projects\/([^/]+)\/deployments$/);
    if (method === "POST" && depMatch) {
      return service
        .createDeployment(ProjectId(depMatch[1]!))
        .pipe(Effect.map((d): Reply => ({ status: 202, body: d })));
    }
    const getMatch = path.match(/^\/deployments\/([^/]+)$/);
    if (method === "GET" && getMatch) {
      return service
        .getDeployment(DeploymentId(getMatch[1]!))
        .pipe(Effect.map((d): Reply => ({ status: 200, body: d })));
    }
    return Effect.succeed<Reply>({ status: 404, body: { error: "not found" } });
  })();

  return handler.pipe(
    // Map to a *curated* public body. Do NOT spread the error instance (`...e`): a
    // Data.TaggedError also carries Error fields (message/stack) and any internal
    // state, which would leak to the client (OWASP information disclosure). Select
    // only the fields that are safe and useful to the caller.
    Effect.catchTags({
      ProjectNotFound: (e) =>
        Effect.succeed<Reply>({
          status: 404,
          body: { error: e._tag, projectId: e.projectId },
        }),
      DeploymentNotFound: (e) =>
        Effect.succeed<Reply>({
          status: 404,
          body: { error: e._tag, deploymentId: e.deploymentId },
        }),
      InvalidTransition: (e) =>
        Effect.succeed<Reply>({
          status: 409,
          body: { error: e._tag, from: e.from, to: e.to },
        }),
    }),
    // Defensive: never let an unexpected failure crash the server.
    Effect.catchAll(() =>
      Effect.succeed<Reply>({ status: 500, body: { error: "internal" } }),
    ),
  );
};

export const makeServer = (
  service: DeploymentService,
  run: <A>(effect: Effect.Effect<A>) => Promise<A>,
): http.Server =>
  http.createServer((req, res) => {
    void (async () => {
      const rawBody = req.method === "POST" ? await readBody(req) : "";
      const reply = await run(
        route(service, req.method ?? "GET", req.url ?? "/", rawBody),
      );
      res.writeHead(reply.status, { "content-type": "application/json" });
      res.end(JSON.stringify(reply.body, null, 2));
    })();
  });
