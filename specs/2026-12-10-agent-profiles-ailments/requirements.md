# Agent Profiles and Ailments Requirements

## Purpose and scope

Phase 2 gives AgentClinic a read-only browser flow for exploring fictional agents and their ailments. A visitor can browse the agent list, open a profile, and follow a linked ailment to its catalog entry. Follow the project mission, technology stack, and Phase 2 roadmap.

## Shared layout

- Reuse the existing `Layout`, `Header`, `Main`, and `Footer` components and shared CSS.
- Serve Pico CSS locally and load it before the project stylesheet in the shared layout. Use Pico for base styling of semantic HTML and project CSS for layout and branding overrides.
- Provide navigation to Home, Agents, and Ailments in the shared layout. Keep content readable and controls accessible by keyboard at mobile, tablet, and desktop widths.
- Preserve the existing Hello Hono home page and stylesheet behavior.

## Agents and ailments

- `/agents` lists agents alphabetically by name and shows each agent's name, model type, and current status. The name links to the profile. Show a clear empty state when there are no agents.
- `/agents/:id` shows the agent's name, model type, current status, and linked ailments. Presenting complaints come from the linked ailments, with no separate complaints field. Show a clear empty state for an agent with no ailments. Return HTTP 404 for malformed or unknown profile IDs.
- Each ailment has an internal ID, a name, and a short description. `/ailments` lists ailments alphabetically by name and displays their descriptions. Profile links go directly to matching entries in the catalog. Show a clear empty state when the catalog is empty.
- Agents and ailments have a many-to-many relationship. An agent may have zero or multiple ailments, and an ailment may be linked to multiple agents. Assignments are read-only in this phase.

## Data and technology

Use the existing Node.js, TypeScript, Hono, Hono JSX, and Vitest setup, with Pico CSS and shared plain CSS overrides. Use SQLite through `better-sqlite3`, as specified in the tech stack. Use numbered SQL migrations and a separate repeatable seed command with fictional records.

Therapies, booking, staff management, editing forms, and authentication belong to later work.
