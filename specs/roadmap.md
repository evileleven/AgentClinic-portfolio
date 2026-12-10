# Roadmap

Each phase is a shippable milestone. Within a phase, keep work groups independently reviewable and testable.

Run `npm test` before merging each phase to build the project and run the Vitest suite.

Design every UI phase for mobile, tablet, and desktop. Check new and changed pages at narrow, medium, and wide viewport sizes before merging.

---

## Phase 1 — Hello Hono (Complete)
- Install and configure Hono with `tsx` dev server
- Single `/` route returning "AgentClinic is open for business"
- Confirm TypeScript types work end-to-end

## Phase 2 — Agent Profiles and Ailments

### Base Layout
- Server-side JSX layout component (header, nav, main, footer)
- Pico CSS for base styling, with project CSS custom properties for layout and branding
- All routes render inside the shared layout

### Agent List
- SQLite database + first migration (`agents` table)
- Seed a handful of fictional agents
- `/agents` page listing all agents

### Agent Detail
- `/agents/:id` page showing a single agent's profile
- Name, model type, current status, presenting complaints

### Ailments Catalog
- `ailments` table + seed data (e.g., "context-window claustrophobia", "prompt fatigue")
- `/ailments` list page
- Link agents to one or more ailments

## Phase 3 — Therapies Catalog
- `therapies` table + seed data
- `/therapies` list page
- Map ailments → recommended therapies

## Phase 4 — Appointment Booking
- `appointments` table (agent, therapist, datetime, status)
- Form to book an appointment from an agent's detail page
- Basic validation and confirmation page

## Phase 5 — Staff Dashboard
- `/dashboard` with summary counts: agents, open appointments, ailments in-flight
- Simple table views for staff to manage records
- Mary's dashboard is now real

## Phase 6 — Polish & Accessibility
- Audit and refine existing responsive layouts across modern browsers
- Semantic HTML audit
- Keyboard navigation and focus styles

## Phase 7 — Hardening
- Error pages (404, 500)
- Input sanitization on all forms
- Basic logging middleware

---

Later phases (not yet planned): auth, email notifications, therapist profiles, reporting.
