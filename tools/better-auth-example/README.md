# Effect + Better Auth

A full-stack authentication example using [Effect](https://effect.website/) for the server and [Better Auth](https://www.better-auth.com/) for authentication, with a React client.

## Features

- Email/password authentication
- GitHub OAuth (optional)
- Session management with cookies
- SQLite database (via `@effect/sql-sqlite-bun`)
- Effect HTTP API with CORS support
- React client with Tailwind CSS

## Quick Start

```bash
# Install dependencies
bun install

# Create .env file
cp .env.example .env
# Edit .env and set BETTER_AUTH_SECRET (generate with: openssl rand -base64 32)

# Run development server (starts both server and client)
bun run dev
```

- **Client:** http://localhost:5173
- **Server:** http://localhost:4000

## Project Structure

```
src/
├── client/              # React frontend
│   ├── App.tsx          # Main app with auth state
│   ├── auth.ts          # Better Auth client
│   └── components/      # Login, Signup, Dashboard
│
└── server/              # Effect backend
    ├── main.ts          # Server entry point
    ├── auth.ts          # Better Auth configuration
    ├── db.ts            # SQLite database setup
    ├── Api.ts           # Effect HTTP API definition
    ├── ApiLive.ts       # API implementation
    └── middleware/
        ├── BetterAuthApp.ts    # Better Auth integration
        └── AuthMiddleware.ts   # Auth middleware for protected routes
```

## API Endpoints

| Endpoint | Description |
|----------|-------------|
| `GET /api/health` | Health check |
| `GET /api/me` | Get current user (requires auth) |
| `GET /api/sessions` | List user sessions (requires auth) |
| `/api/auth/*` | Better Auth endpoints |

## Scripts

```bash
bun run dev        # Start dev server (client + server)
bun run dev:server # Start server only
bun run dev:client # Start client only (Vite)
bun run test       # Run tests
bun run typecheck  # Type check
```

## Configuration

Copy `.env.example` to `.env` and configure:

```bash
# Required: Auth secret (min 32 chars)
BETTER_AUTH_SECRET=your-secret-here

# Optional: GitHub OAuth
GITHUB_CLIENT_ID=your-client-id
GITHUB_CLIENT_SECRET=your-client-secret
```

## Tech Stack

- **Runtime:** [Bun](https://bun.sh/)
- **Server:** [Effect](https://effect.website/) + `@effect/platform-bun`
- **Auth:** [Better Auth](https://www.better-auth.com/)
- **Database:** SQLite via `@effect/sql-sqlite-bun`
- **Client:** React 19 + Vite + Tailwind CSS
