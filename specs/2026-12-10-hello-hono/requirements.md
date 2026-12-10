# Hello Hono Requirements

## Context and Purpose

Hello Hono is Phase 1 of `specs/roadmap.md`. It gives AgentClinic a runnable TypeScript web server and a single route that can be demonstrated locally. The implementation follows the Node.js, Hono, tsx, and tsc choices in `specs/tech-stack.md`.

## Scope

- Define `npm run dev` in `package.json` to start the Hono server using `tsx`.
- Define `npm run build` in `package.json` to compile the TypeScript project using `tsc`.
- Implement a single `GET /` route that returns HTTP 200 with the plain-text body `AgentClinic is open for business`.
- Return the message byte for byte, with no trailing period or newline, HTML, JSON formatting, or additional text.

Shared layouts, CSS, database setup, and additional endpoints are outside this phase.
