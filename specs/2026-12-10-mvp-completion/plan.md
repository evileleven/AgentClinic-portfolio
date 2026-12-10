# AgentClinic MVP Completion Plan

Verify each group before starting dependent work. Reuse existing foundations and retain passing regressions. Record progress and evidence in `validation.md`.

## 1. Therapies

- **Objective.** Extend the catalog flow with recommended therapies.
- **Dependencies.** Phase 2 ailments catalog, migration runner, and seed command.
- **Tasks.** Add numbered migrations for therapies and ailment-to-therapy mappings. Enforce foreign keys and unique associations. Extend verified demo seeding. Add `/therapies`, ailment filtering, links from catalog entries, and empty states.
- **Deliverables.** Therapy schema, demo fixtures, catalog, and filtering.
- **Acceptance.** Fresh and populated Phase 2 databases migrate. Repeated seeds preserve existing records and avoid duplicate relationships. Mapped and unmapped ailments render the expected results.

## 2. Appointment booking

- **Objective.** Let an agent book an available therapy and see confirmation.
- **Dependencies.** Existing agent profiles and Group 1.
- **Tasks.** Add therapist, fixed-duration slot, and appointment migrations. Seed a rolling set of future UTC slots using duplicate-safe inserts. Retain Phase 2 safeguards and preserve appointment history. Add booking entry from the profile, ailment and therapy selection, slot picker, transactional server-side validation and conflict checks, and confirmation.
- **Deliverables.** UTC scheduling fixtures, booking pages and handler, and confirmation.
- **Acceptance.** Valid bookings persist, mismatched relationships and invalid slots fail, overlapping agent or therapist requests cannot both commit, and adjacent slots work. Seeding on later dates adds usable availability without changing confirmed bookings.

## 3. Staff dashboard

- **Objective.** Let demo staff manage the approved records and bookings.
- **Dependencies.** Phase 2 data and Groups 1–2.
- **Tasks.** Add the labeled demo role selector and `/dashboard`. Add create, edit, and view flows for agents, ailments, and therapies. Add transactional mapping updates and appointment viewing and cancellation. Validate fields and relationships on the server.
- **Deliverables.** Demo navigation, dashboard counts, management views, and cancellation.
- **Acceptance.** Valid changes appear in relevant views and invalid changes preserve prior data. A confirmed booking appears for staff. Canceling updates the status and releases the slot when no other booking blocks it.

## 4. Responsive design and accessibility

- **Objective.** Keep the complete workflow usable across viewport sizes and by keyboard.
- **Dependencies.** Groups 1–3 and the existing Pico CSS layout.
- **Tasks.** Audit navigation, tables, forms, headings, landmarks, labels, focus styles, and error messages. Refine shared CSS and contain any necessary table scrolling within its table region.
- **Deliverables.** Responsive refinements and accessible interaction states.
- **Acceptance.** Key views work at 320, 768, and 1440 CSS pixels without page-wide horizontal scrolling. The booking and staff controls have a logical keyboard order and visible focus.

## 5. MVP hardening

- **Objective.** Make the demo reproducible and ready for merge review.
- **Dependencies.** Groups 1–4.
- **Tasks.** Finish shared error pages, form validation, and basic request logging. Add live HTTP workflow and database integrity checks. Document setup, UTC scheduling, repeat seeding, demo roles, and the walkthrough. Run and record final checks.
- **Deliverables.** Hardened error handling, integration coverage, demo instructions, and a validation record.
- **Acceptance.** The compiled app works with fresh and upgraded databases. The complete agent-to-staff workflow passes over HTTP and in required manual browsers. Existing feature tests continue passing.
