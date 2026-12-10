# Hello Hono Requirements

## Context and Purpose

Hello Hono is Phase 1 of `specs/roadmap.md`. It gives AgentClinic a runnable TypeScript web server and a single route that can be demonstrated locally. The implementation follows the Node.js, Hono, tsx, and tsc choices in `specs/tech-stack.md`.

## Scope

- Define `npm run dev` in `package.json` to start the Hono server using `tsx`.
- Define `npm run build` in `package.json` to compile the TypeScript project using `tsc`.
- Implement `GET /` to return HTTP 200 and a minimal server-rendered HTML home page.
- Set the document language to English and the browser tab title to `AgentClinic`. Show one visible `<h1>` with the exact text `AgentClinic is open for business`, without a trailing period.

- Compose the home page with a shared Hono JSX layout that imports each subcomponent from its own file. Define `Header` in `src/header.tsx`, `Main` in `src/main.tsx`, and `Footer` in `src/footer.tsx`.
- Load a plain CSS file on the server, serve it at `/style.css`, and link it in the document head.
- Use the shared viewport declaration and a responsive layout. The heading must wrap when needed, and the header, main content, and footer must remain accessible without page-wide horizontal scrolling.
- Validate `GET /` and `GET /style.css` with Vitest through `npm test`.

Database setup and additional application pages are outside this phase.
