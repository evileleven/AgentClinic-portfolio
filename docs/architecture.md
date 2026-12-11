# Architecture

AgentClinic is a server-rendered TypeScript monolith. [index.ts](../src/index.ts) opens SQLite and runs the Hono Node adapter. [app.tsx](../src/app.tsx) handles the catalog routes, mounts booking and staff handlers, and provides shared error responses. [pages.tsx](../src/pages.tsx) renders Hono JSX through the shared layout. The browser submits normal HTML forms. Pico CSS and project styles are served locally.

```mermaid
flowchart LR
  Browser --> Server["Hono on Node.js"]
  Server --> Routes["Catalog, booking and staff routes"]
  Routes --> Views["Hono JSX and shared layout"]
  Views --> Browser
  Routes --> Scheduling["Scheduling and conflict checks"]
  Routes --> SQLite[(SQLite)]
  Scheduling --> SQLite
  CLI["Migration and demo seed commands"] --> SQLite
```

## Data and booking

Agents and ailments relate many-to-many through `agent_ailments`. Ailments map to therapies through `ailment_therapies`. A therapist and therapy identify the owner and treatment for each slot. An appointment references an agent, ailment and slot and records confirmed or canceled status. Foreign keys protect these relationships. The partial unique index permits one confirmed appointment per slot. [Migrations](../migrations)

```mermaid
sequenceDiagram
  actor Visitor
  participant Route as Booking handler
  participant DB as SQLite
  Visitor->>Route: Submit agent, ailment, therapy and slot
  Route->>DB: BEGIN IMMEDIATE
  Route->>DB: Verify mappings, future slot and active overlaps
  alt Available and valid
    Route->>DB: Insert appointment and commit
    Route-->>Visitor: Redirect to booking confirmation
  else Invalid or unavailable
    Route-->>Visitor: Return validation or conflict feedback
  end
```

The write transaction serializes availability checks and insertion across connections. Time intervals allow adjacent bookings. Confirmation follows commit, and a canceled booking stays in history while releasing availability. [Booking routes](../src/booking.tsx) · [Scheduling](../src/scheduling.ts)

## Migrations and fixtures

The database helper enables foreign keys and tracks applied numbered SQL files. The migration and seed commands share the app's database path resolution. Stable fixture keys map to SQLite-assigned IDs, so staff-created records do not occupy reserved fixture identities. The seed transaction verifies existing identities, preserves tracked staff edits and appointment history, and adds missing 30-minute slots across the next three UTC days. [Database](../src/database.ts) · [Fixture tracking](../src/demo-identities.ts)

SQLite keeps the demo reproducible without a separate database service. Loopback binding limits normal access to the local machine. Production authentication, availability administration and dynamic scheduling remain outside MVP scope.
