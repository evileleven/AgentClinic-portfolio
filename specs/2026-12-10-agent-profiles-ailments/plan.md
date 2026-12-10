# Agent Profiles and Ailments Plan

Complete and verify each group before starting dependent work. Keep the existing Hello Hono tests passing throughout.

## 1. Shared layout and navigation

- **Objective.** Extend the existing shared layout so visitors can navigate the Phase 2 pages.
- **Dependencies.** Hello Hono layout, components, and stylesheet.
- **Tasks.** Reuse `Layout`, `Header`, `Main`, and `Footer`. Add Home, Agents, and Ailments links and keep navigation usable on narrow screens. Use temporary routed views for the new destinations if needed to verify navigation before their content is implemented.
- **Tasks.** Install `@picocss/pico`, serve its prebuilt stylesheet locally, and link it before the project stylesheet. Review existing styles for conflicts with Pico.
- **Deliverables.** Shared responsive navigation, consistent page structure, and locally served Pico and project stylesheets.
- **Independent check.** Verify that both stylesheets load in order, the home page still renders, and the navigation links are visible, keyboard reachable, and routed to their intended destinations.

## 2. SQLite migrations and demo data

- **Objective.** Establish a repeatable data layer for agents, ailments, and their relationships.
- **Dependencies.** The approved SQLite driver and existing TypeScript build.
- **Tasks.** Declare `better-sqlite3` and its TypeScript declarations. Add a database connection with foreign keys enabled. Add numbered SQL migrations and record which migrations have run. Create `agents`, `ailments`, and `agent_ailments`, with a composite primary key on the association table. Add a migration command and a separate repeatable seed command. Include fictional examples of an agent with zero ailments, an agent with multiple ailments, and an ailment shared by multiple agents.
- **Deliverables.** Database connection, migrations, seed data, and documented local commands.
- **Independent check.** Initialize a fresh temporary database. Repeat migrations and seeding, then verify that row counts and relationships stay consistent and invalid links are rejected.

## 3. Agent list and profiles

- **Objective.** Let visitors browse agents and open an individual profile.
- **Dependencies.** Groups 1 and 2.
- **Tasks.** Build `/agents` and `/agents/:id` in the shared layout. Sort the list by name, render the approved profile fields, and derive the displayed complaints from linked ailments. Handle empty data and malformed or unknown IDs.
- **Deliverables.** Agent list and profile pages with read-only ailment data.
- **Independent check.** Use seeded and empty test databases to verify list ordering, profile fields, zero and multiple ailments, and HTTP 404 responses.

## 4. Ailments catalog and profile links

- **Objective.** Let visitors browse ailments and move from a profile to the matching catalog entry.
- **Dependencies.** Groups 1–3.
- **Tasks.** Build `/ailments` with alphabetically ordered names and descriptions. Give each entry a stable fragment target and link to it from profiles. Add coverage for empty catalogs and complete the browser checks.
- **Deliverables.** Ailments catalog, profile-to-catalog links, and validation results.
- **Independent check.** Confirm that each profile link reaches the corresponding catalog entry, a shared ailment appears on both relevant profiles, and the empty catalog renders a clear message.
