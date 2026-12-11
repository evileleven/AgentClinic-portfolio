# AgentClinic MVP Completion Validation

## Automated checks

Run `npm test`, `npm run build`, and `npm exec -- tsc --noEmit`. Keep Hello Hono and Phase 2 tests passing. Use disposable SQLite databases.

| Group | Required checks |
| --- | --- |
| Therapies | Fresh migrations, upgrade from populated Phase 2 data, verified repeatable seeding, foreign keys, unique mappings, catalog rendering, filtering, and empty results. |
| Booking | Valid booking and confirmation, displayed UTC timezone, server rejection of invalid or stale ailment-to-therapy relationships, expired or mismatched slots, agent and therapist overlaps, concurrent requests, adjacent slots, and unchanged appointment history after reseeding. |
| Staff dashboard | Correct counts, create/edit/view flows, mapping updates, rejection of invalid edits, appointment visibility, cancellation, and released availability. |
| Responsive design and accessibility | Shared landmarks, descriptive titles, form labels, feedback markup, and the browser checks below. |
| Hardening | Live HTTP workflow, shared 404 and 500 responses, safe errors and logging, and existing route and asset regressions. |

## Migration, seed, and booking consistency

1. Migrate and seed a fresh database. Repeat both commands and verify stable fixtures and associations. Upgrade a populated Phase 2 database and verify that its records and links survive.
2. Seed on different UTC dates. Verify future availability for each date, no duplicates on repeat, and no changes to existing confirmed or canceled bookings. Exercise the existing path resolution, identity collision, rollback, and foreign-key safeguards.
3. Test overlapping requests for the same agent with different therapists and for the same therapist with different agents. Issue competing requests through separate SQLite connections against the same file. Assert that only one valid competing booking commits and that rejection leaves no extra rows.
4. Verify adjacent bookings and cancellation. Submit forged or stale ailment-to-therapy selections directly to the server and confirm that they create no appointment.

## End-to-end HTTP workflow

Run a local HTTP server with isolated demo data. Open an existing agent profile, follow an ailment to a recommended therapy, choose a future slot, submit the booking, and verify confirmation. Open the staff dashboard and find the same agent, therapy, therapist, UTC time, and status. Cancel it and verify the updated record and availability.

## Manual browser checks

- Manually run the agent-to-staff workflow in Chrome and Edge. Record browser versions and actual outcomes. Both checks are required before merge.
- Check representative widths at 320, 768, and 1440 CSS pixels. Verify readable content, usable controls, and no page-wide horizontal scrolling.
- Check logical keyboard order, visible focus, labeled controls, clear errors, empty lists, and unavailable slots.
- Firefox and Safari remain supported targets. Record either as pending if unavailable, with the reason. Never report unperformed checks as passed.

## Merge criteria

The build, standalone type check, full test suite, fresh and upgrade migrations, repeatable seeding, and live HTTP workflow must pass. Manual Chrome and Edge checks must pass. Record automated and manual results separately.

## Implementation progress

- **Group 1 complete.** `npm test` passed 25 tests, including the populated Phase 2 upgrade, verified repeat seeding, mapping constraints, and catalog filtering.
- **Group 2 complete.** `npm test` passed 30 tests. Confirmed UTC display, server-side mapping and slot validation, agent and therapist overlaps, adjacency, a two-connection booking race, and rolling seed behavior with saved confirmed and canceled bookings.
- **Group 3 complete.** `npm test` passed 36 tests. Verified staff create/edit/view flows, atomic mapping updates, dashboard counts, cancellation and released availability, and preservation of verified staff edits across seed runs.
- **Group 4 implemented.** `npm test` passed 37 tests, including landmarks, form labels, and feedback markup. Headless Chrome and Edge checked five MVP pages at 320, 768, and 1440 CSS pixels for page overflow and visible skip-link focus. These scripted checks do not count as manual browser validation.
- **Group 5 implemented.** `npm test` passed all 39 tests across seven files. The live HTTP workflow followed the profile and catalog links, booked and confirmed an appointment, found it in the staff dashboard, canceled it, and verified that the slot became available again. Error checks covered shared 404 and 500 pages, invalid payloads, and request logs without submitted values.

## Final verification — 2026-12-10

- `npm test`, `npm run build`, `npm exec -- tsc --noEmit`, and `git diff --check` passed.
- A fresh file database passed two runs each of `npm run db:migrate` and `npm run db:seed`. It contained three agents, two ailments, two therapies, two ailment-to-therapy mappings, two therapists, nine available slots, and zero bookings. `PRAGMA foreign_key_check` returned no violations. The compiled preview served both the agent profile and staff dashboard.
- Manual Chrome and Edge walkthroughs remain pending. Interactive browser access was unavailable in this session. Firefox and Safari checks were not performed and remain pending. The automated layout and HTTP results above do not satisfy the manual merge requirement.

## Review corrections — 2026-12-10

- `npm test` passed all 51 tests across eight files. Regression checks cover default and explicit loopback binding, staff records created before seeding, migration of Phase 2 and prior MVP fixtures, repeat seeding after staff edits, both live HTTP booking entry paths, agent-preserving recovery from unmapped ailments, and accessible errors in all three staff editors.
- Three separate-connection booking races passed. The same-slot case and distinct-slot cases for an overlapping agent or therapist each committed exactly one appointment, with the winning IDs and confirmed status verified in SQLite.
- `npm run build`, `npm exec -- tsc --noEmit`, and `git diff --check` passed. The refreshed preview migrated and reseeded the existing validation database and bound to `127.0.0.1:3210`.
- Scripted headless Chrome and Edge checks passed for five MVP pages at 320, 768, and 1440 px, including the visible role disclaimer and skip-link focus. Manual Chrome and Edge walkthroughs remain pending. Firefox and Safari were not run.

## Clean-copy verification and acceptance status — 2026-12-10

- Started from a copy of the candidate files with no installed dependencies, build output, or local database. On Windows x64 with Node.js 22.24.0 and npm 10.9.9, plain `npm ci` attempted a `better-sqlite3` source build and failed because a compatible Visual C++ toolchain was unavailable. `npm ci --ignore-scripts --offline` installed the locked packages from the populated npm cache using the bundled binaries. The README documents the Windows installation command without the cache-specific flag.
- In that copy, `npm run db:migrate`, `npm run db:seed`, `npm test` (51 passed), `npm exec -- tsc --noEmit`, and `npm run dev` succeeded. A live HTTP check booked an appointment, found it on the staff dashboard, canceled it, and verified that the slot became available again.
- All five groups are implemented and their automated checks passed. The responsive and hardening groups still require the manual walkthroughs below before final acceptance.

| Browser | Version | Manual result |
| --- | --- | --- |
| Chrome | Not reported for a manual run | Pending. No observed manual results supplied. |
| Edge | Not reported for a manual run | Pending. No observed manual results supplied. |
| Firefox | Not tested | Unperformed. |
| Safari | Not tested | Unperformed. |

The documented headless checks do not satisfy the manual Chrome and Edge merge criteria.

## Headed browser acceptance — 2026-12-11

Playwright drove the installed Windows browsers in headed mode. Windows executable metadata and the browser runtimes independently reported Chrome `158.0.8127.108` and Edge `158.0.4370.61`. Each browser used a separately seeded in-memory SQLite database.

| Check | Chrome | Edge | Evidence |
| --- | --- | --- | --- |
| Booking, confirmation details, staff cancellation, and restored availability | Pass | Pass | Confirmation and cancellation screenshots |
| Profile → ailment → therapy, with agent context retained | Pass | Pass | Picker displayed Ada and submitted the selected agent ID |
| Responsive layout at 320, 768, and 1440 px | Pass | Pass | Booking, staff table, and editor screenshots. Visibility and overflow assertions passed. |
| Tab, Shift+Tab, visible focus, skip navigation, and keyboard booking | Pass | Pass | Focus screenshots and confirmed booking after keyboard submission |
| Unmapped ailment and recovery for the same agent | Pass | Pass | Empty-state screenshots and verified recovery link |
| Invalid staff submission and preservation of valid values | Pass | Pass | HTTP 400, field-linked feedback, and retained model value |
| Stale slot in a second tab | Pass | Pass | HTTP 409 and exactly one confirmed booking for the slot |

The first run sampled before keyboard-triggered navigation finished. After adding an explicit navigation wait, the full rerun passed in both browsers. Local evidence is in the ignored `dist/browser-acceptance/` directory. These are headed automated results. Human visual review and the required human-performed Chrome and Edge walkthroughs remain pending. Firefox and Safari were not run.
