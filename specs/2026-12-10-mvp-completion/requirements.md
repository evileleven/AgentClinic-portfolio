# AgentClinic MVP Completion Requirements

## Context and scope

Complete roadmap phases 3 through 7 for a browser-based teaching and demonstration project. Extend the existing home page, responsive layout, agent list and profiles, ailments catalog, and agent-to-ailment links. Follow the mission and tech stack. Use fictional demo data.

## Therapies and agent workflow

- Provide a read-only `/therapies` catalog with names and descriptions. Let visitors see the therapies recommended for a selected ailment and show a clear empty state when no therapies match.
- Start booking from an existing agent profile. Carry the agent through ailment and therapy selection, show available appointments, and confirm successful bookings with the agent, therapy, therapist, and time.
- Provide Agent and Staff demo navigation. Label the role selector as a demonstration mechanism that provides neither authentication nor production access control.

## Appointment availability and consistency

- Represent therapists as seeded database records. Offer seeded 30-minute slots tied to a therapist and therapy. The clinic timezone is **UTC**. Store appointment instants in UTC and label displayed times as UTC in the picker, confirmation, and staff views.
- Derive future demo slots from the UTC date when the seed runs. Repeat runs on the same date must not create duplicates. A later run can add future availability while preserving existing slots, confirmed appointments, and cancellations.
- Validate submitted agent, ailment, therapy, and slot IDs on the server. Verify that the ailment is linked to the selected agent, that the therapy is currently mapped to that ailment, and that the slot belongs to the therapy. Reject forged or stale mappings, expired slots, and unavailable slots. Use the stored slot for its time and therapist.
- Prevent active bookings from overlapping for either the agent or the therapist. Adjacent slots may be booked. Canceled bookings do not block availability.
- Acquire a SQLite write transaction before checking relationships, availability, and overlaps. Perform the checks and insert in the same transaction. Roll back on failure and show confirmation only after commit. Return actionable conflict or retryable errors.

## Staff dashboard and management

- Provide `/dashboard` with counts for agents, upcoming uncanceled appointments, and distinct ailments linked to agents.
- Let staff create, edit, and view agents, ailments, and therapies, including updates to ailment-to-therapy mappings. Keep agent-to-ailment assignments read-only.
- Let staff view and cancel appointments. Keep canceled records visible with their status and release their reserved availability.

## Quality and constraints

- Reuse Node.js, TypeScript, Hono, Hono JSX, Pico CSS, SQLite through `better-sqlite3`, and Vitest. Extend the existing numbered migrations and separate demo seed command.
- Preserve Phase 2 data and safeguards, including seed identity verification, transactional rollback, database path resolution, and foreign-key enforcement. Use parameterized SQL and escaped template output.
- Keep pages responsive and keyboard usable. Provide clear empty, validation, and conflict states, shared-layout 404 and 500 pages, and basic request logging that excludes submitted values and internal error details.
- Production authentication, complex permissions, external calendars, advanced scheduling, record deletion, rescheduling, and additional reporting are outside this MVP.
