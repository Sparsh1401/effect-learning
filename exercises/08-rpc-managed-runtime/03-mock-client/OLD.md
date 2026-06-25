# OLD.md — Mock client before using Effect

Read this before `exercise.ts`. This exercise is about client use-cases that depend on a
**`DeploymentClient` tag**, not on server handlers — so tests provide a fake client.

## 1. The problem

`deploymentStatusSummary(id)` should call the RPC client and format a status string. Client logic
must not import server implementations.

The questions a caller must know are:

- Which service does the use-case need?
- Can tests swap a fake without starting a server?
- Is the requirement visible in the type?

Default TypeScript imports the real client module everywhere.

## 2. Default TypeScript solution

This is the normal version most teams write first:

```ts
import { getDeploymentFromServer } from "./server-handlers";

function deploymentStatusSummary(id: string): string {
  // BUG: hard-coded placeholder, but real code would import server directly.
  void getDeploymentFromServer;
  return "unknown";
}

console.log(deploymentStatusSummary("dep_1"));
```

Expected output:

```text
unknown
```

Tests either spin up the server or monkey-patch the import.

## 3. What breaks

The starter always returns `"unknown"` and never reads `DeploymentClient`:

```ts
export const deploymentStatusSummary = (
  _id: string,
): Effect.Effect<string, never, DeploymentClient> =>
  // TODO: call DeploymentClient.getDeployment.
  Effect.succeed("unknown");
```

Two production facts are hidden:

- **Hidden dependency:** `R` lists `DeploymentClient`, but the body ignores it.
- **Untestable boundary:** without `Context.Tag`, fakes require module mocks.

The type promises a client requirement the implementation does not use.

## 4. Thunk solution by hand

Before Effect, pass the client as an explicit environment argument:

```ts
interface Deployment {
  readonly id: string;
  readonly status: string;
}

interface DeploymentClient {
  readonly getDeployment: (id: string) => Deployment;
}

const deploymentStatusSummaryOld =
  (id: string) =>
  (client: DeploymentClient): string => {
    const dep = client.getDeployment(id);
    return dep.status;
  };

const fake: DeploymentClient = {
  getDeployment: (id) => ({ id, status: "READY" }),
};

console.log(deploymentStatusSummaryOld("dep_1")(fake));
```

Expected output:

```text
READY
```

Dependency injection as a thunk — same idea as module 02 ports/adapters at the RPC boundary.

## 5. How this maps to Effect

Effect moves the environment argument into `R`:

| Hand-written client param | Real Effect |
| --- | --- |
| `(client) => string` | `Effect.Effect<string, never, DeploymentClient>` |
| `client.getDeployment(id)` | `yield* DeploymentClient` then `yield* client.getDeployment(id)` |
| fake in test | `Effect.provideService(DeploymentClient, fake)` |

Your exercise:

```ts
export class DeploymentClient extends Context.Tag("rpc/DeploymentClient")<
  DeploymentClient,
  { readonly getDeployment: (id: string) => Effect.Effect<Deployment> }
>() {}

export const deploymentStatusSummary = (
  id: string,
): Effect.Effect<string, never, DeploymentClient> =>
  Effect.gen(function* () {
    const client = yield* DeploymentClient;
    const dep = yield* client.getDeployment(id);
    return dep.status; // or format summary from status
  });
```

Read the client from context, call it, return a string derived from the deployment.

## 6. Trade-off

Passing `client` as a function parameter is fine for one use-case.

`Context.Tag` scales when many effects need the same RPC client and layers compose at the app edge.

## 7. When plain TypeScript is enough

A script that calls one fetch URL once can inline the HTTP call. Tags matter when client logic is
shared across routes, tests, and transports.

## 8. Nearest contrast

Hidden dependencies vs explicit requirements —
[03-hidden-dependencies](../../../course/contrasts/03-hidden-dependencies.md). Chapter:
[08 · Bonus — Effect RPC + ManagedRuntime](../../../course/08-bonus-rpc-managed-runtime.md)
§3 (Client depends only on the contract).

## 9. Now do the exercise

Open `exercise.ts`. Implement `deploymentStatusSummary` by reading `DeploymentClient` from context
and calling `getDeployment`. Tests provide a fake client — never import server handlers into this
file.
