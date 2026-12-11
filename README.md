# AgentClinic

AgentClinic is a TypeScript web app for booking fictional clinic appointments. Visitors browse agent profiles and ailment-based therapy recommendations, book a seeded time slot, and manage the resulting appointment from a staff dashboard.

The project demonstrates how Spec-Driven Development turns scope decisions into implementation tasks, review findings and verifiable acceptance criteria. Codex assisted development and review. The application itself uses conventional server-rendered forms and contains no embedded LLM assistant or autonomous agent runtime.

## Application preview

| Agent profile | Appointment booking | Staff dashboard |
| --- | --- | --- |
| ![Agent profile with linked ailments and a booking action](docs/screenshots/02-agent-profile.png) | ![Appointment form with a list of available UTC slots](docs/screenshots/04-booking.png) | ![Staff dashboard with counts and a confirmed appointment](docs/screenshots/06-staff-dashboard.png) |

More screens show the [home page](docs/screenshots/01-home.png), [therapy recommendations](docs/screenshots/03-therapy-catalog.png), [booking confirmation](docs/screenshots/05-booking-confirmation.png), and [mobile booking layout](docs/screenshots/07-mobile-layout.png).

## Features and stack

- Agent profiles, ailment catalog and recommendations linked to therapies.
- Appointment booking with UTC display, server-side relationship validation and transactional conflict prevention for both agents and therapists.
- Demo staff views for creating, editing and viewing records, maintaining therapy mappings and canceling appointments.
- Responsive shared navigation, keyboard focus, skip navigation and field-specific validation feedback.
- Numbered SQLite migrations and repeatable fictional seeds with stable fixture identities.

Node.js runs the TypeScript app and Hono HTTP server. Hono JSX renders pages with local Pico CSS and project overrides. SQLite runs through `better-sqlite3`. Vitest runs route, database and HTTP tests. `tsx` runs the development server and database commands, and `tsc` builds the app. Codex supported spec drafting, implementation, review and regression testing.

## Architecture

```mermaid
flowchart LR
  Browser --> Hono["Hono HTTP server"]
  Hono --> Routes["Catalog, booking and staff routes"]
  Routes --> UI["Server-rendered Hono JSX"]
  UI --> Browser
  Routes --> Booking["Scheduling and overlap checks"]
  Routes --> DB[(SQLite)]
  Booking --> DB
  Commands["Migrations and demo seeds"] --> DB
```

TypeScript shares types across the server and views, while embedded SQLite keeps setup small. Booking checks run on the server because a displayed slot can become stale or form values can be changed. The write transaction makes conflict checking and insertion atomic. Stable fixture keys keep reseeding independent of staff-assigned record IDs. Loopback binding supports local demos with the MVP's intentionally limited access model. [Architecture details](docs/architecture.md)

## Spec-driven development and review

```mermaid
flowchart LR
  Constitution --> Roadmap --> Feature["Feature specification"]
  Feature --> Requirements --> Plan["Implementation plan"] --> Tasks["Task groups"]
  Tasks --> Implementation --> Validation --> Review["Multi-agent review"]
  Review --> Fixes["Regression fixes"] --> Acceptance["Acceptance testing"] --> Git["Git integration"]
```

The [mission](specs/mission.md) defines the audience and purpose, the [tech stack](specs/tech-stack.md) constrains implementation, and the [roadmap](specs/roadmap.md) sequences phases. For each feature, [requirements](specs/2026-12-10-mvp-completion/requirements.md) describe expected behavior, the [plan](specs/2026-12-10-mvp-completion/plan.md) orders the work, and [validation](specs/2026-12-10-mvp-completion/validation.md) records evidence and merge criteria. [AGENTS.md](AGENTS.md) defines repository conventions.

The human developer approved scope, specs and Git integration. Codex adapted the course's grouped coding-agent questions to an interactive prompt, then implemented and verified the approved groups. Four review perspectives covered database integrity and concurrency, backend correctness and security, frontend usability and accessibility, and spec compliance and tests. Reproduced findings led to loopback binding, stable fixtures, preserved agent context, accessible field errors and regression tests for concurrent overlaps. [Development workflow](docs/development-workflow.md)

## Testing and validation

All **51 Vitest tests across eight files** passed, including migration and repeat-seed checks, separate-connection booking races and live HTTP booking through cancellation. The TypeScript build and standalone type check passed. Earlier headless checks exercised viewport overflow and focus. Headed Playwright passed seven cases each in installed Chrome and Edge, including 320, 768 and 1440 px layouts. Human-performed Chrome and Edge acceptance remains pending. Firefox and Safari were unperformed. [Testing and evidence](docs/testing-and-validation.md)

## Getting started

Use Node.js 22.12 or later and Git. Clone from an account with repository access.

```sh
git clone https://github.com/evileleven/agentClinic_from_vibeCoding.git
cd agentClinic_from_vibeCoding
npm ci --ignore-scripts
npm run db:migrate
npm run db:seed
npm run dev
```

The verified Windows x64 setup used Node.js 22.24.0 and npm 10.9.9 with bundled native binaries. On that setup, plain `npm ci` attempted to build `better-sqlite3` and required a compatible Visual C++ toolchain.

Open `http://127.0.0.1:3000/`. Choose **Agent → Ada → Book an appointment → Prompt fatigue → Guided prompt break**, choose a UTC time and confirm. Choose **Staff** to view and cancel the booking. Reseed to add availability for the next three UTC days. Use `AGENTCLINIC_DB` for a separate database and `PORT` for a different port.

```sh
npm test
npm run build
npm exec -- tsc --noEmit
node dist/index.js
```

Stop the development server before starting the compiled server on the same port.

## Project structure

```text
src/         Hono routes, shared views, scheduling and database helpers
static/      Project stylesheet
migrations/  Numbered SQLite schema changes
test/        Vitest route, database, concurrency and HTTP tests
specs/       Constitution, roadmap and feature evidence
docs/        Portfolio documentation and application screenshots
```

## Known limitations and future work

The fictional demo role selector provides neither authentication nor production access control. The server binds to loopback by default. Setting `HOST` to a network address can expose staff write routes to reachable clients. Availability is seeded, scheduling administration is outside scope, and staff cannot assign ailments to agents in the MVP.

Possible future work includes an LLM-powered booking assistant with structured outputs, tool calling, grounded therapy retrieval, workflow orchestration, human confirmation, agent evaluation and cloud deployment. These are proposed extensions.

## Course credit and publication status

The project follows DeepLearning.AI's **Spec-Driven Development with Coding Agents**, created with JetBrains. It retains course prompts and adapted constitution material. Local engineering includes the SQLite integrity and concurrency work, review corrections, and reproducible validation documented in the contribution matrix. [Official course](https://www.deeplearning.ai/courses/spec-driven-development-with-coding-agents) · [Companion repository](https://github.com/https-deeplearning-ai/sc-spec-driven-development-files) · [Contribution matrix](docs/course-attribution.md)

Public redistribution permission for the course-derived material remains unverified. Keep the repository private while resolving rights. [Licence and redistribution review](docs/licence-review.md)
