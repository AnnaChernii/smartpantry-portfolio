# Portfolio demo deployment

Use one Render Web Service for the Express API and built frontend, with a separate Neon PostgreSQL database. The browser uses `/api` on the same origin; refresh cookies remain HttpOnly, Secure and SameSite=Strict in production.

## Render settings

- Runtime: Node (Bun is available in this runtime).
- Branch: `main`.
- Root Directory: leave empty.
- Region: match the Neon region where possible.
- Compute: Free for the portfolio demo.
- Build Command:

  ```sh
  cd frontend && npm ci --include=dev && npm run build && cd ../backend && bun install --frozen-lockfile
  ```

- Start Command: `bun backend/src/app.ts`.
- Health Check Path: `/api/health`.

`--include=dev` is needed for the frontend build tools when `NODE_ENV=production` is set.

## Environment variables

Set these in Render, never in committed files:

| Variable | Value |
| --- | --- |
| `NODE_ENV` | `production` |
| `NODE_VERSION` | `24.22.3` |
| `BUN_VERSION` | `1.3.14` |
| `VITE_API_URL` | `/api` |
| `DATABASE_URL` | Private PostgreSQL connection string from Neon |
| `JWT_ACCESS_TOKEN_SECRET` | New random secret for this deployment |
| `JWT_REFRESH_TOKEN_SECRET` | Another independent random secret |

Render supplies `PORT`; the server binds to `0.0.0.0`. `PG_*` and `FRONTEND_ORIGIN` are not needed for this same-origin deployment. Cloud database connections always verify TLS certificates. No local `.env`, database dump or existing user data is uploaded.

The current startup uses `database.sync()` to create missing tables, without `force` or `alter`. Versioned migrations remain future work; do not treat sync as a schema migration strategy for existing data.

## Verification

Before publishing code, run frontend lint/build, then `bun run typecheck` and `bun run test` in `backend/`. The deployment tests require a built frontend and use mocked database methods; they do not prove a real cloud database connection.

After deploying, check `/api/health`, registration, login, reload/session restoration, logout, and the complete product → shopping list → purchased → inventory workflow. Use clearly marked demo records and verify that a second account cannot read or change the first account's household or lists.

Shared catalog products can be created and searched by authenticated users. Global product edits/deletes, manual warning changes and store management are not exposed without an administrative authorization model. A linked shopping list can only be transferred to its own inventory by a household member; independent lists require ownership.

This is an educational demo. Authentication rate limiting, broader automated database tests and versioned migrations remain pending. Review these before inviting broad public use. Free hosting has usage limits and may sleep when idle; see [Render Free](https://render.com/docs/free) and [Neon pricing](https://neon.com/pricing).
