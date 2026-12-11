# Testing and validation

Run the existing suite from the repository root after dependency installation.

```sh
npm test
npm run build
npm exec -- tsc --noEmit
git diff --check
```

| Coverage | Evidence |
| --- | --- |
| Route and rendering | Titles, asset order, catalog filtering, shared layout, validation and error states |
| SQLite integrity | Fresh and upgrade migrations, fixture identity verification, rollback, foreign keys and repeatable seeding |
| Booking concurrency | Separate connections exercise same-slot races, same-agent overlaps across therapists and same-therapist overlaps across agents |
| Live HTTP | Both booking entry paths, confirmation, staff cancellation and released availability |
| Accessibility | Labels, error associations, visible focus, skip navigation and keyboard booking |

The full Vitest suite has 51 tests across eight files. Browser evidence includes earlier headless overflow and focus probes and a separate headed Playwright run. The headed run used installed Windows Chrome 158.0.8127.108 and Edge 158.0.4370.61. Both passed all seven scripted cases, including 320, 768 and 1440 px layouts, form feedback, and rejection of a stale second-tab booking. Each browser used an isolated seeded database. Firefox and Safari were not run. Human-performed Chrome and Edge walkthroughs and human visual confirmation remain pending. No coverage percentage was measured. [Recorded results](../specs/2026-12-10-mvp-completion/validation.md)

For reproduction, use the project's setup commands and a disposable database via `AGENTCLINIC_DB`. Follow the walkthrough in the README and the separate manual acceptance checklist. The curated screenshots are application previews. [Setup](../README.md#getting-started) · [Manual checks](../specs/2026-12-10-mvp-completion/validation.md#manual-browser-checks)
