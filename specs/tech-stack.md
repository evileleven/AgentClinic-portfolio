# Tech Stack

AgentClinic is a server-side TypeScript application. All rendering happens on the server; the browser receives plain HTML that works well and looks good.

## Core

| Layer | Choice | Rationale |
|---|---|---|
| Language | TypeScript | Type safety end-to-end; satisfies Mary's requirement |
| Runtime | Node.js | Stable, well-supported, vast ecosystem |
| Server framework | **Hono** | Lightweight, TypeScript-first, fast, excellent DX; routes and middleware feel natural |
| Templating | Hono JSX (server-side) | JSX without React overhead; components are just functions |
| CSS | Pico CSS + project CSS custom properties | Base styles for semantic HTML without a CSS build step |

## Recommended: Hono

[Hono](https://hono.dev) is chosen over Express/Fastify because:

- First-class TypeScript with zero config
- Built-in JSX renderer for server-side HTML
- Middleware model is simple and composable
- Runs on Node, Deno, Bun, and edge runtimes without changes

## Data

- **SQLite** (via `better-sqlite3`) for local development and early production — simple, embedded, no infrastructure
- Migrations via plain SQL files; no ORM to start

## Responsive Layouts

Use Pico CSS with semantic Hono JSX. Install `@picocss/pico` as a runtime dependency, serve its prebuilt stylesheet locally, and link it before the project stylesheet in the shared layout.

Use the shared viewport declaration and mobile-first project CSS for overrides. Prefer fluid spacing, wrapping text and controls, and flexible layouts. Add breakpoints where content needs them. Avoid page-wide horizontal scrolling.

## Testing

- Use **Vitest** for automated validation before merging. Run `npm test` to compile the TypeScript project and run the full suite once with `vitest run`.

## Tooling

- `tsx` for development (run TypeScript directly, no build step needed)
- `tsc` for production builds
- `prettier` for formatting

## What We Are Not Using

- No React, Vue, or Svelte — server-side rendering keeps the stack simple
- No ORM — SQL is sufficient at this scale
- No Docker — not yet; that's a later phase concern
